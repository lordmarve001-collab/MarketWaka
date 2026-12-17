from fastapi.testclient import TestClient

from .conftest import TEST_TOKEN


def test_ping_rejects_a_missing_token(client: TestClient) -> None:
    response = client.post("/v1/ping", headers={"x-request-id": "req-missing"})

    assert response.status_code == 401
    body = response.json()
    assert body["error"]["code"] == "UNAUTHENTICATED"
    assert body["error"]["request_id"] == "req-missing"
    assert body["error"]["details"] == []
    assert response.headers["x-request-id"] == "req-missing"


def test_ping_rejects_a_wrong_token(client: TestClient) -> None:
    response = client.post("/v1/ping", headers={"x-internal-token": "wrong-token"})

    assert response.status_code == 401
    assert response.json()["error"]["code"] == "UNAUTHENTICATED"


def test_ping_accepts_the_right_token(client: TestClient) -> None:
    response = client.post("/v1/ping", headers={"x-internal-token": TEST_TOKEN})

    assert response.status_code == 200
    assert response.json() == {"pong": True}
