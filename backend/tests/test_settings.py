from app.settings import load_ai_settings, parse_allowed_origins


def test_ai_settings_default_to_disabled():
    settings = load_ai_settings({})

    assert settings.provider == "none"
    assert settings.openai_api_key is None
    assert settings.openai_model is None
    assert settings.openai_configured is False
    assert settings.gemini_api_key is None
    assert settings.gemini_configured is False
    assert settings.ai_configured is False
    assert settings.cors_allowed_origins == ("https://kswisskanopoly.github.io",)
    assert settings.api_docs_enabled is True


def test_api_docs_can_be_disabled_explicitly():
    settings = load_ai_settings({"API_DOCS_ENABLED": "false"})
    assert settings.api_docs_enabled is False


def test_api_docs_boolean_accepts_common_true_and_false_values():
    for value in ("true", "1", "yes", "on"):
        assert load_ai_settings({"API_DOCS_ENABLED": value}).api_docs_enabled is True
    for value in ("false", "0", "no", "off"):
        assert load_ai_settings({"API_DOCS_ENABLED": value}).api_docs_enabled is False


def test_invalid_api_docs_boolean_is_rejected():
    import pytest

    with pytest.raises(ValueError, match="API_DOCS_ENABLED"):
        load_ai_settings({"API_DOCS_ENABLED": "sometimes"})


def test_openai_configuration_requires_provider_key_and_model():
    settings = load_ai_settings(
        {
            "AI_PROVIDER": " OpenAI ",
            "OPENAI_API_KEY": " test-secret ",
            "OPENAI_MODEL": " example-model ",
        }
    )

    assert settings.provider == "openai"
    assert settings.openai_api_key == "test-secret"
    assert settings.openai_model == "example-model"
    assert settings.openai_configured is True
    assert settings.ai_configured is True


def test_openai_is_not_configured_when_key_is_missing():
    settings = load_ai_settings(
        {
            "AI_PROVIDER": "openai",
            "OPENAI_MODEL": "example-model",
        }
    )

    assert settings.openai_configured is False


def test_openai_secret_is_not_shown_in_settings_repr():
    settings = load_ai_settings(
        {
            "AI_PROVIDER": "openai",
            "OPENAI_API_KEY": "do-not-display-this",
            "OPENAI_MODEL": "example-model",
        }
    )

    assert "do-not-display-this" not in repr(settings)


def test_gemini_configuration_uses_default_model_and_hides_secret():
    settings = load_ai_settings(
        {
            "AI_PROVIDER": " GEMINI ",
            "GEMINI_API_KEY": " gemini-test-secret ",
        }
    )

    assert settings.provider == "gemini"
    assert settings.gemini_api_key == "gemini-test-secret"
    assert settings.gemini_model == "gemini-2.5-flash"
    assert settings.gemini_configured is True
    assert settings.ai_configured is True
    assert "gemini-test-secret" not in repr(settings)


def test_gemini_is_not_configured_without_selected_provider_or_key():
    assert load_ai_settings({"GEMINI_API_KEY": "test-key"}).gemini_configured is False
    assert load_ai_settings({"AI_PROVIDER": "gemini"}).gemini_configured is False


def test_gemini_model_can_be_overridden():
    settings = load_ai_settings(
        {
            "AI_PROVIDER": "gemini",
            "GEMINI_API_KEY": "test-key",
            "GEMINI_MODEL": "gemini-custom-model",
        }
    )

    assert settings.gemini_model == "gemini-custom-model"
    assert settings.gemini_configured is True


def test_cors_origins_are_parsed_and_deduplicated():
    assert parse_allowed_origins(
        " https://school.example,https://portal.example/,https://school.example "
    ) == ("https://school.example", "https://portal.example")


def test_cors_wildcard_and_paths_are_rejected():
    import pytest

    with pytest.raises(ValueError):
        parse_allowed_origins("*")
    with pytest.raises(ValueError):
        parse_allowed_origins("https://school.example/private")
