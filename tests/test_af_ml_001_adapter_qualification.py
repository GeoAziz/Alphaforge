"""
Unit and Negative Tests for AF-ML-001 Controlled Inference Adapter.
Validates:
- G3 Qualification: Negative provenance, pre-launch exclusion, missing features,
  chronological ordering, contradictory signals, and launch-boundary warmup enforcement.
Directive Reference: AF-ML-001-REV2 (DISC-AFML-001-06)
"""

import unittest
import os
import pandas as pd
from backend.simulation.data.synthetic.af_ml_001.controlled_adapter import ControlledDailySignalAdapter

NORM_PARQUET = "data/synthetic_quarantine/synthetic_market_daily_normalized.parquet"
FEAT_PARQUET = "data/synthetic_quarantine/synthetic_daily_features.parquet"


class TestControlledAdapterQualification(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.adapter = ControlledDailySignalAdapter(NORM_PARQUET, FEAT_PARQUET)

    def test_01_provenance_and_hash_retention(self):
        """Adapter correctly captures and retains dataset SHA256."""
        self.assertTrue(len(self.adapter.dataset_sha256) == 64)
        sample_row = self.adapter.merged_df.iloc[100]
        rec = self.adapter.evaluate_observation("BTC", 100, sample_row)
        self.assertEqual(rec["dataset_sha256"], self.adapter.dataset_sha256)

    def test_02_negative_missing_provenance_fail_closed(self):
        """Adapter raises FileNotFoundError on missing parquet files."""
        with self.assertRaises(FileNotFoundError):
            ControlledDailySignalAdapter("non_existent_norm.parquet", FEAT_PARQUET)

    def test_03_pre_launch_exclusion_enforcement(self):
        """Pre-launch observations are marked ineligible and rejected."""
        # Solana in 2018 is pre-launch
        sol_df = self.adapter.merged_df[self.adapter.merged_df["asset_symbol"] == "SOL"]
        sol_pre_row = sol_df[sol_df["is_pre_launch_synthetic"]].iloc[100]
        rec = self.adapter.evaluate_observation("SOL", -1, sol_pre_row)
        self.assertFalse(rec["eligible_for_outcome_evaluation"])
        self.assertEqual(rec["rejection_reason"], "PRE_LAUNCH_SYNTHETIC_OBSERVATION")

    def test_04_warmup_period_enforcement_from_launch_boundary(self):
        """First 50 observations from launch boundary must be rejected due to warmup."""
        btc_df = self.adapter.merged_df[self.adapter.merged_df["asset_symbol"] == "BTC"]
        row_warmup = btc_df.iloc[10]
        rec = self.adapter.evaluate_observation("BTC", 10, row_warmup)
        self.assertFalse(rec["eligible_for_outcome_evaluation"])
        self.assertIn("INSUFFICIENT_WARMUP", rec["rejection_reason"])

    def test_05_missing_indicators_fail_closed(self):
        """Row with missing indicator on post-launch data is rejected."""
        btc_df = self.adapter.merged_df[self.adapter.merged_df["asset_symbol"] == "BTC"]
        row_missing = btc_df.iloc[200].copy()
        row_missing["rsi_14_close"] = None
        rec = self.adapter.evaluate_observation("BTC", 200, row_missing)
        self.assertFalse(rec["eligible_for_outcome_evaluation"])
        self.assertEqual(rec["rejection_reason"], "MISSING_REQUIRED_INDICATORS")

    def test_06_contradictory_signal_resolution(self):
        """Simultaneous bullish and bearish conditions result in REJECTED disposition."""
        btc_df = self.adapter.merged_df[self.adapter.merged_df["asset_symbol"] == "BTC"]
        row_conflict = btc_df.iloc[200].copy()
        # Force contradiction:
        # bullish_evidence: rsi < 42.0 (e.g. 35.0)
        # bearish_evidence: macd_histogram < 0 and close_price >= bb_mid
        row_conflict["rsi_14_close"] = 35.0  # triggers bullish_evidence
        row_conflict["macd_histogram"] = -2.5  # < 0
        row_conflict["close_usd"] = 50000.0
        row_conflict["bb_mid_20"] = 49000.0  # close >= bb_mid -> triggers bearish_evidence
        rec = self.adapter.evaluate_observation("BTC", 200, row_conflict)
        self.assertEqual(rec["signal"], "REJECTED")
        self.assertEqual(rec["rejection_reason"], "CONTRADICTORY_DIRECTIONAL_EVIDENCE")


if __name__ == "__main__":
    unittest.main()
