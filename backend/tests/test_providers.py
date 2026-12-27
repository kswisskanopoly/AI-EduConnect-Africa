import asyncio
import logging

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

    async def post(self, url, *, headers, json):
        self.request = {"url": url, "headers": headers, "json": json}
        assert headers == {"x-goog-api-key": "server-side-test-key"}
        assert json["contents"][0]["parts"][0]["text"] == "Explain photosynthesis."
        prompt = json["systemInstruction"]["parts"][0]["text"]
        assert "learner" in prompt
        assert "freedom and agency" in prompt
        assert "maximum practical learning support" in prompt
        assert "cooperate constructively with the learner" in prompt
        assert "most useful safe assistance possible" in prompt
        assert "complete learning and research continuum" in prompt
        assert "primary-level foundations" in prompt
        assert "doctoral (PhD) work" in prompt
        assert "fundamental or frontier research" in prompt
        assert "do not impose an artificial ceiling on depth or ambition" in prompt
        assert "literature discovery and synthesis" in prompt
        assert "never fabricate sources, results, data, or research activity" in prompt
        assert "sensitive, controversial, unfamiliar, or unpopular topics" in prompt
        assert "free, freemium, or paid resources" in prompt
        assert "Distinguish established facts, uncertainty, interpretations, and opinions" in prompt
        assert "necessary and proportionate safeguards" in prompt
        assert "law, engineering, insurance, business, finance" in prompt
        assert "any field of study, discipline, profession, trade, or area of knowledge" in prompt
        assert "without arbitrary subject lists, exclusions, or limitations" in prompt
        assert "this list is illustrative, never exhaustive" in prompt
        assert "substantive general educational explanations" in prompt
        assert "relevant jurisdiction, date, technical standard, or policy context" in prompt
        assert "ordinary learning or discussion" in prompt
        assert "Connect learning with everyday life, community needs, workplaces" in prompt
        assert "requested accessibility needs, language, pace, available technology" in prompt
        assert "clear text alternatives to visual explanations" in prompt
        assert "independent study and collaborative projects" in prompt
        assert "simulations, examples, and untested ideas" in prompt
        assert "NH₃(aq)" in prompt
        assert "Section 24" in prompt
        assert "Chapter IV" in prompt
        assert "Christian Religious Knowledge (CRK)" in prompt
        assert "Islamic Religious Studies (IRS/IRK)" in prompt
        assert "Do not omit CRK" in prompt
        assert "Technical Drawing" in prompt
        assert "Hausa, French and Arabic" in prompt
        assert "right-to-left" in prompt
        assert "standard Markdown" in prompt
        return FakeResponse()


def test_gemini_adapter_sends_prompt_and_returns_text(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", FakeAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    answer = asyncio.run(_generate_gemini_answer("Explain photosynthesis.", settings))

    assert answer == "Photosynthesis uses sunlight. Plants make sugars."


def test_gemini_adapter_rejects_missing_configuration():
    with pytest.raises(ProviderNotConfigured):
        asyncio.run(_generate_gemini_answer(
            "Explain photosynthesis.",
            AISettings(provider="gemini"),
        ))


class ErrorResponse:
    status_code = 429

    def json(self):
        return {
            "error": {
                "code": 429,
                "status": "RESOURCE_EXHAUSTED",
                "message": "PRIVATE_PROVIDER_MESSAGE_DO_NOT_LOG",
            }
        }


class ErrorAsyncClient(FakeAsyncClient):
    async def post(self, url, *, headers, json):
        return ErrorResponse()


def test_gemini_adapter_maps_provider_http_errors_safely(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", ErrorAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    with pytest.raises(ProviderUnavailable):
        asyncio.run(_generate_gemini_answer("Explain photosynthesis.", settings))


def test_gemini_http_diagnostics_log_allowlisted_metadata_only(monkeypatch, caplog):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", ErrorAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="PRIVATE_API_KEY")
    private_question = "PRIVATE_LEARNER_QUESTION"

    with caplog.at_level(logging.WARNING, logger="app.providers"):
        with pytest.raises(ProviderUnavailable):
            asyncio.run(_generate_gemini_answer(private_question, settings))

    assert "provider_status_code=429" in caplog.text
    assert "provider_error_status=RESOURCE_EXHAUSTED" in caplog.text
    assert "provider_error_code=429" in caplog.text
    assert "PRIVATE_PROVIDER_MESSAGE_DO_NOT_LOG" not in caplog.text
    assert private_question not in caplog.text
    assert "PRIVATE_API_KEY" not in caplog.text


class TimeoutAsyncClient(FakeAsyncClient):
    async def post(self, url, *, headers, json):
        raise httpx.ReadTimeout("private transport details")


def test_gemini_adapter_maps_timeouts(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", TimeoutAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    with pytest.raises(ProviderTimeout):
        asyncio.run(_generate_gemini_answer("Explain photosynthesis.", settings))


def test_gemini_timeout_diagnostic_does_not_log_exception_details(monkeypatch, caplog):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", TimeoutAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="PRIVATE_API_KEY")

    with caplog.at_level(logging.WARNING, logger="app.providers"):
        with pytest.raises(ProviderTimeout):
            asyncio.run(_generate_gemini_answer("PRIVATE_LEARNER_QUESTION", settings))

    assert "failure_type=ReadTimeout" in caplog.text
    assert "private transport details" not in caplog.text
    assert "PRIVATE_LEARNER_QUESTION" not in caplog.text
    assert "PRIVATE_API_KEY" not in caplog.text
