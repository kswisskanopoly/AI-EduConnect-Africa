from types import SimpleNamespace

import asyncio

from app.providers import (
    ProviderNotConfigured,
    ProviderTimeout,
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


def test_generate_answer_uses_responses_api_and_closes_client(monkeypatch):
    import app.providers as providers

    fake = FakeClient(response=SimpleNamespace(output_text="  Learn step by step.  "))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)

    settings = AISettings(
        provider="openai",
        openai_api_key="test-key",
        openai_model="test-model",
    )
    answer = asyncio.run(generate_answer("Explain fractions.", settings))

    assert answer == "Learn step by step."
    assert fake.responses.kwargs["model"] == "test-model"
    assert fake.responses.kwargs["input"] == "Explain fractions."
    assert fake.responses.kwargs["max_output_tokens"] == 500
    assert fake.closed is True


@pytest.mark.asyncio
async def test_generate_answer_rejects_missing_configuration():
    try:
        asyncio.run(generate_answer("Explain fractions.", AISettings()))
    except ProviderNotConfigured:
        pass
    else:
        raise AssertionError("Expected ProviderNotConfigured")


@pytest.mark.asyncio
async def test_generate_answer_rejects_empty_provider_output(monkeypatch):
    import app.providers as providers

    fake = FakeClient(response=SimpleNamespace(output_text=""))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)
    settings = AISettings(
        provider="openai",
        openai_api_key="test-key",
        openai_model="test-model",
    )

    try:
        asyncio.run(generate_answer("Explain fractions.", settings))
    except ProviderUnavailable:
        pass
    else:
        raise AssertionError("Expected ProviderUnavailable")
    assert fake.closed is True


@pytest.mark.asyncio
async def test_generate_answer_does_not_expose_provider_error(monkeypatch):
    import app.providers as providers

    from openai import APIConnectionError

    fake = FakeClient(error=APIConnectionError(request=None))
    monkeypatch.setattr(providers, "AsyncOpenAI", lambda **kwargs: fake)
    settings = AISettings(
        provider="openai",
        openai_api_key="test-key",
        openai_model="test-model",
    )

    with pytest.raises(ProviderUnavailable):
        await generate_answer("Explain fractions.", settings)
    assert fake.closed is True
