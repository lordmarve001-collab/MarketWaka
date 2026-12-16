import pytest
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app
from app.sentry import init_sentry, scrub_event

from .conftest import TEST_TOKEN


def test_scrub_event_redacts_sensitive_fields() -> None:
    event: dict[str, object] = {
        "request": {
            "data": {"phoneNumber": "+2348012345678", "amount": 12500},
            "headers": {"authorization": "Bearer secret", "x-custom": "keep"},
            "cookies": {"sessionToken": "secret"},
        },
        "extra": {"apiToken": "secret-token", "label": "keep"},
        "user": {"email": "person@example.com", "id": "7"},
    }

    scrubbed = scrub_event(event)

    assert scrubbed is not None
    request = scrubbed["request"]
    assert isinstance(request, dict)
    assert request["data"] == {"phoneNumber": "[Redacted]", "amount": 12500}
    assert request["headers"] == {
        "authorization": "[Redacted]",
        "x-custom": "keep",
    }
    assert request["cookies"] == {"sessionToken": "[Redacted]"}
    assert scrubbed["extra"] == {"apiToken": "[Redacted]", "label": "keep"}
    assert scrubbed["user"] == {"email": "[Redacted]", "id": "7"}


def test_init_sentry_disabled_without_dsn() -> None:
    settings = Settings(_env_file=None, internal_ai_token="x", sentry_dsn_ai="")
    assert init_sentry(settings) is False


def test_debug_route_throws_in_local(client: TestClient) -> None:
    with pytest.raises(RuntimeError, match="Sentry debug error"):
        client.get(
            "/debug/sentry-error",
            headers={"x-internal-token": TEST_TOKEN},
        )


def test_debug_route_404_in_production(client: TestClient) -> None:
    app.dependency_overrides[get_settings] = lambda: Settings(
        _env_file=None,
        internal_ai_token=TEST_TOKEN,
        app_env="production",
        git_sha="test-sha",
    )

    response = client.get(
        "/debug/sentry-error",
        headers={"x-internal-token": TEST_TOKEN},
    )

    assert response.status_code == 404
    assert response.json()["error"]["code"] == "NOT_FOUND"
