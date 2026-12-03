import pytest

from services.market_data import MarketDataService


class _Cache:
    def __init__(self):
        self.values = {}

    async def get(self, key):
        return self.values.get(key)

    async def set(self, key, value, _ttl):
        self.values[key] = value


class _SentimentSources:
    def __init__(self, result):
        self.result = result

    async def fetch_sentiment(self):
        return self.result


@pytest.mark.asyncio
async def test_sentiment_with_no_observations_is_unavailable():
    service = MarketDataService.__new__(MarketDataService)
    service.cache = _Cache()
    service.data_sources = _SentimentSources({
        "sources": ["sample-provider"],
        "data": {"sample-provider": {"bullish_signals": 0, "neutral_signals": 0, "bearish_signals": 0}},
    })

    sentiment = await service.fetch_market_sentiment()

    assert sentiment["available"] is False
    assert sentiment["market_status"] == "UNAVAILABLE"
    assert sentiment["sources"] == ["sample-provider"]
    assert "sentiment:global" not in service.cache.values


@pytest.mark.asyncio
async def test_sentiment_reports_aggregated_observations_and_provider_names():
    service = MarketDataService.__new__(MarketDataService)
    service.cache = _Cache()
    service.data_sources = _SentimentSources({
        "sources": ["provider-a", "provider-b"],
        "data": {
            "provider-a": {"bullish_signals": 2, "neutral_signals": 0, "bearish_signals": 2},
            "provider-b": {"bullish_signals": 2, "neutral_signals": 1, "bearish_signals": 3},
        },
    })

    sentiment = await service.fetch_market_sentiment()

    assert sentiment["available"] is True
    assert sentiment["sources"] == ["provider-a", "provider-b"]
    assert sentiment["composite_score"] == -10
    assert sentiment["bullish_pct"] == 40
    assert sentiment["neutral_pct"] == 10
    assert sentiment["bearish_pct"] == 50


@pytest.mark.asyncio
async def test_data_quality_does_not_invent_latency_or_uptime():
    service = MarketDataService.__new__(MarketDataService)

    class _Sources:
        def get_health_status(self):
            return {"provider-a": {"available": True}}

    service.data_sources = _Sources()

    quality = await service.fetch_data_quality()

    assert quality[0]["source"] == "provider-a"
    assert quality[0]["status"] == "HEALTHY"
    assert quality[0]["latency_ms"] is None
    assert quality[0]["uptime_pct"] is None
    assert quality[0]["data_points_24h"] is None
    assert quality[0]["checked_at"]
