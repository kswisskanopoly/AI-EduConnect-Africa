from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)


def test_health_check_returns_ok():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "ai-educonnect-africa-api",
    }


def test_assistant_status_does_not_claim_live_ai():
    response = client.get("/api/v1/assistant/status")

    assert response.status_code == 200
    assert response.json()["available"] is False
    assert response.json()["live_ai_connected"] is False
