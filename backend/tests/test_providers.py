import httpx
import pytest

from app.providers import (
    ProviderNotConfigured,
    ProviderTimeout,
    ProviderUnavailable,
    _generate_gemini_answer,
)
from app.settings import AISettings


class FakeResponse:
    status_code = 200

    def json(self):
        return {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {"text": "Photosynthesis uses sunlight."},
                            {"text": "Plants make sugars."},
                        ]
                    }
                }
            ]
        }


class FakeAsyncClient:
    def __init__(self, *, timeout):
        assert timeout == 20.0
        self.request = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, traceback):
        return False

    async def post(self, url, *, params, json):
        self.request = {"url": url, "params": params, "json": json}
        assert params == {"key": "server-side-test-key"}
        assert json["contents"][0]["parts"][0]["text"] == "Explain photosynthesis."
        assert "learner" in json["systemInstruction"]["parts"][0]["text"]
        return FakeResponse()


@pytest.mark.asyncio
async def test_gemini_adapter_sends_prompt_and_returns_text(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", FakeAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    answer = await _generate_gemini_answer("Explain photosynthesis.", settings)

    assert answer == "Photosynthesis uses sunlight. Plants make sugars."


@pytest.mark.asyncio
async def test_gemini_adapter_rejects_missing_configuration():
    with pytest.raises(ProviderNotConfigured):
        await _generate_gemini_answer(
            "Explain photosynthesis.",
            AISettings(provider="gemini"),
        )


class ErrorResponse:
    status_code = 429


class ErrorAsyncClient(FakeAsyncClient):
    async def post(self, url, *, params, json):
        return ErrorResponse()


@pytest.mark.asyncio
async def test_gemini_adapter_maps_provider_http_errors_safely(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", ErrorAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    with pytest.raises(ProviderUnavailable):
        await _generate_gemini_answer("Explain photosynthesis.", settings)


class TimeoutAsyncClient(FakeAsyncClient):
    async def post(self, url, *, params, json):
        raise httpx.ReadTimeout("private transport details")


@pytest.mark.asyncio
async def test_gemini_adapter_maps_timeouts(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", TimeoutAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    with pytest.raises(ProviderTimeout):
        await _generate_gemini_answer("Explain photosynthesis.", settings)
