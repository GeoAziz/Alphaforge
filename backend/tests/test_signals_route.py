"""
Integration test suite for POST /v1/signals/generate endpoint (AF-PROD-001).
Tests User Stories US-001 through US-007:
  - Technical SELL vetoed to HOLD on macro BULLISH contradiction (US-001 / US-002)
  - Confirmation of aligned signals with risk/reward targets (US-003)
  - Volatility-adjusted position sizing and portfolio risk budget caps (US-004)
  - Rejection / refusal when input data is missing or incomplete (US-007)
"""

import pytest
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_signal_generate_missing_data_rejection():
    """US-007: Missing data must reject signal with REJECT_INSUFFICIENT_DATA."""
    payload = {
        "instrument": "AVAXUSDT",
        "current_price": 34.20,
        "rsi_14": None,  # Missing
        "macd_hist": None  # Missing
    }
    response = client.post("/v1/signals/generate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["direction"] == "HOLD"
    assert data["reason_code"] == "REJECT_INSUFFICIENT_DATA"
    assert data["risk"]["validation_status"] == "DATA_INCOMPLETE_REJECT"
    assert data["risk"]["position_size"] is None

def test_signal_generate_supervisory_veto():
    """US-001 & US-002: Technical SELL contradicted by macro BULLISH must be vetoed to HOLD."""
    payload = {
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 68.5,       # Technical SELL condition
        "macd_hist": -14.2,    # Bearish cross
        "funding_rate": 0.0012,
        "daily_volatility": 0.028,
        "portfolio_equity": 100000.0,
        "committed_portfolio_risk_usd": 1200.0,
        "headline_text": "Federal Reserve initiates emergency liquidity injection facility.",
        "macro_sentiment": "BULLISH",
        "macro_confidence": 0.85
    }
    response = client.post("/v1/signals/generate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["direction"] == "HOLD"
    assert data["reason_code"] == "VETO_BULLISH_MACRO_CONTRADICTION"
    assert data["risk"]["validation_status"] == "VETOED_OR_HOLD"
    assert data["risk"]["position_size"] is None
    assert "contradictions" in data["evidence"]
    assert len(data["evidence"]["contradictions"]) > 0

def test_signal_generate_confirmed_long():
    """US-003 & US-004: Technical BUY confirmed by macro BULLISH with exact risk sizing."""
    payload = {
        "instrument": "BTCUSDT",
        "current_price": 90000.0,
        "rsi_14": 28.0,       # Oversold Technical BUY condition
        "macd_hist": 22.5,     # Bullish cross
        "funding_rate": -0.0008,
        "daily_volatility": 0.020,  # 2.0% daily vol -> stop dist = 3.0% = $2,700
        "portfolio_equity": 100000.0,
        "committed_portfolio_risk_usd": 800.0,  # Headroom = $2,000 - $800 = $1,200
        "headline_text": "Institutional ETFs see record single-day net inflows.",
        "macro_sentiment": "BULLISH",
        "macro_confidence": 0.90
    }
    response = client.post("/v1/signals/generate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["direction"] == "BUY"
    assert data["reason_code"] == "CONVICTION_CONFIRMED_BULL"
    assert data["entry"] == 90000.0
    assert data["stop_loss"] < 90000.0
    assert data["take_profit"] > 90000.0
    assert data["risk_reward"] == 2.5
    assert data["risk"]["validation_status"] == "APPROVED"
    assert data["risk"]["position_size"] is not None
    assert data["risk"]["position_size"] > 0
    # Headroom check: remaining budget is $1,200. Max risk loss must not exceed $1,200
    assert data["risk"]["max_risk_loss_usd"] <= 1200.01

def test_signal_generate_portfolio_cap_throttling():
    """US-004: When portfolio headroom is tight, position size must be scaled down."""
    payload = {
        "instrument": "ETHUSDT",
        "current_price": 3000.0,
        "rsi_14": 30.0,
        "macd_hist": 15.0,
        "daily_volatility": 0.025,
        "portfolio_equity": 100000.0,
        "committed_portfolio_risk_usd": 1700.0, # Cap is $2,000 -> only $300 headroom
        "headline_text": "Layer 1 upgrades successfully activate throughput increases.",
        "macro_sentiment": "BULLISH",
        "macro_confidence": 0.85
    }
    response = client.post("/v1/signals/generate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["direction"] == "BUY"
    # Max risk loss must be capped by the $300 remaining headroom
    assert data["risk"]["max_risk_loss_usd"] <= 300.01
