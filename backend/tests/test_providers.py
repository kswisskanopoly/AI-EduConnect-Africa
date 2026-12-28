import asyncio
import logging

import httpx
import pytest

from app.providers import (
    ProviderNotConfigured,
    ProviderTimeout,
    ProviderUnavailable,
    _generate_gemini_answer,
    generate_answer_with_file,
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
        assert timeout == 45.0
        self.request = None

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc, traceback):
        return False

    async def post(self, url, *, headers, json):
        self.request = {"url": url, "headers": headers, "json": json}
        assert headers == {"x-goog-api-key": "server-side-test-key"}
        assert json["contents"][0]["parts"][0]["text"] == "Explain photosynthesis."
        assert json["generationConfig"]["maxOutputTokens"] == 4096
        prompt = json["systemInstruction"]["parts"][0]["text"]
        assert "learner" in prompt
        assert "NH₃(aq)" in prompt
        assert "Section 24" in prompt
        assert "Chapter IV" in prompt
        assert "Christian Religious Knowledge (CRK)" in prompt
        assert "Islamic Religious Studies (IRS/IRK)" in prompt
        assert "Do not omit CRK" in prompt
        assert "Technical Drawing" in prompt
        assert "Hausa, French and Arabic" in prompt
        assert "For Yoruba language lessons" in prompt
        assert "The seven oral vowels are A, E, Ẹ, I, O, Ọ and U" in prompt
        assert "all 25 standard alphabet entries in this order: A B D E Ẹ F G GB H I J K L M N O Ọ P R S Ṣ T U W Y" in prompt
        assert "GB as one consonant digraph/alphabet entry" in prompt
        assert "ọkọ (husband, mid-mid), ọkọ́ (hoe, mid-high), ọkọ̀ (vehicle, mid-low), and ọ̀kọ̀ (spear, low-low)" in prompt
        assert "high (acute accent" in prompt
        assert "Ẹ káàárọ̀ (good morning)" in prompt
        assert "For Igbo language lessons" in prompt
        assert "standard 36-letter alphabet accurately" in prompt
        assert "Preserve the underdots in Ị, Ọ and Ụ" in prompt
        assert "Ṅ has a dot ABOVE the N" in prompt
        assert "Ndewo (hello)" in prompt
        assert "tone marks may be omitted" in prompt
        assert "The eight vowels are A, E, I, Ị, O, Ọ, U and Ụ" in prompt
        assert "nine consonant digraphs CH, GB, GH, GW, KP, KW, NW, NY and SH" in prompt
        assert "V and Z are included in the standard alphabet" in prompt
        assert "I is approximately /i/" in prompt
        assert "Ṅ has a dot ABOVE the N, not an underdot" in prompt
        assert "right-to-left" in prompt
        assert "28 basic letters in the conventional order" in prompt
        assert "ا د ذ ر ز و" in prompt
        assert "non-joining to a following letter on their left" in prompt
        assert "بَ (fatḥah, short /a/)" in prompt
        assert "بِ (kasrah, short /i/)" in prompt
        assert "بُ (ḍammah, short /u/)" in prompt
        assert "sukūn (ْ) as absence of a vowel" in prompt
        assert "long-vowel spelling patterns" in prompt
        assert "Hamza-bearing examples" in prompt
        assert "For beginner greeting and pronunciation lessons" in prompt
        assert "Salut (informal hi/bye)" in prompt
        assert "nasal vowel /ɔ̃/" in prompt
        assert "liaison /t/" in prompt
        assert "genuine visual decision tree" in prompt
        assert "standard Markdown" in prompt
        assert "For General Mathematics" in prompt
        assert "For Further Mathematics" in prompt
        assert "For Biology" in prompt
        assert "For Physics" in prompt
        assert "For Agricultural Science" in prompt
        assert "For Geography" in prompt
        assert "For Commerce" in prompt
        assert "For English Language" in prompt
        assert "For Literature-in-English" in prompt
        assert "not every literary device creates imagery" in prompt
        assert "onomatopoeia" in prompt
        assert "contextual effect" in prompt
        assert "For CRK" in prompt
        assert "Parable of the Good Samaritan" in prompt
        assert "Luke 10:25–37" in prompt
        assert "go and do likewise" in prompt.lower()
        assert "not supplied by the parable itself" in prompt
        assert "Levite accurately" in prompt
        assert "For IRS/IRK" in prompt
        assert "five obligatory daily prayers" in prompt
        assert "Fajr 2, Dhuhr 4, Asr 4, Maghrib 3 and Isha 4" in prompt
        assert "rinsing the mouth and nose" in prompt
        assert "opening Takbir" in prompt
        assert "final Tashahhud and Taslim" in prompt
        assert "schools of jurisprudence" in prompt
        assert "For Hausa, French and Arabic" in prompt
        assert "beginner present/continuous subject-aspect forms" in prompt
        assert "Tana shan ruwa" in prompt
        assert "Mun ci abinci" in prompt
        assert "Do not give forms such as Mun cin or Sun cin" in prompt
        assert "ordinary Hausa writing generally does not mark tone" in prompt
        assert "comprehension questions in Hausa and English" in prompt
        assert "learner choice" in prompt
        assert "Across all 22 Learning Hub subjects and language pathways" in prompt
        return FakeResponse()


def test_gemini_adapter_sends_prompt_and_returns_text(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", FakeAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    answer = asyncio.run(_generate_gemini_answer("Explain photosynthesis.", settings))

    assert answer == "Photosynthesis uses sunlight. Plants make sugars."



class TruncatedResponse(FakeResponse):
    def json(self):
        data = super().json()
        data["candidates"][0]["finishReason"] = "MAX_TOKENS"
        return data


class TruncatedAsyncClient(FakeAsyncClient):
    async def post(self, url, *, headers, json):
        await super().post(url, headers=headers, json=json)
        return TruncatedResponse()


def test_gemini_adapter_discloses_max_token_truncation(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", TruncatedAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    answer = asyncio.run(_generate_gemini_answer("Explain photosynthesis.", settings))

    assert answer.startswith("Photosynthesis uses sunlight. Plants make sugars.")
    assert "may be incomplete" in answer
    assert "Ask me to continue" in answer




def test_gemini_file_adapter_uses_shared_output_limit_and_discloses_truncation(monkeypatch):
    monkeypatch.setattr("app.providers.httpx.AsyncClient", TruncatedAsyncClient)
    settings = AISettings(provider="gemini", gemini_api_key="server-side-test-key")

    answer = asyncio.run(generate_answer_with_file(
        "Explain photosynthesis.",
        "image/png",
        b"fake-image-bytes",
        settings,
    ))

    assert "may be incomplete" in answer
    assert "Ask me to continue" in answer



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
