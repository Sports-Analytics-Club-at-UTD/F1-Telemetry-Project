import logging
from fastapi import APIRouter, HTTPException, Query
from app.core.state import replay_service, telemetry_service
from app.services.telemetry_service import SessionDataUnavailable
from app.models.schemas import SessionLoadRequest
import numpy as np
from typing import Optional

# session.py

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/simulation", tags=["session"])

def server_error(message: str, exc: Exception) -> HTTPException:
    """Log the details and give the client only a generic message."""
    logger.error("%s", message, exc_info=exc)
    return HTTPException(status_code=500, detail=message)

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

# These handlers are plain `def` on purpose: FastF1 loading blocks for minutes, and FastAPI runs
# sync handlers in its thread pool so the event loop keeps serving other requests.

@router.post("/load-session")
def load_session(payload: SessionLoadRequest):
    try:
        data = telemetry_service.load_session(
            year=payload.year,
            round_number=payload.round_number,
            session_type=payload.session_type,
            on_activate=replay_service.set_total_frames,
        )
        return convert_native({"status": "loaded", **data})

    except SessionDataUnavailable as exc:
        # Our own message, written for the user
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise server_error("Could not load the session", exc) from exc

@router.get("/ref-lap-profile")
def ref_lap_profile(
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
        raise server_error("Could not build the reference lap", exc) from exc


@router.get("/weekend")
def weekend(
    year: int = Query(..., ge=2018, le=2100),
    round_number: Optional[int] = Query(None, ge=1, le=30),
):
    try:
        return telemetry_service.get_weekend(year, round_number)
    except ValueError as exc:
        # "No round N in YEAR", from get_weekend
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except Exception as exc:
        raise server_error("Could not load the race weekend", exc) from exc


@router.get("/sessions/{year}")
def list_sessions(year: int):
    try:
        rounds = telemetry_service.list_rounds(year)
        return {"year": year, "rounds": rounds}
    
    except Exception as exc:
        raise server_error("Could not load the season schedule", exc) from exc

