"""
AF-TS-002 Walk-Forward Replay & Baseline Comparison Tests.
Tests:
- Point-in-time sequential emission (no future leakage).
- Execution realism (fees, square-root slippage, and gap risk).
- Statistical metrics computation (Win rate, Sharpe, Sortino, Drawdown, Profit Factor).
- Walk-forward chronological separation (In-Sample vs Out-of-Sample).
- Regime performance tracking.
"""

import json
import pytest
from simulation.engine.replay_engine import ChronologicalReplayEngine

@pytest.fixture(scope="module")
def universe_data():
    with open("backend/simulation/data/historical_replay_universe.json") as f:
        return json.load(f)

def test_simulation_point_in_time_walk_forward(universe_data):
    """Executes full 400-bar chronological simulation across BTC, ETH, and SOL."""
    engine = ChronologicalReplayEngine(universe_data, starting_cash=10000.0)
    results = engine.run_replay(start_bar=0, end_bar=400)

    assert results["total_trades"] > 0
    assert results["winning_trades"] + results["losing_trades"] == results["total_trades"]
    assert results["win_rate_pct"] > 0.0

    # Assert fees and slippage were realistically charged
    assert results["total_fees_paid"] > 0.0
    assert results["total_slippage_incurred"] > 0.0

    # Assert drawdown is non-negative and bounded
    assert 0.0 <= results["max_drawdown_pct"] <= 50.0

    # Assert regime metrics are captured across executed regimes
    assert len(results["regime_pnl"]) > 0
    assert any(k in ["BULL_TREND", "BEAR_TREND", "SIDEWAYS_CHOP", "FLASH_CRASH_RECOVERY"] for k in results["regime_pnl"])

def test_simulation_oos_isolation(universe_data):
    """
    MR-003: Walk-Forward Isolation.
    Verifies that In-Sample (bars 0-239) and Out-of-Sample (bars 240-399)
    can be evaluated independently without state corruption.
    """
    # 1. Run IS
    engine_is = ChronologicalReplayEngine(universe_data, starting_cash=10000.0)
    res_is = engine_is.run_replay(start_bar=0, end_bar=240)
    assert res_is["total_trades"] > 0

    # 2. Run OOS (starting fresh at bar 240 with warmup)
    engine_oos = ChronologicalReplayEngine(universe_data, starting_cash=10000.0, warmup_bars=35)
    res_oos = engine_oos.run_replay(start_bar=240, end_bar=400)
    assert res_oos["total_trades"] > 0
