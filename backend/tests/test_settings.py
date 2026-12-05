from app.settings import load_ai_settings, parse_allowed_origins


def test_ai_settings_default_to_disabled():
    settings = load_ai_settings({})

    assert settings.provider == "none"
    assert settings.openai_api_key is None
    assert settings.openai_model is None
    assert settings.openai_configured is False
    assert settings.cors_allowed_origins == ("https://kswisskanopoly.github.io",)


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
