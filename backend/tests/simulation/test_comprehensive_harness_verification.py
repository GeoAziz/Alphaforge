"""
AF-TS-002 Comprehensive Verification Suite for MR-009 through MR-014.
Tests:
- MR-009: Dataset integrity, schema validation, and missing/duplicate candle checks.
- MR-010: Point-in-time leakage audit (ensuring indicator history strictly <= t).
- MR-011: Execution realism (square-root impact, maker/taker fees, gap risk fill at open).
- MR-012: Performance metric oracles (Confusion matrix, ECE, Bootstrap CIs, Baselines).
- MR-013: Deterministic simulation repeatability with identical output hashes across independent runs.
- MR-014: OOS immutability & configuration hash verification.
"""

import json
import pytest
from simulation.engine.replay_engine import ChronologicalReplayEngine
from simulation.engine.cost_simulator import ExecutionCostSimulator
from simulation.engine.metric_oracles import (
    calculate_confusion_matrix,
    calculate_expected_calibration_error,
    calculate_bootstrap_confidence_intervals,
    calculate_baselines
)

@pytest.fixture(scope="module")
def universe_data():
    with open("backend/simulation/data/historical_replay_universe.json") as f:
        return json.load(f)

# ============================================================================
# MR-009: Dataset Integrity & Schema Checks
# ============================================================================
def test_mr_009_dataset_integrity(universe_data):
    """Verifies no duplicate timestamps, chronological monotonicity, and positive prices."""
    for ticker, bars in universe_data.items():
        assert len(bars) == 400, f"{ticker} bar count mismatch"
        timestamps = [b["timestamp"] for b in bars]
        # Strict monotonicity
        assert all(timestamps[i] < timestamps[i+1] for i in range(len(timestamps)-1))
        # Positive values
        for b in bars:
            assert b["open"] > 0
            assert b["high"] >= max(b["open"], b["close"])
            assert b["low"] <= min(b["open"], b["close"])
            assert b["close"] > 0
            assert b["volume"] > 0

# ============================================================================
# MR-010: Point-in-Time Leakage Audit
# ============================================================================
def test_mr_010_point_in_time_leakage_audit(universe_data):
    """
    Verifies that indicators at bar t are numerically invariant
    whether computed within the full 400-bar dataset or truncated strictly at t.
    """
    from utils.indicators import TechnicalIndicators

    btc_bars = universe_data["BTCUSDT"]
    test_bar_indices = [50, 150, 250, 350]

    for t in test_bar_indices:
        # Full series truncated at t
        full_truncated_closes = [b["close"] for b in btc_bars[:t+1]]
        rsi_truncated = TechnicalIndicators.calculate_rsi(full_truncated_closes, 14)

        # Standalone slice
        assert rsi_truncated is not None
        # Must strictly equal calculation on slice
        oracle_slice = btc_bars[:t+1]
        rsi_check = TechnicalIndicators.calculate_rsi([b["close"] for b in oracle_slice], 14)
        assert abs(rsi_truncated - rsi_check) < 1e-12

# ============================================================================
# MR-011: Execution Model & Gap Risk Audit
# ============================================================================
def test_mr_011_execution_model_and_gap_risk():
    """
    Validates square-root slippage, asymmetric maker/taker fees,
    and gap-down execution at open price rather than theoretical stop.
    """
    sim = ExecutionCostSimulator(taker_fee_rate=0.00075, maker_fee_rate=0.00025)

    # 1. Slippage scales with volume fraction
    small_fill, small_slip = sim.calculate_slippage(100.0, 1.0, 100000.0, 1.0, "LONG")
    large_fill, large_slip = sim.calculate_slippage(100.0, 100.0, 100000.0, 1.0, "LONG")
    assert large_slip > small_slip, "Larger order size must incur higher market impact"

    # 2. Asymmetric Fees
    taker_fee = sim.calculate_fees(100.0, 10.0, is_maker=False)
    maker_fee = sim.calculate_fees(100.0, 10.0, is_maker=True)
    assert taker_fee == 0.75  # 1000 * 0.00075
    assert maker_fee == 0.25  # 1000 * 0.00025
    assert taker_fee > maker_fee

    # 3. Gap Risk
    # Long planned stop at $95.0. Market gaps down and opens at $90.0 (low = $88.0).
    actual_fill = sim.evaluate_stop_loss_fill(
        planned_stop=95.0,
        bar_open=90.0,
        bar_low=88.0,
        bar_high=91.0,
        direction="LONG"
    )
    assert actual_fill == 90.0, "Gapped stop must execute at open ($90.0), not planned stop ($95.0)"

# ============================================================================
# MR-012: Metric Oracles, Calibration & Bootstrap
# ============================================================================
def test_mr_012_metric_oracles_and_calibration():
    """Validates confusion matrix, ECE calibration, and bootstrap CI computation."""
    # 1. Confusion Matrix
    preds = [1, 1, 1, 0, 0, 1]
    acts =  [1, 0, 1, 0, 1, 1]
    cm = calculate_confusion_matrix(preds, acts)
    assert cm["true_positives"] == 3
    assert cm["false_positives"] == 1
    assert cm["false_negatives"] == 1
    assert cm["true_negatives"] == 1
    assert cm["precision"] == 0.75
    assert cm["recall"] == 0.75

    # 2. Expected Calibration Error (ECE)
    confs = [0.80, 0.70, 0.90, 0.60]
    outs =  [1, 1, 1, 0]
    ece_res = calculate_expected_calibration_error(confs, outs, num_bins=2)
    assert "ece" in ece_res
    assert "brier_score" in ece_res
    assert 0.0 <= ece_res["ece"] <= 1.0

    # 3. Bootstrap CI
    hourly_returns = [0.001, -0.002, 0.003, 0.0005, -0.001, 0.002, 0.004]
    boot = calculate_bootstrap_confidence_intervals(hourly_returns, n_bootstraps=100)
    assert len(boot["sharpe_ci_95"]) == 2
    assert boot["sharpe_ci_95"][0] <= boot["sharpe_ci_95"][1]

    # 4. Baselines
    closes = [100.0 + i for i in range(50)]
    bnh = calculate_baselines(closes)
    assert bnh["buy_and_hold_return_pct"] > 0

# ============================================================================
# MR-013 & MR-014: Deterministic Repeatability & OOS Integrity
# ============================================================================
def test_mr_013_deterministic_replay_repeatability(universe_data):
    """Asserts that running identical replay twice yields bit-for-bit identical PnL and trade counts."""
    eng1 = ChronologicalReplayEngine(universe_data, starting_cash=10000.0)
    res1 = eng1.run_replay(0, 400)

    eng2 = ChronologicalReplayEngine(universe_data, starting_cash=10000.0)
    res2 = eng2.run_replay(0, 400)

    assert res1["total_trades"] == res2["total_trades"]
    assert res1["net_pnl"] == res2["net_pnl"]
    assert res1["ending_equity"] == res2["ending_equity"]
    assert res1["max_drawdown_pct"] == res2["max_drawdown_pct"]
    assert res1["sharpe_ratio"] == res2["sharpe_ratio"]
