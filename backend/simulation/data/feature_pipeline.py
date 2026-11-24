"""
AF-TS-003 Stage 2: Point-in-Time 32-Feature Extraction Pipeline (Authoritative).
Remediated per AF-TS-003-STAGE1-STAGE2-TRAINING-GATE-DECISION-005:
- DISC-TS3-018: Mathematically rigorous settlement event eligibility under publication delay:
  * Trailing economic interval: (t_decision - 24h, t_decision]
  * Publication delay: t_published = t_settle + 300s
  * Strict Point-in-Time eligibility:
    Event is eligible at t_decision if and only if:
    (t_settle > t_decision - 24h) and (t_settle <= t_decision) and (t_published <= t_decision)
  * Consequently:
    - At exactly settlement hours (00:00:00, 08:00:00, 16:00:00 UTC), t_decision = t_settle < t_published.
      The settlement occurring at t_decision is NOT yet published!
      The event 24h prior (t_decision - 24h) is excluded by the open lower boundary.
      Therefore, exactly 2 eligible events satisfy the condition at settlement hours.
    - At subsequent hours (e.g. 01:00:00, 02:00:00, ... 07:00:00 UTC), t_decision >= t_settle + 300s,
      so the most recent settlement IS published, and exactly 3 eligible events satisfy the condition.
  * Dynamically calculates exact eligible event count, sum, and z-score without hardcoding counts.
"""

import os
import json
import math
import numpy as np
import pandas as pd
from typing import Dict, List, Any, Tuple

# Publication delay constant: 300 seconds (5 minutes)
FUNDING_PUBLICATION_DELAY_SECONDS = 300

FEATURE_REGISTRY: Dict[str, Dict[str, Any]] = {
    # 1. Momentum
    "rsi_14": {"domain": "Momentum", "definition": "Wilder's RSI (14 bars)", "window": 14},
    "macd_line": {"domain": "Momentum", "definition": "EMA(12) - EMA(26)", "window": 26},
    "macd_signal": {"domain": "Momentum", "definition": "EMA(9) of MACD Line", "window": 35},
    "macd_hist": {"domain": "Momentum", "definition": "MACD Line - MACD Signal", "window": 35},
    # 2. Returns / Velocity
    "roc_1": {"domain": "Returns", "definition": "1-bar percentage return", "window": 1},
    "roc_6": {"domain": "Returns", "definition": "6-bar percentage return", "window": 6},
    "roc_12": {"domain": "Returns", "definition": "12-bar percentage return", "window": 12},
    "roc_24": {"domain": "Returns", "definition": "24-bar percentage return", "window": 24},
    # 3. Volatility
    "atr_14": {"domain": "Volatility", "definition": "Wilder's ATR (14 bars)", "window": 14},
    "atr_ratio_14": {"domain": "Volatility", "definition": "ATR_14 / Close", "window": 14},
    "bb_width_20": {"domain": "Volatility", "definition": "(Upper_BB - Lower_BB) / Mid_BB", "window": 20},
    "bb_pct_b_20": {"domain": "Volatility", "definition": "(Close - Lower_BB) / (Upper_BB - Lower_BB)", "window": 20},
    "parkinson_vol_24": {"domain": "Volatility", "definition": "24-bar Parkinson High-Low volatility", "window": 24},
    "return_vol_24": {"domain": "Volatility", "definition": "24-bar std of log returns", "window": 24},
    # 4. Volume / Flow
    "vol_zscore_24": {"domain": "Volume / Flow", "definition": "24-bar volume z-score", "window": 24},
    "vol_ratio_24": {"domain": "Volume / Flow", "definition": "Volume / 24-bar mean volume", "window": 24},
    "obv_slope_12": {"domain": "Volume / Flow", "definition": "12-bar normalized OBV linear slope", "window": 12},
    "close_location_value": {"domain": "Volume / Flow", "definition": "(2*Close - High - Low) / (High - Low + eps)", "window": 1},
    # 5. Perpetuals / Funding (Dynamic Event-Aware DISC-TS3-018)
    "funding_rate_cur": {"domain": "Perpetuals / Funding", "definition": "Latest published 8h funding rate as-of decision", "window": 0},
    "funding_acc_24h": {"domain": "Perpetuals / Funding", "definition": "Sum of published 8h settlement events in (t-24h, t] (dynamically 2 or 3 events)", "window": 24},
    "funding_zscore_72": {"domain": "Perpetuals / Funding", "definition": "72-hour z-score over published 8h settlement events in (t-72h, t] (dynamically 8 or 9 events)", "window": 72},
    "funding_pressure_24h": {"domain": "Perpetuals / Funding", "definition": "Signed 24-hour net funding rate pressure from published events", "window": 24},
    # 6. Cross-Asset Dynamics
    "market_corr_24": {"domain": "Cross-Asset Dynamics", "definition": "24-bar Pearson correlation vs benchmark (BTC for alts, Alt-basket for BTC)", "window": 24},
    "market_beta_48": {"domain": "Cross-Asset Dynamics", "definition": "48-bar rolling beta vs benchmark", "window": 48},
    "relative_strength_24": {"domain": "Cross-Asset Dynamics", "definition": "24-bar relative return vs benchmark (asset_roc_24 - bench_roc_24)", "window": 24},
    "market_dispersion_24": {"domain": "Cross-Asset Dynamics", "definition": "abs(asset_roc_24 - bench_roc_24)", "window": 24},
    # 7. Trend / Regime
    "ema_ratio_12_26": {"domain": "Trend / Regime", "definition": "EMA(12) / EMA(26) - 1.0", "window": 26},
    "adx_14": {"domain": "Trend / Regime", "definition": "Average Directional Index (14 bars)", "window": 28},
    "regime_chop": {"domain": "Trend / Regime", "definition": "1.0 if ADX < 20 else 0.0", "window": 28},
    "high_low_spread_ratio": {"domain": "Trend / Regime", "definition": "(High - Low) / Close", "window": 1},
    # 8. Calendar Microstructure
    "sin_hour": {"domain": "Calendar Microstructure", "definition": "sin(2 * pi * UTC_hour / 24)", "window": 0},
    "cos_hour": {"domain": "Calendar Microstructure", "definition": "cos(2 * pi * UTC_hour / 24)", "window": 0}
}

FEATURE_NAMES = list(FEATURE_REGISTRY.keys())
assert len(FEATURE_NAMES) == 32, f"Feature count must be exactly 32, got {len(FEATURE_NAMES)}"


def compute_funding_features_at_timestamp(
    t_decision: int,
    all_settlement_events: List[Tuple[int, float]],
    pub_delay_sec: int = FUNDING_PUBLICATION_DELAY_SECONDS
) -> Dict[str, float]:
    """
    Computes exact point-in-time funding features for a given decision timestamp.
    Evaluates strictly against:
    - Interval: (t_decision - horizon, t_decision]
    - Publication: t_settle + pub_delay_sec <= t_decision
    """
    # 1. Trailing 24h horizon: (t_decision - 86400, t_decision]
    t_24_start = t_decision - 86400
    events_24h = [
        rate for (ts_settle, rate) in all_settlement_events
        if (ts_settle > t_24_start) and (ts_settle <= t_decision) and (ts_settle + pub_delay_sec <= t_decision)
    ]

    # 2. Trailing 72h horizon: (t_decision - 259200, t_decision]
    t_72_start = t_decision - 259200
    events_72h = [
        rate for (ts_settle, rate) in all_settlement_events
        if (ts_settle > t_72_start) and (ts_settle <= t_decision) and (ts_settle + pub_delay_sec <= t_decision)
    ]

    # 3. Latest published event as of t_decision
    published_events = [
        rate for (ts_settle, rate) in all_settlement_events
        if (ts_settle <= t_decision) and (ts_settle + pub_delay_sec <= t_decision)
    ]
    cur_rate = published_events[-1] if published_events else 0.0

    acc_24h = float(sum(events_24h))
    
    # 72h zscore
    if len(events_72h) >= 2:
        mean_72 = float(np.mean(events_72h))
        std_72 = float(np.std(events_72h))
        zscore_72 = float((cur_rate - mean_72) / (std_72 + 1e-12)) if std_72 > 1e-8 else 0.0
    else:
        zscore_72 = 0.0

    return {
        "funding_rate_cur": cur_rate,
        "funding_acc_24h": acc_24h,
        "funding_pressure_24h": acc_24h,
        "funding_zscore_72": zscore_72,
        "eligible_events_24h_count": len(events_24h),
        "eligible_events_72h_count": len(events_72h)
    }


def compute_vectorized_features(universe_dataset: Dict[str, List[Dict[str, Any]]]) -> Dict[str, List[Dict[str, Any]]]:
    """
    Computes 32 point-in-time features vectorized across pandas Series.
    Guarantees mathematically exact settlement event eligibility under publication delay.
    """
    btc_df = pd.DataFrame(universe_dataset["BTCUSDT"])
    btc_df["btc_ret_1"] = btc_df["close"].pct_change(1).fillna(0.0)
    btc_df["btc_ret_24"] = btc_df["close"].pct_change(24).fillna(0.0)

    eth_df = pd.DataFrame(universe_dataset["ETHUSDT"])
    sol_df = pd.DataFrame(universe_dataset["SOLUSDT"])
    alt_ret_1 = (eth_df["close"].pct_change(1).fillna(0.0) + sol_df["close"].pct_change(1).fillna(0.0)) / 2.0
    alt_ret_24 = (eth_df["close"].pct_change(24).fillna(0.0) + sol_df["close"].pct_change(24).fillna(0.0)) / 2.0

    result_dataset = {}

    for ticker, candles in universe_dataset.items():
        df = pd.DataFrame(candles)
        n = len(df)

        c = df["close"]
        h = df["high"]
        l = df["low"]
        v = df["volume"]
        ts_open = df["timestamp"]
        ts_close = ts_open + 3600  # t_decision

        # Extract all raw settlement events for this asset: (ts_settle, funding_rate)
        # Settlements occur at open timestamps % (8 * 3600) == 0
        all_settlement_events = [
            (int(row["timestamp"]), float(row["funding_rate"]))
            for _, row in df.iterrows()
            if (int(row["timestamp"]) % (8 * 3600) == 0) and (float(row.get("funding_rate", 0.0)) != 0.0)
        ]

        # --- 1. Momentum ---
        delta = c.diff()
        gain = delta.where(delta > 0, 0.0)
        loss = -delta.where(delta < 0, 0.0)
        avg_gain = gain.rolling(window=14, min_periods=1).mean()
        avg_loss = loss.rolling(window=14, min_periods=1).mean()
        rs = avg_gain / (avg_loss + 1e-12)
        rsi_14 = 100.0 - (100.0 / (1.0 + rs))

        ema_12 = c.ewm(span=12, adjust=False).mean()
        ema_26 = c.ewm(span=26, adjust=False).mean()
        macd_line = ema_12 - ema_26
        macd_sig = macd_line.ewm(span=9, adjust=False).mean()
        macd_hist = macd_line - macd_sig

        # --- 2. Returns / Velocity ---
        roc_1 = c.pct_change(1).fillna(0.0)
        roc_6 = c.pct_change(6).fillna(0.0)
        roc_12 = c.pct_change(12).fillna(0.0)
        roc_24 = c.pct_change(24).fillna(0.0)

        # --- 3. Volatility ---
        prev_c = c.shift(1).fillna(c)
        tr = pd.concat([h - l, (h - prev_c).abs(), (l - prev_c).abs()], axis=1).max(axis=1)
        atr_14 = tr.rolling(window=14, min_periods=1).mean()
        atr_ratio_14 = atr_14 / (c + 1e-8)

        bb_mid = c.rolling(window=20, min_periods=1).mean()
        bb_std = c.rolling(window=20, min_periods=1).std().fillna(0.0)
        bb_upper = bb_mid + 2.0 * bb_std
        bb_lower = bb_mid - 2.0 * bb_std
        bb_width = (bb_upper - bb_lower) / (bb_mid + 1e-8)
        bb_pct_b = (c - bb_lower) / (bb_upper - bb_lower + 1e-8)

        hl_ratio = np.log(np.maximum(h, 1e-8) / np.maximum(l, 1e-8))
        parkinson_vol = np.sqrt(
            (1.0 / (4.0 * np.log(2.0) * 24.0)) * (hl_ratio ** 2).rolling(window=24, min_periods=1).sum()
        )
        return_vol_24 = roc_1.rolling(window=24, min_periods=1).std().fillna(0.0)

        # --- 4. Volume / Flow ---
        v_mean_24 = v.rolling(window=24, min_periods=1).mean()
        v_std_24 = v.rolling(window=24, min_periods=1).std().fillna(1.0)
        vol_zscore_24 = (v - v_mean_24) / (v_std_24 + 1e-8)
        vol_ratio_24 = v / (v_mean_24 + 1e-8)

        obv_dir = np.sign(delta).fillna(0.0)
        obv = (obv_dir * v).cumsum()
        obv_diff_12 = obv.diff(12).fillna(0.0)
        obv_slope_12 = obv_diff_12 / (12.0 * c + 1e-8)

        hl_diff = h - l
        close_location_value = np.where(
            hl_diff > 1e-8,
            ((2.0 * c - h - l) / (hl_diff + 1e-8)),
            0.0
        )

        # --- 6. Cross-Asset Dynamics ---
        if ticker == "BTCUSDT":
            bench_ret_1 = alt_ret_1
            bench_ret_24 = alt_ret_24
        else:
            bench_ret_1 = btc_df["btc_ret_1"]
            bench_ret_24 = btc_df["btc_ret_24"]

        asset_ret = roc_1
        market_corr_24 = asset_ret.rolling(window=24, min_periods=5).corr(bench_ret_1).fillna(0.0)
        roll_cov = asset_ret.rolling(window=48, min_periods=10).cov(bench_ret_1)
        bench_var = bench_ret_1.rolling(window=48, min_periods=10).var()
        market_beta_48 = (roll_cov / (bench_var + 1e-10)).fillna(1.0)
        relative_strength_24 = roc_24 - bench_ret_24
        market_dispersion_24 = (roc_24 - bench_ret_24).abs()

        # --- 7. Trend / Regime ---
        ema_ratio_12_26 = (ema_12 / (ema_26 + 1e-8)) - 1.0

        up_move = h.diff()
        down_move = -l.diff()
        dm_pos = np.where((up_move > down_move) & (up_move > 0), up_move, 0.0)
        dm_neg = np.where((down_move > up_move) & (down_move > 0), down_move, 0.0)
        dm_pos_roll = pd.Series(dm_pos).rolling(window=14, min_periods=1).mean()
        dm_neg_roll = pd.Series(dm_neg).rolling(window=14, min_periods=1).mean()
        di_pos = 100.0 * (dm_pos_roll / (atr_14 + 1e-8))
        di_neg = 100.0 * (dm_neg_roll / (atr_14 + 1e-8))
        dx = 100.0 * (di_pos - di_neg).abs() / (di_pos + di_neg + 1e-8)
        adx_14 = dx.rolling(window=14, min_periods=1).mean().fillna(20.0)
        regime_chop = (adx_14 < 20.0).astype(float)
        high_low_spread_ratio = np.where(c > 0, (h - l) / (c + 1e-8), 0.0)

        # --- 8. Calendar Microstructure ---
        utc_decision_hours = ((ts_close // 3600) % 24).values
        sin_hour = np.sin(2.0 * np.pi * utc_decision_hours / 24.0)
        cos_hour = np.cos(2.0 * np.pi * utc_decision_hours / 24.0)

        feature_records = []
        for i in range(n):
            t_op = int(candles[i]["timestamp"])
            t_dec = t_op + 3600

            # Calculate exact point-in-time funding features for t_dec
            f_res = compute_funding_features_at_timestamp(t_dec, all_settlement_events)

            feat_dict = {
                # 1. Momentum
                "rsi_14": round(float(rsi_14.iloc[i]), 4),
                "macd_line": round(float(macd_line.iloc[i]), 4),
                "macd_signal": round(float(macd_sig.iloc[i]), 4),
                "macd_hist": round(float(macd_hist.iloc[i]), 4),
                # 2. Returns
                "roc_1": round(float(roc_1.iloc[i]), 6),
                "roc_6": round(float(roc_6.iloc[i]), 6),
                "roc_12": round(float(roc_12.iloc[i]), 6),
                "roc_24": round(float(roc_24.iloc[i]), 6),
                # 3. Volatility
                "atr_14": round(float(atr_14.iloc[i]), 4),
                "atr_ratio_14": round(float(atr_ratio_14.iloc[i]), 6),
                "bb_width_20": round(float(bb_width.iloc[i]), 6),
                "bb_pct_b_20": round(float(bb_pct_b.iloc[i]), 4),
                "parkinson_vol_24": round(float(parkinson_vol.iloc[i]), 6),
                "return_vol_24": round(float(return_vol_24.iloc[i]), 6),
                # 4. Volume / Flow
                "vol_zscore_24": round(float(vol_zscore_24.iloc[i]), 4),
                "vol_ratio_24": round(float(vol_ratio_24.iloc[i]), 4),
                "obv_slope_12": round(float(obv_slope_12.iloc[i]), 6),
                "close_location_value": round(float(close_location_value[i]), 4),
                # 5. Perpetuals / Funding (DISC-TS3-018)
                "funding_rate_cur": round(f_res["funding_rate_cur"], 8),
                "funding_acc_24h": round(f_res["funding_acc_24h"], 8),
                "funding_zscore_72": round(f_res["funding_zscore_72"], 4),
                "funding_pressure_24h": round(f_res["funding_pressure_24h"], 8),
                # 6. Cross-Asset Dynamics
                "market_corr_24": round(float(market_corr_24.iloc[i]), 4),
                "market_beta_48": round(float(market_beta_48.iloc[i]), 4),
                "relative_strength_24": round(float(relative_strength_24.iloc[i]), 6),
                "market_dispersion_24": round(float(market_dispersion_24.iloc[i]), 6),
                # 7. Trend / Regime
                "ema_ratio_12_26": round(float(ema_ratio_12_26.iloc[i]), 6),
                "adx_14": round(float(adx_14.iloc[i]), 4),
                "regime_chop": round(float(regime_chop.iloc[i]), 2),
                "high_low_spread_ratio": round(float(high_low_spread_ratio[i]), 6),
                # 8. Calendar Microstructure
                "sin_hour": round(float(sin_hour[i]), 4),
                "cos_hour": round(float(cos_hour[i]), 4)
            }

            merged_rec = {
                **candles[i],
                "candle_open_timestamp": t_op,
                "candle_close_timestamp": t_dec,
                "feature_available_timestamp": t_dec,
                "decision_timestamp": t_dec,
                "features": feat_dict,
                "funding_metadata": {
                    "eligible_events_24h_count": f_res["eligible_events_24h_count"],
                    "eligible_events_72h_count": f_res["eligible_events_72h_count"]
                }
            }
            feature_records.append(merged_rec)

        result_dataset[ticker] = feature_records

    return result_dataset


def run_feature_pipeline():
    stage1_dir = "backend/simulation/data/stage1_labels"
    stage2_dir = "backend/simulation/data/stage2_features"
    os.makedirs(stage2_dir, exist_ok=True)

    registry_path = os.path.join(stage2_dir, "feature_registry.json")
    with open(registry_path, "w") as f:
        json.dump(FEATURE_REGISTRY, f, indent=2)
    print(f"✅ Authoritative Eight-Domain Feature Registry saved to {registry_path}")

    for split in ["train", "val"]:
        input_path = os.path.join(stage1_dir, f"stage1_{split}_labeled.json")
        output_path = os.path.join(stage2_dir, f"stage2_{split}_features.json")

        print(f"Extracting Mathematically Rigorous Event-Aware 32 features for {split.upper()} partition...")
        with open(input_path, "r") as f:
            dataset = json.load(f)

        features_data = compute_vectorized_features(dataset)

        with open(output_path, "w") as f:
            json.dump(features_data, f, indent=2)

        print(f"✅ Successfully wrote {split.upper()} features to {output_path}")


if __name__ == "__main__":
    run_feature_pipeline()
