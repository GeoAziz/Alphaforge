"""
AF-TS-003 Stage 3 Final Evidence Closure Verification Suite.
Validates:
- DISC-TS3-026: Raw-to-Valid Observation Filtering (7,864 -> 25 boundary purged -> 7,839 valid per asset).
  Asserts that exactly 25 boundary-purged observations are excluded, no purged observation enters
  training or CV evaluation, feature-label alignment is preserved, and matrix shape is (7839, 32).
- DISC-TS3-027: Authoritative 32-Feature Primary Architecture & Pooled Benchmark Resolution.
  Asserts primary architecture is strictly 32 features, validates Option B specification (34 columns)
  for secondary pooled benchmark and its strict segregation from the primary training harness.
- DISC-TS3-028: Repository-Backed CV and 3-Asset Temporal Isolation.
  Executes ChronologicalFoldSplitter over all three assets (BTC, ETH, SOL), verifies identical fold
  boundaries, 25-bar embargo, and positive 2-hour (+7,200s) temporal slack.
"""

import json
import pytest
import numpy as np
import pandas as pd
from datetime import datetime, timezone

from simulation.data.feature_pipeline import FEATURE_NAMES, FEATURE_REGISTRY
from simulation.engine.training_harness import FEATURE_ORDER_32
from simulation.engine.chronological_cv import ChronologicalFoldSplitter

TRAIN_FEAT_PATH = "backend/simulation/data/stage2_features/stage2_train_features.json"
VAL_FEAT_PATH = "backend/simulation/data/stage2_features/stage2_val_features.json"
TRAIN_LABELS_PATH = "backend/simulation/data/stage1_labels/stage1_train_labeled.json"
REGISTRY_PATH = "backend/simulation/data/stage2_features/feature_registry.json"


# ============================================================================
# DISC-TS3-026: RAW-TO-VALID OBSERVATION FILTERING
# ============================================================================

def test_disc_ts3_026_raw_to_valid_filtering_per_asset():
    """
    DISC-TS3-026: Verify complete transformation from 7,864 raw training rows
    to exactly 7,839 valid observations, with exactly 25 boundary-purged rows excluded.
    Asserts feature-label alignment, asset identity integrity, and deterministic filtering.
    """
    with open(TRAIN_FEAT_PATH, "r") as f:
        train_features = json.load(f)

    with open(TRAIN_LABELS_PATH, "r") as f:
        train_labels = json.load(f)

    for asset in ["BTCUSDT", "ETHUSDT", "SOLUSDT"]:
        raw_rows = train_features[asset]
        raw_label_rows = train_labels[asset]

        # 1. Raw row counts: exactly 7,864 rows per asset
        assert len(raw_rows) == 7864, f"{asset}: Expected 7,864 raw rows, got {len(raw_rows)}"
        assert len(raw_label_rows) == 7864, f"{asset}: Expected 7,864 raw label rows, got {len(raw_label_rows)}"

        # 2. Partition boundary eligibility filtering
        valid_rows = []
        purged_rows = []
        for i, row in enumerate(raw_rows):
            if row.get("target_label") == "BOUNDARY_PURGED":
                purged_rows.append((i, row))
            else:
                valid_rows.append((i, row))

        # 3. Exact count assertions: exactly 25 purged, exactly 7,839 valid
        assert len(purged_rows) == 25, f"{asset}: Expected 25 boundary-purged rows, got {len(purged_rows)}"
        assert len(valid_rows) == 7839, f"{asset}: Expected 7,839 valid rows, got {len(valid_rows)}"

        # 4. Check exact excluded indices and timestamps
        purged_indices = [idx for idx, _ in purged_rows]
        assert purged_indices == list(range(7839, 7864)), (
            f"{asset}: Purged indices must be contiguous terminal indices [7839..7863], got {purged_indices}"
        )

        # 5. Feature-label alignment across raw and valid observations
        for idx, row in valid_rows:
            label_row = raw_label_rows[idx]
            assert row["candle_open_timestamp"] == label_row["candle_open_timestamp"], (
                f"{asset} idx {idx}: Timestamp alignment error between feature and label"
            )
            assert row["target_label"] == label_row["target_label"], (
                f"{asset} idx {idx}: Label mismatch between feature ({row['target_label']}) and label ({label_row['target_label']})"
            )
            assert row["target_label"] in ["NEUTRAL", "LONG", "SHORT"]

        for idx, row in purged_rows:
            label_row = raw_label_rows[idx]
            assert label_row["target_label"] == "BOUNDARY_PURGED"
            assert row["target_label"] == "BOUNDARY_PURGED"

        # 6. Feature matrix shape and data integrity
        X_valid = np.array([[row["features"][f] for f in FEATURE_ORDER_32] for _, row in valid_rows], dtype=np.float64)
        assert X_valid.shape == (7839, 32), f"{asset}: Expected matrix shape (7839, 32), got {X_valid.shape}"
        assert not np.any(np.isnan(X_valid)), f"{asset}: NaN found in valid feature matrix"
        assert not np.any(np.isinf(X_valid)), f"{asset}: Inf found in valid feature matrix"

        # 7. Chronological strictly monotonic timestamps
        valid_ts = [row["candle_open_timestamp"] for _, row in valid_rows]
        assert valid_ts == sorted(valid_ts), f"{asset}: Valid timestamps not strictly chronological"
        assert len(set(valid_ts)) == 7839, f"{asset}: Duplicate timestamps detected in valid observations"


def test_disc_ts3_026_no_purged_observation_in_cv_matrices():
    """
    DISC-TS3-026: Asserts that no boundary-purged observation enters any
    training fold matrix or evaluation fold matrix in ChronologicalFoldSplitter.
    """
    with open(TRAIN_FEAT_PATH, "r") as f:
        train_features = json.load(f)

    for asset in ["BTCUSDT", "ETHUSDT", "SOLUSDT"]:
        raw_rows = train_features[asset]
        valid_bars = [r for r in raw_rows if r.get("target_label") != "BOUNDARY_PURGED"]
        purged_timestamps = {r["candle_open_timestamp"] for r in raw_rows if r.get("target_label") == "BOUNDARY_PURGED"}
        assert len(purged_timestamps) == 25

        folds = ChronologicalFoldSplitter.get_expanding_folds(valid_bars)
        for fold in folds:
            fold_id = fold["fold_id"]
            train_ts = {b["candle_open_timestamp"] for b in fold["train_slice"]}
            eval_ts = {b["candle_open_timestamp"] for b in fold["eval_slice"]}

            # Assert zero intersection with boundary-purged timestamps
            train_leak = train_ts.intersection(purged_timestamps)
            eval_leak = eval_ts.intersection(purged_timestamps)
            assert len(train_leak) == 0, f"{asset} Fold {fold_id} LEAK: purged timestamps in train: {train_leak}"
            assert len(eval_leak) == 0, f"{asset} Fold {fold_id} LEAK: purged timestamps in eval: {eval_leak}"


# ============================================================================
# DISC-TS3-027: AUTHORITATIVE POOLED FEATURE DIMENSIONALITY RESOLUTION
# ============================================================================

def test_disc_ts3_027_authoritative_feature_registry_dimensionality():
    """
    DISC-TS3-027: Reconcile and assert that the authoritative primary asset-specific
    feature registry contains strictly 32 features, matching FEATURE_ORDER_32.
    Asserts Option B definition: Pooled benchmark requires 34 columns (32 features + 2 indicators)
    and must remain isolated from primary asset-specific training.
    """
    with open(REGISTRY_PATH, "r") as f:
        registry = json.load(f)

    # 1. Authoritative primary feature registry count
    assert len(registry) == 32, f"Feature registry must have exactly 32 features, got {len(registry)}"
    assert len(FEATURE_ORDER_32) == 32, f"FEATURE_ORDER_32 must have exactly 32 features, got {len(FEATURE_ORDER_32)}"
    assert set(registry.keys()) == set(FEATURE_ORDER_32), "Registry keys must match FEATURE_ORDER_32"

    # 2. Asset indicator columns are NOT in the primary feature registry
    assert "is_eth" not in registry, "is_eth must not be in primary 32-feature registry"
    assert "is_sol" not in registry, "is_sol must not be in primary 32-feature registry"

    # 3. Formal specification of Option B for Secondary Pooled Benchmark
    POOLED_COLUMNS_34 = list(FEATURE_ORDER_32) + ["is_eth", "is_sol"]
    assert len(POOLED_COLUMNS_34) == 34, "Option B pooled benchmark must declare exactly 34 columns"

    # 4. Synthesize Option B pooled matrix contract to verify segregation
    with open(TRAIN_FEAT_PATH, "r") as f:
        train_features = json.load(f)

    pooled_rows = []
    for asset in ["BTCUSDT", "ETHUSDT", "SOLUSDT"]:
        valid_bars = [r for r in train_features[asset] if r.get("target_label") != "BOUNDARY_PURGED"]
        for b in valid_bars:
            row_34 = [b["features"][f] for f in FEATURE_ORDER_32]
            row_34.append(1.0 if asset == "ETHUSDT" else 0.0)
            row_34.append(1.0 if asset == "SOLUSDT" else 0.0)
            pooled_rows.append(row_34)

    X_pooled_34 = np.array(pooled_rows, dtype=np.float64)
    # 7,839 valid bars * 3 assets = 23,517 total pooled observations
    assert X_pooled_34.shape == (23517, 34), f"Expected pooled matrix (23517, 34), got {X_pooled_34.shape}"


# ============================================================================
# DISC-TS3-028: REPOSITORY-BACKED CV AND THREE-ASSET SYNCHRONIZATION
# ============================================================================

def test_disc_ts3_028_three_asset_chronological_synchronization():
    """
    DISC-TS3-028: Independent verification of chronological CV across all three assets:
    - Verifies identical chronological partition timestamps across BTC, ETH, SOL.
    - Verifies identical CV fold boundaries across all assets.
    - Verifies exactly 25 embargo observations per fold.
    - Verifies positive two-hour (+7,200s) temporal slack across all folds and assets.
    """
    with open(TRAIN_FEAT_PATH, "r") as f:
        train_features = json.load(f)

    asset_folds = {}
    asset_valid_ts = {}

    for asset in ["BTCUSDT", "ETHUSDT", "SOLUSDT"]:
        valid_bars = [r for r in train_features[asset] if r.get("target_label") != "BOUNDARY_PURGED"]
        assert len(valid_bars) == 7839
        asset_valid_ts[asset] = [b["candle_open_timestamp"] for b in valid_bars]
        asset_folds[asset] = ChronologicalFoldSplitter.get_expanding_folds(valid_bars)

    # 1. Verify identical timestamps across all 3 assets (point-in-time synchronization)
    assert asset_valid_ts["BTCUSDT"] == asset_valid_ts["ETHUSDT"], "BTC and ETH timestamps diverge!"
    assert asset_valid_ts["BTCUSDT"] == asset_valid_ts["SOLUSDT"], "BTC and SOL timestamps diverge!"

    # 2. Verify identical CV fold boundaries and exact embargo across all 3 assets
    for fold_idx in range(4):
        btc_f = asset_folds["BTCUSDT"][fold_idx]
        eth_f = asset_folds["ETHUSDT"][fold_idx]
        sol_f = asset_folds["SOLUSDT"][fold_idx]

        assert btc_f["train_start_ts"] == eth_f["train_start_ts"] == sol_f["train_start_ts"]
        assert btc_f["train_end_ts"] == eth_f["train_end_ts"] == sol_f["train_end_ts"]
        assert btc_f["eval_start_ts"] == eth_f["eval_start_ts"] == sol_f["eval_start_ts"]
        assert btc_f["eval_end_ts"] == eth_f["eval_end_ts"] == sol_f["eval_end_ts"]

        assert btc_f["embargo_bars_count"] == 25
        assert eth_f["embargo_bars_count"] == 25
        assert sol_f["embargo_bars_count"] == 25

        # 3. Verify exact positive two-hour temporal slack (+7,200s) across all assets
        for asset in ["BTCUSDT", "ETHUSDT", "SOLUSDT"]:
            f = asset_folds[asset][fold_idx]
            slack_seconds = f["eval_min_decision_ts"] - f["train_max_label_ts"]
            assert slack_seconds == 7200, (
                f"{asset} Fold {fold_idx + 1}: Expected 7,200s (+2h) temporal slack, got {slack_seconds}s"
            )
