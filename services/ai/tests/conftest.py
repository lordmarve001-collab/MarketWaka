import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient

# Must be set before app.main is imported (it builds the app eagerly).
os.environ.setdefault("INTERNAL_AI_TOKEN", "test-token")

from app.config import Settings, get_settings  # noqa: E402
from app.main import app  # noqa: E402

TEST_TOKEN = "right-token"


def make_test_settings() -> Settings:
    return Settings(
        _env_file=None,
        internal_ai_token=TEST_TOKEN,
        app_env="local",
        git_sha="test-sha",
    )


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    app.dependency_overrides[get_settings] = make_test_settings
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
