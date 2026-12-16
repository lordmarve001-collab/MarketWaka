import logging
import sys
import time
import uuid
from collections.abc import Awaitable, Callable
from contextvars import ContextVar
from typing import Literal

import structlog
from fastapi import Depends, FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from structlog.typing import EventDict, WrappedLogger

from .config import Settings, get_settings
from .health import router as health_router
from .security import ApiError, error_body, require_internal_token
from .sentry import init_sentry

request_id_context: ContextVar[str] = ContextVar("request_id", default="unknown")

logger = structlog.get_logger(__name__)

_LEVEL_MAP: dict[str, int] = {
    "trace": logging.DEBUG,
    "debug": logging.DEBUG,
    "info": logging.INFO,
    "warn": logging.WARNING,
    "warning": logging.WARNING,
    "error": logging.ERROR,
    "fatal": logging.CRITICAL,
    "critical": logging.CRITICAL,
    "silent": logging.CRITICAL + 10,
}


def _add_request_id(
    _logger: WrappedLogger,
    _method: str,
    event_dict: EventDict,
) -> EventDict:
    request_id = request_id_context.get()
    if request_id != "unknown":
        event_dict["request_id"] = request_id
    return event_dict


def configure_logging(settings: Settings) -> None:
    level = _LEVEL_MAP[settings.log_level]
    logging.basicConfig(format="%(message)s", stream=sys.stdout, level=level)
    structlog.configure(
        processors=[
            structlog.contextvars.merge_contextvars,
            _add_request_id,
            structlog.processors.add_log_level,
            structlog.processors.TimeStamper(fmt="iso", utc=True),
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(level),
        logger_factory=structlog.PrintLoggerFactory(sys.stdout),
        cache_logger_on_first_use=True,
    )


class RequestIdMiddleware(BaseHTTPMiddleware):
    async def dispatch(
        self,
        request: Request,
        call_next: Callable[[Request], Awaitable[Response]],
    ) -> Response:
        inbound = request.headers.get("x-request-id")
        if inbound is not None and inbound.strip() and len(inbound) <= 200:
            request_id = inbound.strip()
        else:
            request_id = str(uuid.uuid4())

        token = request_id_context.set(request_id)
        request.state.request_id = request_id
        started_at = time.perf_counter()
        try:
            response = await call_next(request)
            response.headers["x-request-id"] = request_id
            if request.url.path != "/health":
                logger.info(
                    "request completed",
                    method=request.method,
                    path=request.url.path,
                    status_code=response.status_code,
                    duration_ms=round((time.perf_counter() - started_at) * 1000),
                )
            return response
        finally:
            request_id_context.reset(token)


class PingResponse(BaseModel):
    pong: Literal[True] = True


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings)
    init_sentry(settings)

    app = FastAPI(title="MarketWaka AI", version="0.0.0")
    app.add_middleware(RequestIdMiddleware)
    app.include_router(health_router)

    @app.exception_handler(ApiError)
    async def api_error_handler(request: Request, exc: ApiError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=error_body(exc.code, exc.message, request_id_context.get()),
        )

    @app.post(
        "/v1/ping",
        response_model=PingResponse,
        dependencies=[Depends(require_internal_token)],
    )
    async def ping() -> PingResponse:
        logger.info("ping received")
        return PingResponse(pong=True)

    @app.get(
        "/debug/sentry-error",
        dependencies=[Depends(require_internal_token)],
    )
    async def sentry_debug(
        debug_settings: Settings = Depends(get_settings),
    ) -> None:
        if debug_settings.app_env not in ("local", "staging"):
            raise ApiError(404, "NOT_FOUND", "Not Found")
        raise RuntimeError("Sentry debug error (ai)")

    logger.info(
        "ai service configured",
        app_env=settings.app_env,
        git_sha=settings.git_sha,
    )
    return app


app = create_app()
