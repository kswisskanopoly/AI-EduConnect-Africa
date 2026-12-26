from fastapi.testclient import TestClient

from app.main import app


client = TestClient(app)



def test_file_endpoint_rejects_unsupported_media_type():
    response = client.post(
        "/api/v1/assistant/respond-with-file",
        data={"question": "Explain this."},
        files={"file": ("notes.txt", b"plain text", "text/plain")},
    )
    assert response.status_code == 415


def test_file_endpoint_rejects_mismatched_file_signature():
    response = client.post(
        "/api/v1/assistant/respond-with-file",
        data={"question": "Explain this."},
        files={"file": ("notes.pdf", b"not a PDF", "application/pdf")},
    )
    assert response.status_code == 415


def test_file_endpoint_returns_mocked_gemini_answer(monkeypatch):
    from app import main
    from app.settings import AISettings

    async def fake_file_answer(question, mime_type, content, settings):
        assert question == "Explain this page."
        assert mime_type == "image/png"
        assert content.startswith(b"\x89PNG")
        assert settings.gemini_configured
        return "This page explains the water cycle."

    monkeypatch.setattr(main, "load_ai_settings", lambda: AISettings(provider="gemini", gemini_api_key="test-key"))
    monkeypatch.setattr(main, "generate_answer_with_file", fake_file_answer)
    png = b"\x89PNG\r\n\x1a\n" + b"test-image-data"
    response = client.post(
        "/api/v1/assistant/respond-with-file",
        data={"question": "Explain this page."},
        files={"file": ("page.png", png, "image/png")},
    )
    assert response.status_code == 200
    assert response.json() == {"answer": "This page explains the water cycle."}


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



def test_cors_allows_the_configured_github_pages_origin():
    response = client.get(
        "/health",
        headers={"Origin": "https://kswisskanopoly.github.io"},
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "https://kswisskanopoly.github.io"
    # Starlette omits this header when credentials are disabled (the secure default).
    assert "access-control-allow-credentials" not in response.headers


def test_cors_does_not_allow_an_unlisted_origin():
    response = client.get(
        "/health",
        headers={"Origin": "https://untrusted.example"},
    )

    assert response.status_code == 200
    assert "access-control-allow-origin" not in response.headers


def test_cors_preflight_allows_only_configured_origin_and_supported_method():
    response = client.options(
        "/api/v1/assistant/respond",
        headers={
            "Origin": "https://kswisskanopoly.github.io",
            "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "https://kswisskanopoly.github.io"
    assert "POST" in response.headers["access-control-allow-methods"]


def test_access_log_excludes_learner_content_and_query_strings(monkeypatch, caplog):
    import logging
    from app import main
    from app.settings import AISettings

    async def fake_generate_answer(question, settings):
        return "A safe test answer."

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    monkeypatch.setattr(main, "generate_answer", fake_generate_answer)

    private_question = "PRIVATE_LEARNER_QUESTION_8472"
    private_query_value = "PRIVATE_QUERY_TOKEN_9321"
    with caplog.at_level(logging.INFO, logger="app.access"):
        response = client.post(
            f"/api/v1/assistant/respond?token={private_query_value}",
            json={"question": private_question},
        )

    assert response.status_code == 200
    assert "request method=POST path=/api/v1/assistant/respond status_code=200" in caplog.text
    assert private_question not in caplog.text
    assert private_query_value not in caplog.text
    assert "test-key" not in caplog.text


def test_unexpected_assistant_error_returns_generic_response_without_sensitive_details(monkeypatch, caplog):
    import logging
    from fastapi.testclient import TestClient
    from app import main
    from app.settings import AISettings

    secret_message = "PRIVATE_INTERNAL_ERROR_SECRET_7319"

    async def failing_answer(question, settings):
        raise RuntimeError(secret_message)

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="openai", openai_api_key="test-key", openai_model="test-model"),
    )
    monkeypatch.setattr(main, "generate_answer", failing_answer)

    isolated_client = TestClient(main.app, raise_server_exceptions=False)
    with caplog.at_level(logging.ERROR, logger="app.errors"):
        response = isolated_client.post(
            "/api/v1/assistant/respond",
            json={"question": "Explain photosynthesis."},
        )

    assert response.status_code == 500
    assert response.json() == {
        "detail": "An unexpected server error occurred. Please try again."
    }
    assert secret_message not in response.text
    assert secret_message not in caplog.text
    assert "Unhandled application error" in caplog.text
    assert "exception_type=RuntimeError" in caplog.text



def test_security_response_headers_are_present_on_health_and_error_responses():
    expected_headers = {
        "content-security-policy": "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'",
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "referrer-policy": "strict-origin-when-cross-origin",
        "permissions-policy": "camera=(), microphone=(), geolocation=()",
    }

    health_response = client.get("/health")
    assert health_response.status_code == 200
    for header, value in expected_headers.items():
        assert health_response.headers[header] == value

    unavailable_response = client.post(
        "/api/v1/assistant/respond",
        json={"question": "Explain photosynthesis."},
    )
    assert unavailable_response.status_code == 503
    for header, value in expected_headers.items():
        assert unavailable_response.headers[header] == value


def test_api_documentation_routes_can_be_disabled(monkeypatch):
    import importlib
    from app import main

    monkeypatch.setenv("API_DOCS_ENABLED", "false")
    reloaded = importlib.reload(main)
    assert reloaded.app.docs_url is None
    assert reloaded.app.redoc_url is None
    assert reloaded.app.openapi_url is None

    # Restore the module-level app using the normal test environment.
    monkeypatch.delenv("API_DOCS_ENABLED", raising=False)
    importlib.reload(main)


def test_assistant_status_reports_gemini_configuration_without_claiming_connection(monkeypatch):
    from app import main
    from app.settings import AISettings

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="gemini", gemini_api_key="test-key"),
    )
    response = client.get("/api/v1/assistant/status")
    assert response.status_code == 200
    assert response.json()["available"] is True
    assert response.json()["live_ai_connected"] is False
    assert response.json()["provider_detected"] == "gemini"
    assert response.json()["gemini_key_present"] is True


def test_assistant_status_diagnostics_do_not_expose_api_key(monkeypatch):
    from app import main
    from app.settings import AISettings

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="none"),
    )
    response = client.get("/api/v1/assistant/status")
    assert response.status_code == 200
    assert response.json()["provider_detected"] == "none"
    assert response.json()["gemini_key_present"] is False
    assert "api_key" not in response.text
    assert "test-key" not in response.text


def test_assistant_returns_mocked_gemini_answer(monkeypatch):
    from app import main
    from app.settings import AISettings

    async def fake_generate_answer(question, settings):
        assert question == "Explain photosynthesis."
        assert settings.gemini_configured
        return "Plants use sunlight to make food."

    monkeypatch.setattr(
        main,
        "load_ai_settings",
        lambda: AISettings(provider="gemini", gemini_api_key="test-key"),
    )
    monkeypatch.setattr(main, "generate_answer", fake_generate_answer)
    response = client.post(
        "/api/v1/assistant/respond",
        json={"question": "Explain photosynthesis."},
    )
    assert response.status_code == 200
    assert response.json() == {"answer": "Plants use sunlight to make food."}
