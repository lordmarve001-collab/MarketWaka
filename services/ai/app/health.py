import time
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from .config import Settings, get_settings

router = APIRouter()

_STARTED_AT = time.monotonic()


class LivenessResponse(BaseModel):
    status: Literal["ok"]
    service: Literal["ai"]
    version: str
    uptime_s: int


@router.get("/health", response_model=LivenessResponse)
async def health(
    settings: Settings = Depends(get_settings),
) -> LivenessResponse:
    return LivenessResponse(
        status="ok",
        service="ai",
        version=settings.git_sha,
        uptime_s=round(max(0.0, time.monotonic() - _STARTED_AT)),
    )
