from datetime import datetime, timezone
from typing import Optional

import logging
from fastapi import APIRouter, HTTPException, Query
from app.core.state import standings_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/standings", tags=["standings"])


@router.get("/drivers")
def drivers(year: Optional[int] = Query(None, ge=1950, le=2100)):
    try:
        return standings_service.season(year or datetime.now(timezone.utc).year)
    except Exception as exc:
        logger.exception("Standings fetch failed")
        raise HTTPException(status_code=502, detail="Standings source unavailable") from exc
