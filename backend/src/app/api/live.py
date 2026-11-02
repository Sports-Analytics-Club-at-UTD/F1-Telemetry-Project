import asyncio
import re
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional, Tuple
from fastapi import APIRouter, HTTPException, Query, WebSocket, WebSocketDisconnect
from starlette.concurrency import run_in_threadpool
from app.core.state import openf1_service
from app.services.live_engine import LIVE_LAG_S
from app.services.openf1_service import OpenF1Unavailable

router = APIRouter(prefix="/api/live", tags=["live"])

DEFAULT_DELAY_S = 4

@router.get("/status")
async def status():
    return {"configured": openf1_service.configured()}

@router.get("/session")
def session(year: int = Query(...), location: str = Query(...), session_name: str = Query("Race")):
    try:
        return openf1_service.find_session(year, location, session_name)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/track")
def track(session_key: int = Query(...)):
    try:
        return openf1_service.track(session_key)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/frame")
def frame(session_key: int = Query(...), at: Optional[str] = Query(None, description="UTC ISO time; default now")):
    moment = (
        datetime.fromisoformat(at.replace("Z", "+00:00")).astimezone(timezone.utc)
        if at
        else datetime.now(timezone.utc) - timedelta(seconds=DEFAULT_DELAY_S)
    )
    try:
        return openf1_service.frame(session_key, moment)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/radio")
def radio(session_key: int = Query(...), at: Optional[str] = Query(None, description="UTC ISO time; default now"), driver: Optional[str] = Query(None, description="One driver's clips, by code")):
    moment = datetime.fromisoformat(at.replace("Z", "+00:00")).astimezone(timezone.utc) if at else datetime.now(timezone.utc)
    try:
        return openf1_service.radio(session_key, moment, driver)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/laps")
def laps(session_key: int = Query(...), driver: str = Query(...), at: Optional[str] = Query(None, description="UTC ISO time; default now")):
    moment = datetime.fromisoformat(at.replace("Z", "+00:00")).astimezone(timezone.utc) if at else datetime.now(timezone.utc)
    try:
        return openf1_service.driver_laps(session_key, driver, moment)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/trace")
def trace(session_key: int = Query(...), driver: str = Query(...), lap: int = Query(..., ge=1)):
    try:
        return openf1_service.lap_trace(session_key, driver, lap)
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

@router.get("/car")
def car(session_key: int = Query(...), driver: str = Query(...), since: str = Query(...), until: str = Query(...)):
    def moment(value: str) -> datetime:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc)

    try:
        return openf1_service.car_samples(session_key, driver, moment(since), moment(until))
    except OpenF1Unavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

def replay_time(value: Optional[str]) -> Optional[datetime]:
    return datetime.fromisoformat(value.replace("Z", "+00:00")).astimezone(timezone.utc) if value else None

FRAME_S = 1 / 25
META_EVERY_S = 1.0

@router.websocket("/ws")
async def live_ws(websocket: WebSocket, session_key: int, delay: float = 4.0, replay: Optional[str] = None, speed: float = 1.0):
    await websocket.accept()
    try:
        while True:
            try:
                engine = await run_in_threadpool(openf1_service.engine, session_key, replay_time(replay), speed)
                break
            except OpenF1Unavailable as exc:
                if not re.search(r"rate limit|budget", str(exc), re.I):
                    raise

                await websocket.send_json({"type": "wait", "message": "Waiting for OpenF1, the request limit resets each minute"})
                await asyncio.sleep(10)

        await websocket.send_json({"type": "track", "lap_length_m": engine.lap_m})
        if not engine.final:
            delay = max(delay, LIVE_LAG_S)

        # Driver panel the viewer has open
        followed: Dict[str, Optional[str]] = {"code": None}

        async def listen() -> None:
            while True:
                msg = await websocket.receive_json()
                if msg.get("type") == "follow":
                    followed["code"] = (msg.get("code") or "").upper() or None

        listener = asyncio.create_task(listen())
        try:
            sent_meta = 0.0
            sent_laps: Tuple[Optional[str], int] = (None, -1)
            loop = asyncio.get_running_loop()
            while not listener.done():
                if loop.time() - sent_meta >= META_EVERY_S:
                    sent_meta = loop.time()
                    try:
                        meta = await run_in_threadpool(engine.meta_frame, delay)
                        await websocket.send_json({"type": "meta", **meta})
                    except OpenF1Unavailable:
                        pass

                    code = followed["code"]
                    if code:
                        version = (code, engine.lap_count())
                        if version != sent_laps:
                            sent_laps = version
                            laps = await run_in_threadpool(engine.lap_analysis, code)
                            await websocket.send_json({"type": "laps", **laps})

                        current = await run_in_threadpool(engine.current_lap, code)
                        await websocket.send_json({"type": "lap_now", "code": code, "lap": current})

                await websocket.send_json({"type": "frame", **engine.kinematics(delay)})
                await asyncio.sleep(FRAME_S)

            listener.result()

        finally:
            listener.cancel()

    except WebSocketDisconnect:
        return
    except OpenF1Unavailable as exc:
        await websocket.send_json({"type": "error", "message": str(exc)})
        await websocket.close()
