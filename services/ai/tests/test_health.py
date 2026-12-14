from datetime import datetime

import httpx
from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app

from .conftest import make_test_settings


def test_health_works_without_a_token(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["version"] == "test-sha"
    assert body["uptimeSeconds"] >= 0
    # Timestamp is a parseable ISO-8601 datetime.
    assert datetime.fromisoformat(body["timestamp"]) is not None
    assert response.headers["x-request-id"]


def test_health_echoes_inbound_request_id(client: TestClient) -> None:
    response = client.get("/health", headers={"x-request-id": "req-123"})

    assert response.status_code == 200
    assert response.headers["x-request-id"] == "req-123"


async def test_health_via_async_client() -> None:
    app.dependency_overrides[get_settings] = make_test_settings
    try:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as async_client:
            response = await async_client.get("/health")
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_settings_defaults_are_valid() -> None:
    settings = Settings(_env_file=None, internal_ai_token="x")
    assert settings.app_env == "local"
    assert settings.sentry_dsn_ai == ""
