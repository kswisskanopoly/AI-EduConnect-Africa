import asyncio
from types import SimpleNamespace

import pytest

from app.providers import (
    ProviderNotConfigured,
    ProviderUnavailable,
    generate_answer,
)
from app.settings import AISettings


class FakeResponses:
    def __init__(self, response=None, error=None):
        self.response = response
        self.error = error
        self.kwargs = None

    async def create(self, **kwargs):
        self.kwargs = kwargs
        if self.error:
            raise self.error
        return self.response


class FakeClient:
    def __init__(self, response=None, error=None):
        self.responses = FakeResponses(response=response, error=error)
        self.closed = False

    async def close(self):
        self.closed = True


def configured_settings():
    return AISettings(
        provider="openai",
        openai_api_key="test-key",
        openai_model="test-model",
    )


def test_generate_answer_uses_responses_api_and_closes_client(monkeypatch):
    import app.providers as providers

    fake = FakeClient(response=SimpleNamespace(output_text="  Learn step by step.  "))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)

    answer = asyncio.run(generate_answer("Explain fractions.", configured_settings()))

    assert answer == "Learn step by step."
    assert fake.responses.kwargs["model"] == "test-model"
    assert fake.responses.kwargs["input"] == "Explain fractions."
    assert fake.responses.kwargs["max_output_tokens"] == 500
    assert fake.closed is True


def test_generate_answer_includes_learner_safety_and_accuracy_instructions(monkeypatch):
    import app.providers as providers

    fake = FakeClient(response=SimpleNamespace(output_text="A clear explanation."))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)

    asyncio.run(generate_answer("Explain fractions.", configured_settings()))

    instructions = fake.responses.kwargs["instructions"]
    assert "age-appropriate language" in instructions
    assert "invent sources or citations" in instructions
    assert "verified against a particular national curriculum" in instructions
    assert "Do not request, retain, or repeat passwords" in instructions
    assert "qualified professional" in instructions
    assert "trusted adult" in instructions


def test_generate_answer_rejects_missing_configuration():
    with pytest.raises(ProviderNotConfigured):
        asyncio.run(generate_answer("Explain fractions.", AISettings()))


def test_generate_answer_rejects_empty_provider_output(monkeypatch):
    import app.providers as providers

    fake = FakeClient(response=SimpleNamespace(output_text=""))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)

    with pytest.raises(ProviderUnavailable):
        asyncio.run(generate_answer("Explain fractions.", configured_settings()))
    assert fake.closed is True


def test_generate_answer_maps_connection_error_without_exposing_details(monkeypatch):
    import app.providers as providers
    import httpx
    from openai import APIConnectionError

    # The SDK exception requires a real request object; None raises before
    # the provider adapter can handle the simulated connection failure.
    fake = FakeClient(error=APIConnectionError(request=httpx.Request("GET", "https://example.test")))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)

    with pytest.raises(ProviderUnavailable):
        asyncio.run(generate_answer("Explain fractions.", configured_settings()))
    assert fake.closed is True
