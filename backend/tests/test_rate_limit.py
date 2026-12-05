import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from redis.exceptions import RedisError

from app import rate_limit
from app.rate_limit import RateLimitSettings, enforce_assistant_rate_limit, load_rate_limit_settings


def test_rate_limit_is_disabled_by_default():
    settings = load_rate_limit_settings({})
    assert settings.enabled is False
    assert settings.requests == 20
    assert settings.window_seconds == 60
    assert settings.redis_url is None


def test_rate_limit_settings_load_shared_store_and_custom_limits():
    settings = load_rate_limit_settings(
        {
            "RATE_LIMIT_ENABLED": "true",
            "RATE_LIMIT_REQUESTS": "12",
            "RATE_LIMIT_WINDOW_SECONDS": "30",
            "REDIS_URL": "redis://localhost:6379/0",
        }
    )
    assert settings.enabled is True
    assert settings.requests == 12
    assert settings.window_seconds == 30
    assert settings.redis_url == "redis://localhost:6379/0"


@pytest.mark.parametrize(
    "values",
    [
        {"RATE_LIMIT_ENABLED": "sometimes"},
        {"RATE_LIMIT_REQUESTS": "0"},
        {"RATE_LIMIT_WINDOW_SECONDS": "-1"},
    ],
)
def test_invalid_rate_limit_settings_are_rejected(values):
    with pytest.raises(ValueError):
        load_rate_limit_settings(values)


class FakeRedis:
    def __init__(self, result=(2, 55), error=None):
        self.result = result
        self.error = error
        self.calls = []

    async def eval(self, script, number_of_keys, key, window_seconds):
        self.calls.append((script, number_of_keys, key, window_seconds))
        if self.error:
            raise self.error
        return self.result


def make_request(redis_client):
    return SimpleNamespace(
        app=SimpleNamespace(state=SimpleNamespace(rate_limit_redis=redis_client)),
        client=SimpleNamespace(host="203.0.113.10"),
    )


def test_disabled_rate_limit_does_not_require_redis(monkeypatch):
    monkeypatch.setattr(
        rate_limit,
        "load_rate_limit_settings",
        lambda: RateLimitSettings(enabled=False),
    )
    asyncio.run(enforce_assistant_rate_limit(make_request(None)))


def test_rate_limit_returns_429_and_retry_after_when_limit_is_exceeded(monkeypatch):
    fake_redis = FakeRedis(result=(21, 37))
    monkeypatch.setattr(
        rate_limit,
        "load_rate_limit_settings",
        lambda: RateLimitSettings(
            enabled=True,
            requests=20,
            window_seconds=60,
            redis_url="redis://localhost",
        ),
    )

    with pytest.raises(HTTPException) as error:
        asyncio.run(enforce_assistant_rate_limit(make_request(fake_redis)))

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "37"
    assert fake_redis.calls[0][1] == 1
    assert fake_redis.calls[0][3] == 60
    assert "203.0.113.10" not in fake_redis.calls[0][2]


def test_rate_limit_fails_closed_when_redis_is_not_configured(monkeypatch):
    monkeypatch.setattr(
        rate_limit,
        "load_rate_limit_settings",
        lambda: RateLimitSettings(enabled=True, redis_url=None),
    )
    with pytest.raises(HTTPException) as error:
        asyncio.run(enforce_assistant_rate_limit(make_request(None)))
    assert error.value.status_code == 503


def test_rate_limit_fails_closed_when_redis_is_unavailable(monkeypatch):
    fake_redis = FakeRedis(error=RedisError("private connection detail"))
    monkeypatch.setattr(
        rate_limit,
        "load_rate_limit_settings",
        lambda: RateLimitSettings(
            enabled=True,
            requests=20,
            window_seconds=60,
            redis_url="redis://localhost",
        ),
    )
    with pytest.raises(HTTPException) as error:
        asyncio.run(enforce_assistant_rate_limit(make_request(fake_redis)))
    assert error.value.status_code == 503
    assert "private connection detail" not in error.value.detail
