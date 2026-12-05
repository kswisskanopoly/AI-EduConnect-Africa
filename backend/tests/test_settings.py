from app.settings import load_ai_settings


def test_ai_settings_default_to_disabled():
    settings = load_ai_settings({})

    assert settings.provider == "none"
    assert settings.openai_api_key is None
    assert settings.openai_model is None
    assert settings.openai_configured is False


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
