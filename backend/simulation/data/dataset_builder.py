"""
AF-TS-002 Point-in-Time Historical Dataset Ingestion & Walk-Forward Partitioning.
Conforms strictly to MR-003, MR-005, MR-007, and MR-008.

Generates:
1. Deterministic Multi-Asset Historical OHLCV Dataset:
   - BTCUSDT (Benchmark Core)
   - ETHUSDT (High Beta Large Cap)
   - SOLUSDT (High Beta Alt)
   Spans 4 chronological market regimes across 400 hourly bars:
   - Regime 1 (Bars 0-100): BULL_TREND (Expanding volume, upward drift)
   - Regime 2 (Bars 100-200): BEAR_TREND (Persistent sell pressure)
   - Regime 3 (Bars 200-300): SIDEWAYS_CHOP (Mean-reverting range)
   - Regime 4 (Bars 300-400): FLASH_CRASH_RECOVERY (Liquidity gap & rebound)

2. Chronological Walk-Forward Window Splitting:
   - In-Sample (IS / Warm-up): Bars 0 - 240 (60%)
   - Out-of-Sample (OOS / Evaluation): Bars 240 - 400 (40%) [FROZEN]
"""

import json
import math
import hashlib
from typing import Dict, List, Any

def generate_multi_regime_asset(
    ticker: str,
    base_price: float,
    beta: float,
    bars: int = 400
) -> List[Dict[str, Any]]:
    records = []
    price = base_price

    for t in range(bars):
        # 1. Determine Regime
        if t < 100:
            regime = "BULL_TREND"
            trend_drift = 0.0035 * beta
            volatility = 0.008 * beta
        elif t < 200:
            regime = "BEAR_TREND"
            trend_drift = -0.0040 * beta
            volatility = 0.012 * beta
        elif t < 300:
            regime = "SIDEWAYS_CHOP"
            trend_drift = 0.0020 * math.sin(t * 0.3) * beta
            volatility = 0.006 * beta
        else:
            regime = "FLASH_CRASH_RECOVERY"
            if t == 320:
                trend_drift = -0.150 * beta  # Sudden gap down
                volatility = 0.040 * beta
            elif 321 <= t <= 340:
                trend_drift = 0.008 * beta   # Violent rebound
                volatility = 0.025 * beta
            else:
                trend_drift = 0.001 * beta
                volatility = 0.010 * beta

        # Predictable pseudo-random noise seeded by bar index
        noise = math.sin(t * 12.9898 + beta * 78.233) * volatility
        step = price * (trend_drift + noise)

        open_p = price
        close_p = price + step
        high_p = max(open_p, close_p) + abs(price * volatility * 0.5)
        low_p = min(open_p, close_p) - abs(price * volatility * 0.5)
        volume = 500000.0 * (1.0 + abs(noise) * 20.0)

        records.append({
            "ticker": ticker,
            "bar_index": t,
            "timestamp": 1704067200 + t * 3600,  # Starting 2024-01-01 00:00:00 UTC
            "regime": regime,
            "open": round(open_p, 4),
            "high": round(high_p, 4),
            "low": round(low_p, 4),
            "close": round(close_p, 4),
            "volume": round(volume, 2),
            "partition": "IN_SAMPLE" if t < 240 else "OUT_OF_SAMPLE"
        })
        price = close_p

    return records

def build_dataset_and_manifest():
    dataset = {
        "BTCUSDT": generate_multi_regime_asset("BTCUSDT", base_price=42000.0, beta=1.0, bars=400),
        "ETHUSDT": generate_multi_regime_asset("ETHUSDT", base_price=2200.0, beta=1.3, bars=400),
        "SOLUSDT": generate_multi_regime_asset("SOLUSDT", base_price=100.0, beta=1.8, bars=400)
    }

    serialized = json.dumps(dataset, indent=2)
    output_path = "backend/simulation/data/historical_replay_universe.json"
    with open(output_path, "w") as f:
        f.write(serialized)

    manifest = {
        "dataset_name": "AF-TS002-HISTORICAL-REPLAY-UNIVERSE-V1",
        "description": "Deterministic 3-asset 400-bar multi-regime hourly OHLCV replay universe",
        "instruments": ["BTCUSDT", "ETHUSDT", "SOLUSDT"],
        "total_bars_per_instrument": 400,
        "in_sample_bars": "0-239 (60%)",
        "out_of_sample_bars": "240-399 (40%) [FROZEN]",
        "regimes": ["BULL_TREND", "BEAR_TREND", "SIDEWAYS_CHOP", "FLASH_CRASH_RECOVERY"],
        "sha256": hashlib.sha256(serialized.encode()).hexdigest()
    }

    manifest_path = "backend/simulation/data/dataset_manifest.json"
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)

    print("Historical Dataset Generated:")
    print("  File:", output_path)
    print("  SHA-256:", manifest["sha256"])

if __name__ == "__main__":
    build_dataset_and_manifest()
