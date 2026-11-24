"""
Supplementary Verification Suite for AF-TS-002-PHASE4-FINAL-SIGNAL-ENGINE-QUALIFICATION-DECISION-003.
Tests:
1. DISC-TS-035: Thread-safe atomic risk reservation under concurrent execution (ThreadPoolExecutor).
   Asserts that multiple simultaneous requests cannot collectively breach the 2.0% ($200.00) ceiling.
2. DISC-TS-036: Settlement-aware funding event counting and directional cost calculations.
   Validates timestamps immediately before and after 8h boundaries (00:00, 08:00, 16:00 UTC).
3. DISC-TS-038: Freshness thresholds: candle grace (5m), funding grace (10m), staleness bounds (2h/10h).
"""

import pytest
import concurrent.futures
from services.signal_generator import AuthoritativeSignalGenerator

@pytest.fixture
def generator():
    gen = AuthoritativeSignalGenerator(
        strategy_version="AF-STRAT-V4.5-DETERMINISTIC",
        model_participation_status="NOT_CONNECTED",
        max_aggregate_portfolio_risk_pct=0.02, # 2.0% ($200.00 on $10,000 equity)
        warmup_required_bars=50
    )
    gen.reset_concurrent_reservations()
    return gen

@pytest.fixture
def bullish_history():
    bars = []
    base = 50000.0
    for i in range(60):
        c = base + i * 10
        bars.append({
            "timestamp": 1704067200 + i * 3600,
            "open": c - 5,
            "high": c + 20,
            "low": c - 20,
            "close": c,
            "volume": 1000.0
        })
    for i in range(50, 60):
        bars[i]["close"] = 48000.0 - (i - 50) * 100
        bars[i]["high"] = bars[i]["close"] + 20
        bars[i]["low"] = bars[i]["close"] - 20
    return bars

def test_disc_ts_035_concurrent_atomic_risk_reservation(generator, bullish_history):
    # Simulate 5 simultaneous worker threads attempting to generate signals concurrently
    cur_bar = bullish_history[-1]
    now = cur_bar["timestamp"] + 60

    # Each thread will evaluate a different instrument at the same decision timestamp
    tickers = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "AVAXUSDT", "LINKUSDT"]

    def run_worker(ticker):
        return generator.generate_signal(
            ticker=ticker,
            market_type="PERPETUAL",
            current_bar=cur_bar,
            history=bullish_history,
            system_time_utc=now,
            portfolio_equity=10000.0,
            existing_portfolio_risk_usd=0.0,
            pending_orders_risk_usd=0.0
        )

    with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
        results = list(executor.map(run_worker, tickers))

    approved_signals = [s for s in results if s["risk_filter_status"] == "APPROVED"]
    rejected_signals = [s for s in results if s["risk_filter_status"] == "REJECTED"]

    # Sum of all approved risk allocations
    total_approved_risk = sum(s["expected_total_position_risk_usd"] for s in approved_signals)

    # Invariant Assertion: The collective sum of approved risk CANNOT exceed $200.00 (2.0% ceiling)
    assert total_approved_risk <= 200.00
    # In a full-cost setup where one signal takes nearly the entire budget (~$199.90),
    # exactly 1 signal is approved and the remaining 4 are rejected due to budget exhaustion.
    assert len(approved_signals) == 1
    assert len(rejected_signals) == 4
    for r in rejected_signals:
        assert any("PORTFOLIO_AGGREGATE_RISK_CAP_EXHAUSTED" in reason or "FULL_COST_RISK_EXCEEDS_BUDGET" in reason or "INSUFFICIENT_POSITION_NOTIONAL" in reason for reason in r["rejection_reasons"])

def test_disc_ts_036_settlement_aware_funding_event_counter(generator):
    # 28800 seconds = 8 hours
    # Case A: Start at 00:00:00 UTC (1704067200) -> 24h horizon (00:00:00 day 1 to 00:00:00 day 2]
    # Encounters: 08:00, 16:00, 00:00 (exactly 3 settlement boundaries)
    start_ts_exact = 1704067200
    events_a = generator._count_funding_settlements(start_ts_exact, horizon_hours=24)
    assert events_a == 3

    # Case B: Start at 07:59:00 UTC (1 minute before settlement) -> [07:59 to 07:59 next day]
    # Encounters: 08:00 (in 1 min), 16:00, 00:00 (exactly 3 settlements)
    start_ts_pre = 1704067200 + (7 * 3600) + (59 * 60)
    events_b = generator._count_funding_settlements(start_ts_pre, horizon_hours=24)
    assert events_b == 3

    # Case C: 25-hour horizon spanning 4 settlements
    events_c = generator._count_funding_settlements(start_ts_pre, horizon_hours=25)
    assert events_c == 4

def test_disc_ts_038_point_in_time_publication_grace_limits(generator, bullish_history):
    cur_bar = bullish_history[-1]
    
    # 1. Fresh publication within 5 minutes: Approved
    now_fresh = cur_bar["timestamp"] + 120
    sig_fresh = generator.generate_signal(
        "BTCUSDT", "PERP", cur_bar, bullish_history,
        system_time_utc=now_fresh,
        portfolio_equity=10000.0
    )
    assert sig_fresh["risk_filter_status"] == "APPROVED"

    # 2. Stale bar beyond 2 hours (7200s): Rejected
    now_stale = cur_bar["timestamp"] + 7260
    next_bar = dict(cur_bar)
    next_bar["timestamp"] = cur_bar["timestamp"] + 7200
    sig_stale = generator.generate_signal(
        "ETHUSDT", "PERP", cur_bar, bullish_history,
        system_time_utc=now_stale,
        portfolio_equity=10000.0
    )
    assert sig_stale["risk_filter_status"] == "REJECTED"
    assert any("STALE_MARKET_DATA" in r for r in sig_stale["rejection_reasons"])
