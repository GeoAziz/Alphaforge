"""
AF-TS-001 Qualification Battery 2: SignalProcessor Pipeline Validation.
Tests:
- R01: Contradictory signal resolution (opposing BUY/SELL for same instrument).
- R02: Correlation cluster constraints and exposure guards.
- R03: Kelly / risk-adjusted position sizing and confidence filtering.
- Deduplication and minimum confidence thresholds.
"""

import pytest
from datetime import datetime
from services.signal_processor import SignalProcessor

@pytest.fixture
def processor():
    return SignalProcessor()

def test_battery2_confidence_filtering(processor):
    """Signals below MIN_CONFIDENCE (0.50) must be dropped."""
    raw_signals = [
        {"ticker": "BTCUSDT", "signal_type": "BUY", "confidence": 0.45, "entry_price": 50000, "stop_loss": 49000, "take_profit": 52000},
        {"ticker": "ETHUSDT", "signal_type": "BUY", "confidence": 0.55, "entry_price": 3000, "stop_loss": 2900, "take_profit": 3200},
        {"ticker": "SOLUSDT", "signal_type": "BUY", "confidence": 0.80, "entry_price": 100, "stop_loss": 95, "take_profit": 115},
    ]
    processed = processor.process_signals(raw_signals)
    tickers = [s["ticker"] for s in processed]
    assert "BTCUSDT" not in tickers
    assert "ETHUSDT" in tickers
    assert "SOLUSDT" in tickers

def test_battery2_deduplication(processor):
    """Duplicate signals for the same ticker & direction must resolve to highest confidence."""
    raw_signals = [
        {"ticker": "BTCUSDT", "signal_type": "BUY", "confidence": 0.60, "entry_price": 50000, "stop_loss": 49000, "take_profit": 52000},
        {"ticker": "BTCUSDT", "signal_type": "BUY", "confidence": 0.85, "entry_price": 50000, "stop_loss": 49000, "take_profit": 52000},
    ]
    processed = processor.process_signals(raw_signals)
    assert len(processed) == 1
    # Note: multi-factor adjustments may modify 0.85, but base confidence was 0.85
    assert processed[0]["confidence_breakdown"]["base"] == 0.85

def test_battery2_contradictory_signal_handling(processor):
    """
    R01: Contradictory signals (BUY and SELL simultaneously on same instrument).
    _limit_per_ticker ensures only one signal survives per ticker, chosen by composite score.
    """
    raw_signals = [
        {"ticker": "ETHUSDT", "signal_type": "BUY", "confidence": 0.60, "drivers": ["RSI oversold"], "entry_price": 3000, "stop_loss": 2900, "take_profit": 3200},
        {"ticker": "ETHUSDT", "signal_type": "SELL", "confidence": 0.85, "drivers": ["Death Cross", "Bearish engulfing"], "entry_price": 3000, "stop_loss": 3100, "take_profit": 2800},
    ]
    processed = processor.process_signals(raw_signals)
    assert len(processed) == 1
    assert processed[0]["ticker"] == "ETHUSDT"
    # Higher confidence SELL signal must take precedence; no ambiguous simultaneous dispatch
    assert processed[0]["signal_type"] == "SELL"

def test_battery2_correlation_cluster_capping(processor):
    """
    R02: Correlation cluster constraints.
    alt_cluster: ['SOLUSDT', 'AVAXUSDT', 'DOTUSDT', 'ADAUSDT']
    MAX_CORRELATED_SIGNALS is 2. Top 2 by confidence must survive.
    """
    raw_signals = [
        {"ticker": "SOLUSDT", "signal_type": "BUY", "confidence": 0.90, "entry_price": 100, "stop_loss": 95, "take_profit": 115},
        {"ticker": "AVAXUSDT", "signal_type": "BUY", "confidence": 0.85, "entry_price": 30, "stop_loss": 28, "take_profit": 35},
        {"ticker": "DOTUSDT", "signal_type": "BUY", "confidence": 0.70, "entry_price": 7, "stop_loss": 6.5, "take_profit": 8},
        {"ticker": "ADAUSDT", "signal_type": "BUY", "confidence": 0.65, "entry_price": 0.5, "stop_loss": 0.45, "take_profit": 0.6},
    ]
    processed = processor.process_signals(raw_signals)
    surviving_tickers = [s["ticker"] for s in processed]
    assert len(surviving_tickers) == 2
    assert "SOLUSDT" in surviving_tickers
    assert "AVAXUSDT" in surviving_tickers
    assert "DOTUSDT" not in surviving_tickers
    assert "ADAUSDT" not in surviving_tickers

def test_battery2_position_sizing_bounds(processor):
    """
    R03: Risk-adjusted position sizing bounds.
    Verifies Kelly calculation, position_size_pct <= 25%, and risk metrics presence.
    """
    raw_signals = [
        {
            "ticker": "BTCUSDT",
            "signal_type": "BUY",
            "confidence": 0.75,
            "entry_price": 50000.0,
            "stop_loss": 48000.0,  # Risk = 2000
            "take_profit": 55000.0, # Reward = 5000 (R:R = 2.5)
            "drivers": ["EMA ribbon bullish", "MACD positive crossover"]
        }
    ]
    processed = processor.process_signals(raw_signals)
    assert len(processed) == 1
    sig = processed[0]
    assert "position_size_pct" in sig
    assert "position_size_usd" in sig
    assert "kelly_fraction" in sig
    assert 0.0 < sig["position_size_pct"] <= 25.0
    assert sig["position_size_usd"] <= 2500.0  # Max 25% of $10,000 portfolio
