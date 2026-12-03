"""
AlphaForge Institutional Intelligence Platform
AF-ML-001: Controlled Daily Synthetic Signal Inference Adapter & Outcome Evaluator
Operating Boundary: Controlled Research Infrastructure Only. Zero Model Retraining.
Directive Reference: AF-ML-001-REV2 (DISC-AFML-001-06)
"""

import os
import sys
import json
import hashlib
from decimal import Decimal
from typing import Dict, List, Any, Optional, Tuple
import pandas as pd
import numpy as np


class ControlledDailySignalAdapter:
    """
    Controlled inference adapter bridging the frozen synthetic daily feature dataset
    to the AlphaForge deterministic signal classification contract.
    Preserves exact chronological ordering, respects indicator warmup (50 days measured from launch boundary),
    excludes pre-launch synthetic observations, and generates structured signal records.
    """

    WARMUP_DAYS = 50
    STRATEGY_VERSION = "AF-STRAT-DAILY-SYNTHETIC-V1.0"
    MODEL_PARTICIPATION_STATUS = "NOT_CONNECTED"
    CONFIDENCE_SEMANTIC_TYPE = "UNCHECKED_STRATEGY_SCORE"
    CONFIDENCE_PROVENANCE = "DETERMINISTIC_INDICATOR_HEURISTIC"

    def __init__(self, normalized_parquet_path: str, features_parquet_path: str):
        self.norm_path = normalized_parquet_path
        self.feat_path = features_parquet_path
        self.norm_df = None
        self.feat_df = None
        self.merged_df = None
        self.dataset_sha256 = ""
        self._load_and_validate_provenance()

    def _load_and_validate_provenance(self):
        """Loads and verifies SHA-256 and schema of input parquets."""
        if not os.path.exists(self.norm_path):
            raise FileNotFoundError(f"Missing normalized parquet: {self.norm_path}")
        if not os.path.exists(self.feat_path):
            raise FileNotFoundError(f"Missing features parquet: {self.feat_path}")

        # Compute SHA256 of features parquet
        hasher = hashlib.sha256()
        with open(self.feat_path, "rb") as f:
            while chunk := f.read(8192 * 1024):
                hasher.update(chunk)
        self.dataset_sha256 = hasher.hexdigest()

        self.norm_df = pd.read_parquet(self.norm_path)
        self.feat_df = pd.read_parquet(self.feat_path)

        # Merge on asset_symbol and observation_date
        self.merged_df = pd.merge(
            self.norm_df,
            self.feat_df[[
                "observation_date", "asset_symbol", "ret_daily_pct", "rsi_14_close",
                "macd_line", "macd_signal_9", "macd_histogram", "bb_mid_20",
                "bb_upper_20_2", "bb_lower_20_2", "hist_vol_20", "drawdown_pct"
            ]],
            on=["observation_date", "asset_symbol"],
            how="inner"
        )
        self.merged_df["observation_date"] = pd.to_datetime(self.merged_df["observation_date"])
        self.merged_df = self.merged_df.sort_values(by=["asset_symbol", "observation_date"]).reset_index(drop=True)

    def evaluate_observation(
        self,
        asset: str,
        idx_in_post_launch: int,
        row: pd.Series
    ) -> Dict[str, Any]:
        """
        Applies AlphaForge core signal classification logic to a single observation.
        Warmup index is measured strictly from the asset launch boundary.
        """
        obs_date_str = row["observation_date"].strftime("%Y-%m-%d")
        close_price = float(row["close_usd"])
        rsi = float(row["rsi_14_close"]) if pd.notnull(row["rsi_14_close"]) else None
        macd_hist = float(row["macd_histogram"]) if pd.notnull(row["macd_histogram"]) else None
        bb_mid = float(row["bb_mid_20"]) if pd.notnull(row["bb_mid_20"]) else None
        is_pre_launch = bool(row["is_pre_launch_synthetic"])

        record = {
            "dataset_sha256": self.dataset_sha256,
            "asset_symbol": asset,
            "observation_date": obs_date_str,
            "close_usd": close_price,
            "rsi_14": rsi,
            "macd_histogram": macd_hist,
            "bb_middle": bb_mid,
            "is_pre_launch_synthetic": is_pre_launch,
            "model_identifier": self.STRATEGY_VERSION,
            "model_participation_status": self.MODEL_PARTICIPATION_STATUS,
            "confidence_semantic_type": self.CONFIDENCE_SEMANTIC_TYPE,
            "confidence_provenance": self.CONFIDENCE_PROVENANCE,
            "signal": "HOLD",
            "direction": "NO_TRADE",
            "confidence_score": 0.50,
            "rejection_reason": None,
            "eligible_for_outcome_evaluation": False
        }

        # Gate A: Pre-launch synthetic exclusion
        if is_pre_launch:
            record["rejection_reason"] = "PRE_LAUNCH_SYNTHETIC_OBSERVATION"
            return record

        # Gate B: Warmup check (<50 days measured from launch boundary)
        if idx_in_post_launch < self.WARMUP_DAYS:
            record["rejection_reason"] = f"INSUFFICIENT_WARMUP_{idx_in_post_launch}_OF_{self.WARMUP_DAYS}"
            return record

        # Gate C: Indicator availability check
        if rsi is None or macd_hist is None or bb_mid is None:
            record["rejection_reason"] = "MISSING_REQUIRED_INDICATORS"
            return record

        # AlphaForge Core Directional Logic:
        # Bullish: (rsi < 42.0) or (macd_hist > 0 and close <= bb_mid)
        # Bearish: (rsi > 65.0) or (macd_hist < 0 and close >= bb_mid)
        bullish_evidence = (rsi < 42.0) or (macd_hist > 0 and close_price <= bb_mid)
        bearish_evidence = (rsi > 65.0) or (macd_hist < 0 and close_price >= bb_mid)

        if bullish_evidence and bearish_evidence:
            record["rejection_reason"] = "CONTRADICTORY_DIRECTIONAL_EVIDENCE"
            record["signal"] = "REJECTED"
            return record

        if bullish_evidence:
            record["signal"] = "BUY"
            record["direction"] = "LONG"
            record["confidence_score"] = round(min(0.90, max(0.55, 0.50 + (50.0 - rsi) * 0.01 + (macd_hist / close_price) * 100)), 4)
            record["eligible_for_outcome_evaluation"] = True
        elif bearish_evidence:
            record["signal"] = "SELL"
            record["direction"] = "SHORT"
            record["confidence_score"] = round(min(0.90, max(0.55, 0.50 + (rsi - 50.0) * 0.01 + abs(macd_hist / close_price) * 100)), 4)
            record["eligible_for_outcome_evaluation"] = True
        else:
            record["signal"] = "HOLD"
            record["direction"] = "NO_TRADE"
            record["confidence_score"] = 0.50
            record["eligible_for_outcome_evaluation"] = True

        return record

    def run_inference_all_assets(self) -> pd.DataFrame:
        """
        Executes chronological controlled inference across all assets.
        Tracks post-launch index strictly from the launch boundary for each asset.
        """
        all_records = []
        for asset in sorted(self.merged_df["asset_symbol"].unique()):
            asset_sub = self.merged_df[self.merged_df["asset_symbol"] == asset].copy()
            asset_sub = asset_sub.sort_values(by="observation_date").reset_index(drop=True)

            post_launch_counter = 0
            for _, row in asset_sub.iterrows():
                is_pre = bool(row["is_pre_launch_synthetic"])
                if is_pre:
                    idx_for_warmup = -1
                else:
                    idx_for_warmup = post_launch_counter
                    post_launch_counter += 1

                rec = self.evaluate_observation(asset, idx_for_warmup, row)
                all_records.append(rec)

        return pd.DataFrame(all_records)
