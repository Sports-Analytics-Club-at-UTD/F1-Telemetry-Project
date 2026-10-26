from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from app.core.state import openf1_service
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
