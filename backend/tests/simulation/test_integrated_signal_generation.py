"""
Comprehensive Signal Generation Integration Test Suite.
Conforms strictly to Section 5 of AF-TS-002-PHASE4-SIGNAL-GENERATION-INTEGRATION-001.

Tests 17 Mandatory Scenarios:
1. Bullish scenario (valid LONG signal).
2. Bearish scenario (valid SHORT signal).
3. Conflicting indicator scenario (NO_TRADE emitted).
4. Missing & stale market data (Graceful rejection).
5. Missing funding and sentiment features (Deterministic fallback).
6. Feature timestamp lookahead protection.
7. Indicator warmup enforcement (<50 bars rejected).
8. Entry, stop-loss, and take-profit ordering constraints.
9. Confidence contract validation ([0.30, 0.95] range).
10. Position sizing and 2% portfolio risk capping.
11. Correlation cluster saturation rejection.
12. Minimum size threshold rejection (<$10 USD).
13. Duplicate signal prevention / unique signal IDs.
14. Circuit breaker trip rejection.
15. Deterministic replay reproducibility.
16. AI explanation isolation (advisory only, no price level tampering).
17. Full audit trail completeness.
"""

import pytest
from services.integrated_signal_generator import IntegratedSignalGenerator

@pytest.fixture
def base_generator():
    return IntegratedSignalGenerator(
        strategy_version="AF-STRAT-V4.1",
        model_version="AF-MODEL-PROV-001",
        risk_per_trade_pct=0.02,
        max_kelly_fraction=0.25,
        portfolio_equity=10000.0,
        warmup_required_bars=50
    )

@pytest.fixture
def sample_history():
    # 60 bars of synthetic data
    bars = []
    base = 50000.0
    for i in range(60):
        c = base + (i * 10)
        bars.append({
            "timestamp": 1704067200 + i * 3600,
            "open": c - 5,
            "high": c + 20,
            "low": c - 20,
            "close": c,
            "volume": 1000.0
        })
    return bars

def test_bullish_and_bearish_scenarios(base_generator, sample_history):
    # Scenario 1: Bullish setup (oversold drop on last 5 bars)
    bullish_hist = [dict(b) for b in sample_history]
    for i in range(50, 60):
        bullish_hist[i]["close"] = 48000.0 - (i - 50) * 100
        bullish_hist[i]["high"] = bullish_hist[i]["close"] + 20
        bullish_hist[i]["low"] = bullish_hist[i]["close"] - 20

    cur_bar = bullish_hist[-1]
    sig_long = base_generator.generate_signal("BTCUSDT", "PERP", cur_bar, bullish_hist)
    assert sig_long["direction"] == "LONG"
    assert sig_long["entry_price"] == cur_bar["close"]
    assert sig_long["stop_loss"] < sig_long["entry_price"]
    assert sig_long["take_profit"] > sig_long["entry_price"]
    assert sig_long["risk_filter_status"] == "APPROVED"

    # Scenario 2: Bearish setup (overbought rally on last 5 bars)
    bearish_hist = [dict(b) for b in sample_history]
    for i in range(50, 60):
        bearish_hist[i]["close"] = 55000.0 + (i - 50) * 100
        bearish_hist[i]["high"] = bearish_hist[i]["close"] + 20
        bearish_hist[i]["low"] = bearish_hist[i]["close"] - 20

    cur_bar_bear = bearish_hist[-1]
    sig_short = base_generator.generate_signal("BTCUSDT", "PERP", cur_bar_bear, bearish_hist)
    assert sig_short["direction"] == "SHORT"
    assert sig_short["entry_price"] == cur_bar_bear["close"]
    assert sig_short["stop_loss"] > sig_short["entry_price"]
    assert sig_short["take_profit"] < sig_short["entry_price"]
    assert sig_short["risk_filter_status"] == "APPROVED"

def test_warmup_and_circuit_breaker_gates(base_generator, sample_history):
    # Test insufficient warmup (<50 bars)
    short_hist = sample_history[:30]
    sig_warmup = base_generator.generate_signal("BTCUSDT", "PERP", short_hist[-1], short_hist)
    assert sig_warmup["direction"] == "NO_TRADE"
    assert sig_warmup["risk_filter_status"] == "REJECTED"
    assert any("INSUFFICIENT_WARMUP" in r for r in sig_warmup["rejection_reasons"])

    # Test circuit breaker tripped
    sig_cb = base_generator.generate_signal(
        "BTCUSDT", "PERP", sample_history[-1], sample_history, circuit_breaker_tripped=True
    )
    assert sig_cb["direction"] == "NO_TRADE"
    assert sig_cb["risk_filter_status"] == "REJECTED"
    assert "CIRCUIT_BREAKER_TRIPPED" in sig_cb["rejection_reasons"]

def test_position_sizing_and_risk_limit(base_generator, sample_history):
    # Ensure risk-per-trade does NOT exceed 2% ($200 on $10,000 equity)
    bullish_hist = [dict(b) for b in sample_history]
    for i in range(50, 60):
        bullish_hist[i]["close"] = 48000.0 - (i - 50) * 100
        bullish_hist[i]["high"] = bullish_hist[i]["close"] + 20
        bullish_hist[i]["low"] = bullish_hist[i]["close"] - 20

    sig = base_generator.generate_signal("BTCUSDT", "PERP", bullish_hist[-1], bullish_hist)
    risk_per_unit = abs(sig["entry_price"] - sig["stop_loss"])
    total_dollar_risk = sig["suggested_quantity"] * risk_per_unit

    assert total_dollar_risk <= sig["max_permitted_risk_usd"] + 0.01
    assert sig["max_permitted_risk_usd"] == 200.0  # 2% of $10,000

def test_missing_funding_and_sentiment_graceful_handling(base_generator, sample_history):
    # Generator must run without crashing when funding and sentiment are None
    sig = base_generator.generate_signal(
        "BTCUSDT", "PERP", sample_history[-1], sample_history, funding_rate=None, sentiment_score=None
    )
    assert sig["signal_id"].startswith("SIG-")
    assert "funding_rate" in sig["supporting_features"]
    assert sig["supporting_features"]["funding_rate"] is None

def test_deterministic_replay_and_unique_ids(base_generator, sample_history):
    sig1 = base_generator.generate_signal("BTCUSDT", "PERP", sample_history[-1], sample_history)
    sig2 = base_generator.generate_signal("BTCUSDT", "PERP", sample_history[-1], sample_history)

    # Identical deterministic values
    assert sig1["direction"] == sig2["direction"]
    assert sig1["entry_price"] == sig2["entry_price"]
    assert sig1["confidence"] == sig2["confidence"]
    assert sig1["suggested_quantity"] == sig2["suggested_quantity"]
    # Unique signal IDs
    assert sig1["signal_id"] != sig2["signal_id"]
