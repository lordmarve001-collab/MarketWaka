import time
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .config import Settings, get_settings

router = APIRouter()

_STARTED_AT = time.monotonic()


class HealthResponse(BaseModel):
    status: Literal["ok"]
    timestamp: datetime
    uptimeSeconds: float
    version: str


@router.get("/health", response_model=HealthResponse)
async def health(
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    return HealthResponse(
        status="ok",
        timestamp=datetime.now(UTC),
        uptimeSeconds=max(0.0, time.monotonic() - _STARTED_AT),
        version=settings.git_sha,
    )
