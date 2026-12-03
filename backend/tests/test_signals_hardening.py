"""
Automated hardening tests for /v1/signals/generate and ProspectiveWireListener.
Covers structured Qwen parsing, fail-closed guards, funding-rate methodology,
configurable R:R, RESEARCH_ONLY invariant, and end-to-end supervisory decisioning.
"""

import sys
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock, patch

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

# Isolate from ccxt dependency in services.__init__ when running in lightweight envs
if "services.execution_service" not in sys.modules:
    sys.modules["services.execution_service"] = MagicMock()

from routes.signals import router
from services.narrative_supervisory_filter import LLMSentiment
from services.prospective_wire_listener import ProspectiveWireListener

app = FastAPI()
app.include_router(router)
client = TestClient(app)


# ---------------------------------------------------------------------------
# 1. Qwen Structured Parsing, Bounds, Legacy Fallback & Failure Modes
# ---------------------------------------------------------------------------

def test_qwen_structured_json_valid():
    listener = ProspectiveWireListener(colab_base_url="http://colab.local", bearer_token="tok")
    mock_resp = MagicMock(status_code=200)
    mock_resp.json.return_value = {"raw_generation": '{"macro_sentiment": "BULLISH", "macro_confidence": 0.88}'}
    with patch("services.prospective_wire_listener.requests.post", return_value=mock_resp):
        sent, conf = listener.extract_macro_sentiment("BTCUSDT", "Fed cuts rates")
    assert sent == LLMSentiment.BULLISH
    assert conf == 0.88


@pytest.mark.parametrize("bad_payload", [
    '{"macro_sentiment": "BULLISH", "macro_confidence": 1.5}',     # > 1.0
    '{"macro_sentiment": "BULLISH", "macro_confidence": -0.1}',    # < 0.0
    '{"macro_sentiment": "MOON", "macro_confidence": 0.9}',        # invalid enum
    '{"macro_sentiment": "BULLISH"}',                              # missing confidence
    '{"macro_sentiment": "BULLISH", "macro_confidence": true}',    # bool confidence
    '{"macro_sentiment": "BULLISH", "macro_confidence":',          # malformed JSON (must NOT be rescued by keyword)
    '',                                                            # empty response
])
def test_qwen_malformed_or_out_of_bounds_fails_closed(bad_payload):
    listener = ProspectiveWireListener(colab_base_url="http://colab.local", bearer_token="tok")
    mock_resp = MagicMock(status_code=200)
    mock_resp.json.return_value = {"raw_generation": bad_payload}
    with patch("services.prospective_wire_listener.requests.post", return_value=mock_resp):
        sent, conf = listener.extract_macro_sentiment("BTCUSDT", "Headline")
    assert sent == LLMSentiment.MALFORMED
    assert conf == 0.0


def test_qwen_legacy_plain_text_fallback():
    listener = ProspectiveWireListener(colab_base_url="http://colab.local", bearer_token="tok")
    mock_resp = MagicMock(status_code=200)
    mock_resp.json.return_value = {"raw_generation": "The macro outlook is BEARISH due to tightening."}
    with patch("services.prospective_wire_listener.requests.post", return_value=mock_resp):
        sent, conf = listener.extract_macro_sentiment("BTCUSDT", "Rate hike")
    assert sent == LLMSentiment.BEARISH
    assert conf == 0.85


def test_qwen_timeout_and_unset_url_fail_closed():
    listener_no_url = ProspectiveWireListener(colab_base_url="", bearer_token="")
    assert listener_no_url.check_health() is False
    assert listener_no_url.extract_macro_sentiment("BTCUSDT", "Test") == (LLMSentiment.MALFORMED, 0.0)

    listener = ProspectiveWireListener(colab_base_url="http://colab.local", bearer_token="tok")
    with patch("services.prospective_wire_listener.requests.post", side_effect=TimeoutError("timed out")):
        assert listener.extract_macro_sentiment("BTCUSDT", "Test") == (LLMSentiment.MALFORMED, 0.0)


# ---------------------------------------------------------------------------
# 2. Funding-Rate Normalization, Penalties, Missing & Stale Data
# ---------------------------------------------------------------------------

def test_funding_rate_crowded_penalty_and_auditable_separation():
    fresh_ts = (datetime.now(timezone.utc) - timedelta(minutes=10)).isoformat()
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "funding_rate": 0.0010,  # 10 bps > 5 bps BTCUSDT threshold
        "funding_exchange": "BINANCE",
        "funding_timestamp": fresh_ts,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["direction"] == "BUY"  # never reverses direction
    assert d["status"] == "RESEARCH_ONLY"
    assert d["confidence"]["base_quant_evidence"] == 0.6714
    assert d["confidence"]["funding_adjustment"] == -0.1
    assert d["confidence"]["score"] == 0.5714
    funding_ev = [e for e in d["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]
    assert funding_ev["status"] == "CROWDED"
    assert funding_ev["exchange"] == "BINANCE"


def test_funding_rate_stale_and_missing_apply_zero_penalty():
    stale_ts = (datetime.now(timezone.utc) - timedelta(hours=12)).isoformat()
    r_stale = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "funding_rate": 0.0020,
        "funding_timestamp": stale_ts,
    })
    d_stale = r_stale.json()
    assert d_stale["confidence"]["funding_adjustment"] == 0.0
    assert d_stale["confidence"]["score"] == d_stale["confidence"]["base_quant_evidence"]
    assert [e for e in d_stale["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]["status"] == "STALE"

    r_missing = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
    })
    d_missing = r_missing.json()
    assert d_missing["confidence"]["funding_adjustment"] == 0.0
    assert [e for e in d_missing["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]["status"] == "MISSING"


# ---------------------------------------------------------------------------
# 3. Configurable R:R, RESEARCH_ONLY Invariant & End-to-End Supervisory Flow
# ---------------------------------------------------------------------------

def test_configurable_risk_reward_and_research_only_invariant():
    r = client.post("/v1/signals/generate", json={
        "instrument": "ETHUSDT",
        "current_price": 3000.0,
        "rsi_14": 70.0,
        "macd_hist": -5.0,
        "daily_volatility": 0.02,  # stop_dist = 3% = $90
        "risk_reward_ratio": 3.0,
        "macro_sentiment": "BEARISH",
        "macro_confidence": 0.90,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["direction"] == "SELL"
    assert d["status"] == "RESEARCH_ONLY"
    assert d["risk"]["validation_status"] == "APPROVED"
    assert d["risk_reward"] == 3.0
    assert d["stop_loss"] == 3090.0
    assert d["take_profit"] == 2730.0  # 3000 - 3 * 90


def test_end_to_end_supervisory_veto():
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "macro_sentiment": "BEARISH",
        "macro_confidence": 0.85,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["direction"] == "HOLD"
    assert d["reason_code"] == "VETO_BEARISH_MACRO_CONTRADICTION"
    assert d["status"] == "RESEARCH_ONLY"


# ---------------------------------------------------------------------------
# 4. AF-SPH-002: Point-in-Time Lookahead & Position-Sizing Boundaries
# ---------------------------------------------------------------------------

def test_funding_future_timestamp_rejected_as_lookahead():
    future_ts = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "funding_rate": 0.0020,
        "funding_timestamp": future_ts,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["confidence"]["funding_adjustment"] == 0.0
    funding_ev = [e for e in d["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]
    assert funding_ev["status"] == "FUTURE_TIMESTAMP_LOOKAHEAD"


def test_position_sizing_boundaries_and_invalid_portfolio():
    # Zero or negative equity rejected (422)
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "portfolio_equity": 0.0
    }).status_code == 422
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "portfolio_equity": -1000.0
    }).status_code == 422
    # Negative committed risk rejected (422)
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "committed_portfolio_risk_usd": -10.0
    }).status_code == 422

    # Exhausted portfolio headroom -> zero position, inactive trade, 0.0 risk_budget_pct
    r_exhausted = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0,
        "rsi_14": 30.0, "macd_hist": 12.0,
        "portfolio_equity": 100000.0, "committed_portfolio_risk_usd": 2500.0,
    })
    d_ex = r_exhausted.json()
    assert d_ex["risk"]["position_size"] is None
    assert d_ex["risk"]["risk_budget_pct"] == 0.0
    assert d_ex["risk"]["validation_status"] == "VETOED_OR_HOLD"
    assert d_ex["status"] == "RESEARCH_ONLY"



# ---------------------------------------------------------------------------
# 4. AF-SPH-002: Point-in-Time Lookahead & Position-Sizing Boundaries
# ---------------------------------------------------------------------------

def test_funding_future_timestamp_rejected_as_lookahead():
    future_ts = (datetime.now(timezone.utc) + timedelta(minutes=5)).isoformat()
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "funding_rate": 0.0020,
        "funding_timestamp": future_ts,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["confidence"]["funding_adjustment"] == 0.0
    funding_ev = [e for e in d["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]
    assert funding_ev["status"] == "FUTURE_TIMESTAMP_LOOKAHEAD"


def test_position_sizing_boundaries_and_invalid_portfolio():
    # Zero or negative equity rejected (422)
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "portfolio_equity": 0.0
    }).status_code == 422
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "portfolio_equity": -1000.0
    }).status_code == 422
    # Negative committed risk rejected (422)
    assert client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "committed_portfolio_risk_usd": -10.0
    }).status_code == 422

    # Exhausted portfolio headroom -> zero position, inactive trade, 0.0 risk_budget_pct
    r_exhausted = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0,
        "rsi_14": 30.0, "macd_hist": 12.0,
        "portfolio_equity": 100000.0, "committed_portfolio_risk_usd": 2500.0,
    })
    d_ex = r_exhausted.json()
    assert d_ex["risk"]["position_size"] is None
    assert d_ex["risk"]["risk_budget_pct"] == 0.0
    assert d_ex["risk"]["validation_status"] == "VETOED_OR_HOLD"
    assert d_ex["status"] == "RESEARCH_ONLY"

