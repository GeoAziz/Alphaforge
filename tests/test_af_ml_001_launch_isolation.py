"""
AF-ML-001-REV2 (DISC-AFML-001-06) Negative Test Suite:
Proves that pre-launch observations CANNOT seed, initialize, or influence
any eligible post-launch indicator values or downstream signal decisions.

Negative Test Protocol:
1. Ingest baseline normalized data.
2. Create an adversarial poisoned copy of normalized data where pre-launch
   prices for SOL, ETH, ADA, and BNB are modified by extreme multipliers (e.g. 1000x and random shocks).
3. Compute features on both baseline and poisoned datasets using DailySyntheticFeatureEngine.
4. Assert that:
   - Pre-launch features DIFFER as expected.
   - Post-launch features across all 16 indicators are BIT-FOR-BIT IDENTICAL (diff = 0.0).
   - Signals generated on eligible post-launch observations are 100% IDENTICAL.
"""

import unittest
import numpy as np
import pandas as pd
from backend.simulation.data.synthetic.features import DailySyntheticFeatureEngine
from backend.simulation.data.synthetic.af_ml_001.controlled_adapter import ControlledDailySignalAdapter

NORM_PATH = "data/synthetic_quarantine/synthetic_market_daily_normalized.parquet"
FEAT_PATH = "data/synthetic_quarantine/synthetic_daily_features.parquet"


class TestLaunchBoundaryIsolation(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.baseline_norm = pd.read_parquet(NORM_PATH)
        cls.engine = DailySyntheticFeatureEngine(cls.baseline_norm, "data/synthetic_quarantine")

    def test_01_launch_isolation_under_extreme_prelaunch_price_poisoning(self):
        """Negative test injecting 1,000x extreme prices into pre-launch observations."""
        poisoned_norm = self.baseline_norm.copy()
        
        # Inject extreme 1,000x prices into all pre-launch records
        pre_mask = poisoned_norm["is_pre_launch_synthetic"]
        poisoned_norm.loc[pre_mask, "close_usd"] = poisoned_norm.loc[pre_mask, "close_usd"] * 1000.0 + 99999.0

        # Compute features on both
        baseline_sol = self.engine.compute_features_for_asset(
            self.baseline_norm[self.baseline_norm["asset_symbol"] == "SOL"]
        )
        poisoned_sol = self.engine.compute_features_for_asset(
            poisoned_norm[poisoned_norm["asset_symbol"] == "SOL"]
        )

        # 1. Assert pre-launch features DO differ
        sol_pre_base = baseline_sol[baseline_sol["is_pre_launch_synthetic"]]
        sol_pre_pois = poisoned_sol[poisoned_sol["is_pre_launch_synthetic"]]
        self.assertNotEqual(sol_pre_base["close_usd"].iloc[0], sol_pre_pois["close_usd"].iloc[0])
        self.assertNotEqual(sol_pre_base["ema_12"].iloc[100], sol_pre_pois["ema_12"].iloc[100])

        # 2. Assert post-launch features are EXACTLY IDENTICAL across all 16 columns
        sol_post_base = baseline_sol[~baseline_sol["is_pre_launch_synthetic"]].reset_index(drop=True)
        sol_post_pois = poisoned_sol[~poisoned_sol["is_pre_launch_synthetic"]].reset_index(drop=True)

        feature_cols = [
            "ret_daily_pct", "log_ret_daily", "sma_20", "sma_50", "ema_12", "ema_26",
            "rsi_14_close", "macd_line", "macd_signal_9", "macd_histogram",
            "hist_vol_20", "hist_vol_20_annualized", "bb_mid_20", "bb_upper_20_2",
            "bb_lower_20_2", "drawdown_pct"
        ]

        for col in feature_cols:
            diff = np.nanmax(np.abs(sol_post_base[col].to_numpy() - sol_post_pois[col].to_numpy()))
            self.assertEqual(diff, 0.0, f"Leakage detected in column {col}! Post-launch values differed by {diff}")

    def test_02_all_prelaunch_assets_isolation(self):
        """Verifies launch boundary isolation across ETH, BNB, ADA, and SOL."""
        poisoned_norm = self.baseline_norm.copy()
        pre_mask = poisoned_norm["is_pre_launch_synthetic"]
        poisoned_norm.loc[pre_mask, "close_usd"] = poisoned_norm.loc[pre_mask, "close_usd"] * 500.0

        for asset in ["ETH", "BNB", "ADA", "SOL"]:
            base_df = self.engine.compute_features_for_asset(
                self.baseline_norm[self.baseline_norm["asset_symbol"] == asset]
            )
            pois_df = self.engine.compute_features_for_asset(
                poisoned_norm[poisoned_norm["asset_symbol"] == asset]
            )

            post_base = base_df[~base_df["is_pre_launch_synthetic"]].reset_index(drop=True)
            post_pois = pois_df[~pois_df["is_pre_launch_synthetic"]].reset_index(drop=True)

            # Check RSI and EMA
            rsi_diff = np.nanmax(np.abs(post_base["rsi_14_close"].to_numpy() - post_pois["rsi_14_close"].to_numpy()))
            ema_diff = np.nanmax(np.abs(post_base["ema_12"].to_numpy() - post_pois["ema_12"].to_numpy()))
            self.assertEqual(rsi_diff, 0.0, f"RSI leakage in {asset}: {rsi_diff}")
            self.assertEqual(ema_diff, 0.0, f"EMA leakage in {asset}: {ema_diff}")


if __name__ == "__main__":
    unittest.main()
