import hmac

from fastapi import Depends, Request

from .config import Settings, get_settings


class ApiError(Exception):
    """Application error rendered in the standard error shape."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message


def error_body(code: str, message: str, request_id: str) -> dict[str, object]:
    return {
        "error": {
            "code": code,
            "message": message,
            "request_id": request_id,
            "details": [],
        }
    }


async def require_internal_token(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> None:
    """Constant-time check of the X-Internal-Token header."""
    supplied = request.headers.get("x-internal-token")
    if supplied is None or not hmac.compare_digest(
        supplied.encode("utf-8"),
        settings.internal_ai_token.encode("utf-8"),
    ):
        raise ApiError(401, "UNAUTHENTICATED", "Invalid or missing internal token")
