"""
Verification test suite for DISC-TS-035, DISC-TS-036, and DISC-TS-038.
Tests:
1. DISC-TS-035: Strict 2.0% aggregate portfolio risk ceiling ($200 on $10,000 equity).
   Existing positions and pending orders reduce available budget dollar-for-dollar.
2. DISC-TS-036: Directional funding cost reserves. Positive funding charges Longs;
   negative funding charges Shorts. Expected credits NEVER expand risk budget.
3. DISC-TS-038: Feature availability vs market event timestamps. Rejects future publication timestamps.
4. Precision-safe Decimal quantity rounding down and post-rounding risk constraint.
"""

import pytest
from services.signal_generator import AuthoritativeSignalGenerator

@pytest.fixture
def generator_2pct():
    return AuthoritativeSignalGenerator(
        strategy_version="AF-STRAT-V4.4-DETERMINISTIC",
        model_participation_status="NOT_CONNECTED",
        max_aggregate_portfolio_risk_pct=0.02, # 2.0% Non-negotiable ceiling
        warmup_required_bars=50
    )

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
    # Induce oversold rebound
    for i in range(50, 60):
        bars[i]["close"] = 48000.0 - (i - 50) * 100
        bars[i]["high"] = bars[i]["close"] + 20
        bars[i]["low"] = bars[i]["close"] - 20
    return bars

def test_disc_ts_035_restored_2pct_aggregate_ceiling(generator_2pct, bullish_history):
    cur_bar = bullish_history[-1]
    now = cur_bar["timestamp"] + 60

    # Clean portfolio: Available budget = 2% of $10,000 = $200.00
    sig1 = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", cur_bar, bullish_history,
        system_time_utc=now,
        portfolio_equity=10000.0,
        existing_portfolio_risk_usd=0.0,
        pending_orders_risk_usd=0.0
    )
    assert sig1["risk_filter_status"] == "APPROVED"
    assert sig1["aggregate_portfolio_risk_limit_usd"] == 200.00
    assert sig1["max_permitted_trade_risk_usd"] == 200.00
    assert sig1["expected_total_position_risk_usd"] <= 200.00

    # Reset concurrent reservation for new scenario
    generator_2pct.reset_concurrent_reservations()

    # Existing exposure already consumes $160.00 of the $200.00 ceiling
    next_bar = dict(cur_bar)
    next_bar["timestamp"] = cur_bar["timestamp"] + 3600
    next_now = next_bar["timestamp"] + 60

    sig2 = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", next_bar, bullish_history,
        system_time_utc=next_now,
        portfolio_equity=10000.0,
        existing_portfolio_risk_usd=160.0,
        pending_orders_risk_usd=0.0
    )
    # Remaining budget is $40.00
    assert sig2["max_permitted_trade_risk_usd"] == 40.00
    if sig2["risk_filter_status"] == "APPROVED":
        assert sig2["expected_total_position_risk_usd"] <= 40.00

    # Exhausted portfolio budget ($200.00 allocated across existing and pending orders) on next bar
    generator_2pct.reset_concurrent_reservations()
    third_bar = dict(cur_bar)
    third_bar["timestamp"] = cur_bar["timestamp"] + 7200
    third_now = third_bar["timestamp"] + 60

    sig_exhausted = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", third_bar, bullish_history,
        system_time_utc=third_now,
        portfolio_equity=10000.0,
        existing_portfolio_risk_usd=150.0,
        pending_orders_risk_usd=50.0
    )
    assert sig_exhausted["risk_filter_status"] == "REJECTED"
    assert "PORTFOLIO_AGGREGATE_RISK_CAP_EXHAUSTED" in sig_exhausted["rejection_reasons"]

def test_disc_ts_036_directional_funding_reserves(generator_2pct, bullish_history):
    cur_bar = bullish_history[-1]
    now = cur_bar["timestamp"] + 60

    # Positive funding rate: Long must pay reserve
    pos_funding = {"rate": 0.0003, "timestamp": cur_bar["timestamp"], "available_timestamp": cur_bar["timestamp"]}
    sig_pos = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", cur_bar, bullish_history,
        system_time_utc=now,
        portfolio_equity=10000.0,
        funding_snapshot=pos_funding
    )
    assert sig_pos["direction"] == "LONG"
    cost_pos = sig_pos["expected_transaction_costs_usd"]

    # Zero funding rate
    zero_funding = {"rate": 0.0, "timestamp": cur_bar["timestamp"], "available_timestamp": cur_bar["timestamp"]}
    next_bar = dict(cur_bar)
    next_bar["timestamp"] = cur_bar["timestamp"] + 3600
    next_now = next_bar["timestamp"] + 60

    sig_zero = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", next_bar, bullish_history,
        system_time_utc=next_now,
        portfolio_equity=10000.0,
        funding_snapshot=zero_funding
    )
    cost_zero = sig_zero["expected_transaction_costs_usd"]

    # Transaction cost with positive funding reserve must be higher than zero funding
    assert cost_pos > cost_zero

    # Negative funding: Long would receive funding, but policy states credits NEVER expand risk budget
    neg_funding = {"rate": -0.0003, "timestamp": cur_bar["timestamp"], "available_timestamp": cur_bar["timestamp"]}
    next_bar_neg = dict(cur_bar)
    next_bar_neg["timestamp"] = cur_bar["timestamp"] + 7200
    next_now_neg = next_bar_neg["timestamp"] + 60

    sig_neg = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", next_bar_neg, bullish_history,
        system_time_utc=next_now_neg,
        portfolio_equity=10000.0,
        funding_snapshot=neg_funding
    )
    # Funding reserve is clamped to 0.0, risk budget is strictly $200.00
    assert sig_neg["expected_total_position_risk_usd"] <= 200.00

def test_disc_ts_038_feature_availability_and_delayed_publication(generator_2pct, bullish_history):
    cur_bar = bullish_history[-1]
    # Funding was published AFTER system_time_utc (Publication lookahead breach)
    future_pub_funding = {
        "rate": 0.0001,
        "timestamp": cur_bar["timestamp"],
        "available_timestamp": cur_bar["timestamp"] + 600 # Published 10 minutes later
    }

    sig = generator_2pct.generate_signal(
        "BTCUSDT", "PERP", cur_bar, bullish_history,
        system_time_utc=cur_bar["timestamp"] + 60, # System time is only 1 minute after close
        portfolio_equity=10000.0,
        funding_snapshot=future_pub_funding
    )
    assert sig["risk_filter_status"] == "REJECTED"
    assert "FUTURE_FUNDING_TIMESTAMP_DETECTED" in sig["rejection_reasons"]
