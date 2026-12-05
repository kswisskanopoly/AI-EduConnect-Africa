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


def test_assistant_rejects_empty_question():
    response = client.post(
        "/api/v1/assistant/respond",
        json={"question": "   "},
    )

    assert response.status_code == 422


def test_assistant_rejects_question_over_1000_characters():
    response = client.post(
        "/api/v1/assistant/respond",
        json={"question": "a" * 1001},
    )

    assert response.status_code == 422


def test_assistant_does_not_claim_to_answer_without_ai_provider():
    response = client.post(
        "/api/v1/assistant/respond",
        json={"question": "Explain photosynthesis simply."},
    )

    assert response.status_code == 503
    assert "not configured yet" in response.json()["detail"]
    assert "No question has been sent" in response.json()["detail"]
