"""
AF-TS-001 Qualification Battery 1: Deterministic Market Fixtures & Indicator Parity.
Asserts that TechnicalIndicators calculations exactly match independent mathematical oracles.
"""

import json
import pytest
import numpy as np
from utils.indicators import TechnicalIndicators

@pytest.fixture(scope="module")
def fixture_data():
    with open("backend/tests/qualification/fixtures/market_data_fixtures.json") as f:
        fixtures = json.load(f)
    with open("backend/tests/qualification/fixtures/expected_indicator_oracles.json") as f:
        oracles = json.load(f)
    return fixtures, oracles

def test_battery1_rsi_parity(fixture_data):
    fixtures, oracles = fixture_data
    tolerance = 1e-6

    for scenario_name, series in fixtures.items():
        closes = [x["close"] for x in series]
        expected_rsi = oracles[scenario_name]["rsi_14"]

        actual_rsi = TechnicalIndicators.calculate_rsi(closes, period=14)
        assert actual_rsi is not None, f"RSI returned None for {scenario_name}"
        assert abs(actual_rsi - expected_rsi) < tolerance, (
            f"RSI divergence on {scenario_name}: actual={actual_rsi}, expected={expected_rsi}"
        )

def test_battery1_macd_parity(fixture_data):
    fixtures, oracles = fixture_data
    tolerance = 1e-6

    for scenario_name, series in fixtures.items():
        closes = [x["close"] for x in series]
        expected_macd = oracles[scenario_name]["macd"]

        actual_macd = TechnicalIndicators.calculate_macd(closes, fast=12, slow=26, signal=9)
        assert actual_macd is not None, f"MACD returned None for {scenario_name}"

        for key in ["macd_line", "signal_line", "histogram"]:
            assert abs(actual_macd[key] - expected_macd[key]) < tolerance, (
                f"MACD {key} divergence on {scenario_name}: actual={actual_macd[key]}, expected={expected_macd[key]}"
            )

def test_battery1_bollinger_parity(fixture_data):
    fixtures, oracles = fixture_data
    tolerance = 1e-6

    for scenario_name, series in fixtures.items():
        closes = [x["close"] for x in series]
        expected_bb = oracles[scenario_name]["bollinger_20"]

        actual_bb = TechnicalIndicators.calculate_bollinger_bands(closes, period=20, std_dev=2.0)
        assert actual_bb is not None, f"Bollinger returned None for {scenario_name}"

        for key in ["upper_band", "middle_band", "lower_band", "bandwidth", "percent_b"]:
            assert abs(actual_bb[key] - expected_bb[key]) < tolerance, (
                f"Bollinger {key} divergence on {scenario_name}: actual={actual_bb[key]}, expected={expected_bb[key]}"
            )

def test_battery1_atr_parity(fixture_data):
    fixtures, oracles = fixture_data
    tolerance = 1e-6

    for scenario_name, series in fixtures.items():
        highs = [x["high"] for x in series]
        lows = [x["low"] for x in series]
        closes = [x["close"] for x in series]
        expected_atr = oracles[scenario_name]["atr_14"]

        actual_atr = TechnicalIndicators.calculate_atr(highs, lows, closes, period=14)
        assert actual_atr is not None, f"ATR returned None for {scenario_name}"
        assert abs(actual_atr - expected_atr) < tolerance, (
            f"ATR divergence on {scenario_name}: actual={actual_atr}, expected={expected_atr}"
        )

def test_battery1_insufficient_data_rejection():
    """Validates fail-closed behavior on insufficient warm-up bars."""
    short_prices = [100.0, 101.0, 102.0]
    assert TechnicalIndicators.calculate_rsi(short_prices, 14) is None
    assert TechnicalIndicators.calculate_macd(short_prices, 12, 26, 9) is None
    assert TechnicalIndicators.calculate_bollinger_bands(short_prices, 20) is None
    assert TechnicalIndicators.calculate_atr([105.0], [95.0], [100.0], 14) is None
