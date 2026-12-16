import json
import re
from typing import Any, cast

import sentry_sdk
from sentry_sdk.types import Event

from .config import Settings

_SENSITIVE_KEY_PATTERN = re.compile(
    r"phone|token|secret|password|authorization|cookie|email", re.IGNORECASE
)
_REDACTED = "[Redacted]"


def _scrub_value(value: Any, seen: set[int]) -> Any:
    if isinstance(value, str):
        trimmed = value.strip()
        if trimmed.startswith("{") or trimmed.startswith("["):
            try:
                parsed = json.loads(trimmed)
            except ValueError:
                return value
            return json.dumps(_scrub_value(parsed, seen))
        return value
    if isinstance(value, list):
        if id(value) in seen:
            return "[Circular]"
        seen.add(id(value))
        return [_scrub_value(item, seen) for item in value]
    if isinstance(value, dict):
        if id(value) in seen:
            return "[Circular]"
        seen.add(id(value))
        return {
            key: (
                _REDACTED
                if isinstance(key, str) and _SENSITIVE_KEY_PATTERN.search(key)
                else _scrub_value(item, seen)
            )
            for key, item in value.items()
        }
    return value


def scrub_event(event: Event, _hint: dict[str, Any] | None = None) -> Event | None:
    """Redact sensitive fields before an event leaves the process.

    Covers request data/headers/cookies, extras, contexts and user data.
    Anything named like phone/token/secret/password/authorization/cookie/
    email is replaced, because this service will handle financial and
    personal data and the default must be to send less.
    """
    data: dict[str, Any] = cast(dict[str, Any], event)
    seen: set[int] = set()
    request = data.get("request")
    if isinstance(request, dict):
        for field in ("data", "headers", "cookies"):
            if field in request:
                request[field] = _scrub_value(request[field], seen)
    for section in ("extra", "contexts", "user"):
        value = data.get(section)
        if isinstance(value, dict):
            data[section] = _scrub_value(value, seen)
    return event


def init_sentry(settings: Settings) -> bool:
    """Initializes Sentry only when a DSN is configured."""
    if not settings.sentry_dsn_ai:
        return False
    sentry_sdk.init(
        dsn=settings.sentry_dsn_ai,
        environment=settings.app_env,
        release=settings.git_sha,
        traces_sample_rate=0.0,
        before_send=scrub_event,
    )
    # The Python SDK has no init-time tags option; set them on the scope.
    sentry_sdk.set_tag("service", "ai")
    sentry_sdk.set_tag("environment", settings.app_env)
    sentry_sdk.set_tag("release", settings.git_sha)
    return True
