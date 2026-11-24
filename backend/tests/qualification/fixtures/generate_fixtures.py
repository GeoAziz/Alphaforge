"""
Deterministic Market Data Fixtures Generator & Independent Mathematical Oracles.
Conforms strictly to AF-TS-001 Section 2 (AF-TS-001-R04).

Produces:
- 3 deterministic synthetic scenarios (50 bars each):
  1. TRENDING_BULLISH: Upward drift with controlled pullbacks.
  2. MEAN_REVERTING: Oscillating sine wave between support and resistance.
  3. FLASH_CRASH_VOLATILITY: High-volatility gap-down and recovery.
- Independent mathematical oracles calculating exact RSI, MACD, Bollinger Bands, and ATR.
"""

import json
import math
import hashlib
from typing import Dict, List, Any
import numpy as np

def generate_trending_bullish(bars: int = 50, start_price: float = 100.0) -> List[Dict[str, float]]:
    data = []
    price = start_price
    for i in range(bars):
        step = 1.0 + 0.3 * math.sin(i * 0.5)
        open_p = price
        close_p = price + step
        high_p = max(open_p, close_p) + 0.5
        low_p = min(open_p, close_p) - 0.4
        vol = 1000.0 + 50.0 * (i % 5)
        data.append({
            "timestamp": 1700000000 + i * 3600,
            "open": round(open_p, 4),
            "high": round(high_p, 4),
            "low": round(low_p, 4),
            "close": round(close_p, 4),
            "volume": round(vol, 2)
        })
        price = close_p
    return data

def generate_mean_reverting(bars: int = 50, mean_price: float = 50.0) -> List[Dict[str, float]]:
    data = []
    for i in range(bars):
        cycle = 5.0 * math.sin(i * (2 * math.pi / 12))
        open_p = mean_price + cycle
        close_p = mean_price + 5.0 * math.sin((i + 1) * (2 * math.pi / 12))
        high_p = max(open_p, close_p) + 0.8
        low_p = min(open_p, close_p) - 0.8
        vol = 800.0 + 20.0 * (i % 3)
        data.append({
            "timestamp": 1700000000 + i * 3600,
            "open": round(open_p, 4),
            "high": round(high_p, 4),
            "low": round(low_p, 4),
            "close": round(close_p, 4),
            "volume": round(vol, 2)
        })
    return data

def generate_flash_crash(bars: int = 50, base_price: float = 150.0) -> List[Dict[str, float]]:
    data = []
    price = base_price
    for i in range(bars):
        if i == 25:
            # Massive gap down
            open_p = price
            close_p = price - 35.0
            high_p = open_p + 1.0
            low_p = close_p - 5.0
            vol = 10000.0
        elif 26 <= i <= 28:
            # High volatility bottoming
            open_p = price
            close_p = price + (2.0 if i % 2 == 0 else -2.0)
            high_p = max(open_p, close_p) + 6.0
            low_p = min(open_p, close_p) - 6.0
            vol = 6000.0
        else:
            open_p = price
            close_p = price + 0.5 * math.cos(i)
            high_p = max(open_p, close_p) + 0.7
            low_p = min(open_p, close_p) - 0.7
            vol = 1200.0
        data.append({
            "timestamp": 1700000000 + i * 3600,
            "open": round(open_p, 4),
            "high": round(high_p, 4),
            "low": round(low_p, 4),
            "close": round(close_p, 4),
            "volume": round(vol, 2)
        })
        price = close_p
    return data

# ============================================================================
# Independent Mathematical Oracles matching AF TechnicalIndicators definitions
# ============================================================================

def oracle_rsi(closes: List[float], period: int = 14) -> float:
    deltas = np.diff(closes)
    gains = np.where(deltas > 0, deltas, 0.0)
    losses = np.where(deltas < 0, -deltas, 0.0)
    avg_gain = float(np.mean(gains[-period:]))
    avg_loss = float(np.mean(losses[-period:]))
    if avg_loss == 0.0:
        return 100.0 if avg_gain > 0 else 50.0
    rs = avg_gain / avg_loss
    return 100.0 - (100.0 / (1.0 + rs))

def oracle_ema(prices: np.ndarray, period: int) -> np.ndarray:
    mult = 2.0 / (period + 1)
    ema = np.zeros(len(prices))
    ema[0] = prices[0]
    for i in range(1, len(prices)):
        ema[i] = prices[i] * mult + ema[i - 1] * (1.0 - mult)
    return ema

def oracle_macd(closes: List[float], fast: int = 12, slow: int = 26, signal: int = 9) -> Dict[str, float]:
    arr = np.array(closes)
    ema_fast = oracle_ema(arr, fast)
    ema_slow = oracle_ema(arr, slow)
    macd_line = ema_fast - ema_slow
    signal_line = oracle_ema(macd_line, signal)
    histogram = macd_line - signal_line
    return {
        "macd_line": float(macd_line[-1]),
        "signal_line": float(signal_line[-1]),
        "histogram": float(histogram[-1])
    }

def oracle_bollinger(closes: List[float], period: int = 20, std_dev: float = 2.0) -> Dict[str, float]:
    window = np.array(closes[-period:])
    mid = float(np.mean(window))
    std = float(np.std(window))
    upper = mid + std_dev * std
    lower = mid - std_dev * std
    cur = closes[-1]
    pct_b = (cur - lower) / (upper - lower) if upper != lower else 0.5
    bw = (upper - lower) / mid if mid != 0 else 0.0
    return {
        "upper_band": upper,
        "middle_band": mid,
        "lower_band": lower,
        "bandwidth": bw,
        "percent_b": pct_b
    }

def oracle_atr(highs: List[float], lows: List[float], closes: List[float], period: int = 14) -> float:
    h = np.array(highs)
    l = np.array(lows)
    c = np.array(closes)
    tr1 = h - l
    tr2 = np.abs(h - np.roll(c, 1))
    tr3 = np.abs(l - np.roll(c, 1))
    tr = np.maximum(tr1, np.maximum(tr2, tr3))
    return float(np.mean(tr[-period:]))

def build_fixtures():
    fixtures = {
        "TRENDING_BULLISH": generate_trending_bullish(50),
        "MEAN_REVERTING": generate_mean_reverting(50),
        "FLASH_CRASH_VOLATILITY": generate_flash_crash(50),
    }

    oracles = {}
    for name, series in fixtures.items():
        closes = [x["close"] for x in series]
        highs = [x["high"] for x in series]
        lows = [x["low"] for x in series]
        oracles[name] = {
            "rsi_14": oracle_rsi(closes, 14),
            "macd": oracle_macd(closes, 12, 26, 9),
            "bollinger_20": oracle_bollinger(closes, 20, 2.0),
            "atr_14": oracle_atr(highs, lows, closes, 14),
        }

    fixtures_json = json.dumps(fixtures, indent=2)
    oracles_json = json.dumps(oracles, indent=2)

    with open("backend/tests/qualification/fixtures/market_data_fixtures.json", "w") as f:
        f.write(fixtures_json)

    with open("backend/tests/qualification/fixtures/expected_indicator_oracles.json", "w") as f:
        f.write(oracles_json)

    print("Fixtures and Oracles generated:")
    print("  market_data_fixtures.json SHA-256:", hashlib.sha256(fixtures_json.encode()).hexdigest())
    print("  expected_indicator_oracles.json SHA-256:", hashlib.sha256(oracles_json.encode()).hexdigest())

if __name__ == "__main__":
    build_fixtures()
