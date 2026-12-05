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
    assert response.json()["detail"] == "The AI assistant is not configured yet."


def test_assistant_status_reports_configuration_without_claiming_connection(monkeypatch):
    from app import main
    from app.settings import AISettings

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    response = client.get("/api/v1/assistant/status")
    assert response.status_code == 200
    assert response.json()["available"] is True
    assert response.json()["live_ai_connected"] is False


def test_assistant_returns_mocked_provider_answer(monkeypatch):
    from app import main
    from app.settings import AISettings

    async def fake_generate_answer(question, settings):
        assert question == "Explain photosynthesis."
        assert settings.openai_configured
        return "Plants use sunlight to make food."

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    monkeypatch.setattr(main, "generate_answer", fake_generate_answer)
    response = client.post("/api/v1/assistant/respond", json={"question": "Explain photosynthesis."})
    assert response.status_code == 200
    assert response.json() == {"answer": "Plants use sunlight to make food."}


def test_assistant_maps_provider_timeout_to_504(monkeypatch):
    from app import main
    from app.providers import ProviderTimeout
    from app.settings import AISettings

    async def timeout_answer(question, settings):
        raise ProviderTimeout

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    monkeypatch.setattr(main, "generate_answer", timeout_answer)
    response = client.post("/api/v1/assistant/respond", json={"question": "Explain photosynthesis."})
    assert response.status_code == 504


def test_assistant_maps_provider_failure_to_502(monkeypatch):
    from app import main
    from app.providers import ProviderUnavailable
    from app.settings import AISettings

    async def unavailable_answer(question, settings):
        raise ProviderUnavailable

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    monkeypatch.setattr(main, "generate_answer", unavailable_answer)
    response = client.post("/api/v1/assistant/respond", json={"question": "Explain photosynthesis."})
    assert response.status_code == 502
    assert "temporarily unavailable" in response.json()["detail"]
