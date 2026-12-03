"""
AlphaForge Institutional Intelligence Platform
AF-ML-001: Historical Signal Outcome Evaluation Engine
Evaluates forward returns for 1, 3, 7, and 14 trading observation horizons.
Computes directional returns, hit rates, baselines, and statistical distributions.
"""

import os
import json
import numpy as np
import pandas as pd


def evaluate_signal_outcomes(signals_parquet_path: str, output_dir: str):
    os.makedirs(output_dir, exist_ok=True)
    df = pd.read_parquet(signals_parquet_path)
    df["observation_date"] = pd.to_datetime(df["observation_date"])
    df.sort_values(by=["asset_symbol", "observation_date"], inplace=True)
    df.reset_index(drop=True, inplace=True)

    horizons = [1, 3, 7, 14]

    # Calculate forward returns per asset strictly using observations after t
    outcome_rows = []
    for asset in sorted(df["asset_symbol"].unique()):
        asset_df = df[df["asset_symbol"] == asset].copy()
        asset_df.sort_values(by="observation_date", inplace=True)
        asset_df.reset_index(drop=True, inplace=True)
        n = len(asset_df)
        closes = asset_df["close_usd"].values

        for h in horizons:
            fwd_ret = np.full(n, np.nan)
            for t in range(n - h):
                fwd_ret[t] = (closes[t + h] / closes[t]) - 1.0
            asset_df[f"fwd_ret_{h}d"] = fwd_ret

        outcome_rows.append(asset_df)

    full_outcome_df = pd.concat(outcome_rows, ignore_index=True)

    # Compute Directional Returns
    # BUY: fwd_ret
    # SELL: -fwd_ret
    # HOLD: 0.0 (or evaluate separately)
    for h in horizons:
        dir_ret = np.full(len(full_outcome_df), np.nan)
        buy_mask = full_outcome_df["signal"] == "BUY"
        sell_mask = full_outcome_df["signal"] == "SELL"
        hold_mask = full_outcome_df["signal"] == "HOLD"

        fwd = full_outcome_df[f"fwd_ret_{h}d"].values
        dir_ret[buy_mask] = fwd[buy_mask]
        dir_ret[sell_mask] = -fwd[sell_mask]
        dir_ret[hold_mask] = 0.0  # no directional exposure

        full_outcome_df[f"dir_ret_{h}d"] = dir_ret

    # Save augmented parquet
    full_outcome_path = os.path.join(output_dir, "signal_outcome_evaluations.parquet")
    full_outcome_df.to_parquet(full_outcome_path, index=False)

    # Filter to eligible observations for reporting
    eligible_df = full_outcome_df[full_outcome_df["eligible_for_outcome_evaluation"]].copy()

    # Aggregate Metrics Calculation
    summary_metrics = {
        "evaluation_horizons_days": horizons,
        "total_observations": len(full_outcome_df),
        "eligible_observations": len(eligible_df),
        "ineligible_observations": len(full_outcome_df) - len(eligible_df),
        "signal_counts": eligible_df["signal"].value_counts().to_dict(),
        "per_asset_metrics": {},
        "overall_by_horizon": {}
    }

    for h in horizons:
        fwd_col = f"fwd_ret_{h}d"
        dir_col = f"dir_ret_{h}d"
        valid_h = eligible_df.dropna(subset=[fwd_col])

        # Active directional signals (BUY or SELL)
        active_h = valid_h[valid_h["signal"].isin(["BUY", "SELL"])]
        pos_dir = (active_h[dir_col] > 0).sum()
        neg_dir = (active_h[dir_col] < 0).sum()
        active_cnt = len(active_h)

        summary_metrics["overall_by_horizon"][f"{h}_day"] = {
            "valid_observations": len(valid_h),
            "active_directional_signals": active_cnt,
            "buy_signals": int((valid_h["signal"] == "BUY").sum()),
            "sell_signals": int((valid_h["signal"] == "SELL").sum()),
            "hold_signals": int((valid_h["signal"] == "HOLD").sum()),
            "mean_forward_return_all": float(valid_h[fwd_col].mean()),
            "median_forward_return_all": float(valid_h[fwd_col].median()),
            "buy_hold_baseline_return": float(valid_h[fwd_col].mean()),
            "mean_directional_return": float(active_h[dir_col].mean()) if active_cnt > 0 else 0.0,
            "median_directional_return": float(active_h[dir_col].median()) if active_cnt > 0 else 0.0,
            "positive_directional_outcome_rate": float(pos_dir / active_cnt) if active_cnt > 0 else 0.0,
            "negative_directional_outcome_rate": float(neg_dir / active_cnt) if active_cnt > 0 else 0.0,
            "mean_buy_forward_return": float(valid_h[valid_h["signal"] == "BUY"][fwd_col].mean()) if (valid_h["signal"] == "BUY").sum() > 0 else None,
            "mean_sell_directional_return": float(valid_h[valid_h["signal"] == "SELL"][dir_col].mean()) if (valid_h["signal"] == "SELL").sum() > 0 else None
        }

    # Per-Asset Analysis
    for asset in sorted(eligible_df["asset_symbol"].unique()):
        asset_sub = eligible_df[eligible_df["asset_symbol"] == asset]
        summary_metrics["per_asset_metrics"][asset] = {
            "eligible_observations": len(asset_sub),
            "signal_counts": asset_sub["signal"].value_counts().to_dict(),
            "horizons": {}
        }
        for h in horizons:
            fwd_col = f"fwd_ret_{h}d"
            dir_col = f"dir_ret_{h}d"
            valid_h = asset_sub.dropna(subset=[fwd_col])
            active_h = valid_h[valid_h["signal"].isin(["BUY", "SELL"])]
            active_cnt = len(active_h)

            summary_metrics["per_asset_metrics"][asset]["horizons"][f"{h}_day"] = {
                "valid_count": len(valid_h),
                "active_directional_count": active_cnt,
                "mean_underlying_return (buy_hold)": float(valid_h[fwd_col].mean()),
                "mean_directional_return": float(active_h[dir_col].mean()) if active_cnt > 0 else 0.0,
                "median_directional_return": float(active_h[dir_col].median()) if active_cnt > 0 else 0.0,
                "positive_directional_rate": float((active_h[dir_col] > 0).sum() / active_cnt) if active_cnt > 0 else 0.0
            }

    with open(os.path.join(output_dir, "outcome_evaluation_summary.json"), "w") as f:
        json.dump(summary_metrics, f, indent=2)

    return summary_metrics, full_outcome_df


if __name__ == "__main__":
    sig_path = "labs/af-ml-001/evidence/controlled_inference_signals.parquet"
    out_dir = "labs/af-ml-001/evidence"
    summary, _ = evaluate_signal_outcomes(sig_path, out_dir)
    print("Outcome evaluation complete.")
    print("Overall by horizon:")
    print(json.dumps(summary["overall_by_horizon"], indent=2))
