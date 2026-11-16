from asyncio import Lock

from fastapi import APIRouter, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from app.core.state import replay_service, telemetry_service
from app.services.telemetry_service import SessionDataUnavailable
from app.models.schemas import SessionLoadRequest
import numpy as np
from typing import Optional

# session.py

router = APIRouter(prefix="/api/simulation", tags=["session"])
session_load_lock = Lock()

def convert_native(obj):
    if isinstance(obj, np.integer):
        return int(obj)
    
    if isinstance(obj, np.floating):
        return float(obj)
    
    if isinstance(obj, np.ndarray):
        return obj.tolist()
    
    if isinstance(obj, dict):
        return {k: convert_native(v) for k, v in obj.items()}
    
    if isinstance(obj, list):
        return [convert_native(v) for v in obj]
    
    return obj

@router.post("/load-session")
async def load_session(payload: SessionLoadRequest):
    try:
        async with session_load_lock:
            data = await run_in_threadpool(
                telemetry_service.load_session,
                year=payload.year,
                round_number=payload.round_number,
                session_type=payload.session_type,
                refresh=payload.refresh,
            )

            replay_service.set_total_frames(data.get("total_frames", 0))
        return convert_native({"status": "loaded", **data})

    except SessionDataUnavailable as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

@router.get("/ref-lap-profile")
async def ref_lap_profile(
    year: int = Query(..., ge=2000, le=2100),
    round_number: int = Query(..., ge=1, le=30),
    session_type: str = Query("R"),
    num_samples: int = Query(480, ge=32, le=2048),
):
    # Fastest lap from FastF1
    try:
        data = telemetry_service.get_ref_lap_profile(
            year=year,
            round_number=round_number,
            session_type=session_type,
            num_samples=num_samples,
        )
        return convert_native({"status": "ok", **data})
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/weekend")
async def weekend(
    year: int = Query(..., ge=2018, le=2100),
    round_number: Optional[int] = Query(None, ge=1, le=30),
):
    try:
        return telemetry_service.get_weekend(year, round_number)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.get("/sessions/{year}")
async def list_sessions(year: int):
    try:
        rounds = telemetry_service.list_rounds(year)
        return {"year": year, "rounds": rounds}
    
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

