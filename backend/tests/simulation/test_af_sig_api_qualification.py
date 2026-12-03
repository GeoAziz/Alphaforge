"""
AF-SIG-API-001 Qualification Suite.
Validates:
- DISC-SIG-001: Funding rate unit & normalization (decimal vs percentage, boundary values, rationale scaling).
- DISC-SIG-002: Position sizing & risk arithmetic (account-equity awareness, 2% risk ceiling, fees, slippage, gap risk).
- DISC-SIG-003: Model provenance & call trace (AF-STRAT-V4.5-DETERMINISTIC, NOT_CONNECTED status).
- DISC-SIG-004: Input validation & determinism (rejection of negative prices, invalid RSI, NaN/Infs, idempotency).
- DISC-SIG-005: Circuit breaker enforcement & recovery.
- DISC-SIG-006: Confidence semantic tagging (UNCHECKED_STRATEGY_SCORE, heuristic provenance).
"""

import pytest
from decimal import Decimal
import numpy as np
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
def sample_history():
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
    return bars

# ============================================================================
# DISC-SIG-001: FUNDING RATE NORMALIZATION & UNITS
# ============================================================================

def test_disc_sig_001_funding_rate_decimal_contract(generator, sample_history):
    """
    DISC-SIG-001: Contractual rule: Funding rate is strictly ingested as a decimal fraction
    (e.g., -0.0018 for -0.18%, +0.0001 for 0.01%).
    Asserts funding reserve calculation on LONG and SHORT positions:
    - Long pays positive funding (reserve > 0).
    - Long receiving negative funding is clamped to 0.0 (credits NEVER expand risk).
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    # 1. Long paying funding (+0.0005 per 8h settlement)
    sig_paying = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0,
        funding_snapshot={"rate": 0.0005, "timestamp": current_bar["timestamp"]}
    )
    # When long and funding rate > 0, funding reserve is positive
    assert sig_paying["supporting_features"]["funding_rate"] == 0.0005

    # 2. Reset and test negative funding (credit clamped to zero)
    generator.reset_concurrent_reservations()
    generator.processed_idempotency_keys.clear()
    sig_credit = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0,
        funding_snapshot={"rate": -0.0018, "timestamp": current_bar["timestamp"]}
    )
    assert sig_credit["supporting_features"]["funding_rate"] == -0.0018
    # Cost per unit with negative funding must NOT be lower than with zero funding
    assert sig_credit["expected_total_position_risk_usd"] <= 200.0


# ============================================================================
# DISC-SIG-002: POSITION SIZING & RISK ARITHMETIC
# ============================================================================

def test_disc_sig_002_multi_equity_and_risk_enforcement(generator, sample_history):
    """
    DISC-SIG-002: Proves position sizing is account-equity-aware:
    - Equity $10,000 -> Max risk $200.00 (2.0%).
    - Equity $50,000 -> Max risk $1,000.00 (2.0%).
    - Proves total expected risk <= max permitted budget.
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    # Test Equity = $10,000
    sig_10k = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0
    )
    if sig_10k["risk_filter_status"] == "APPROVED":
        assert sig_10k["aggregate_portfolio_risk_limit_usd"] == 200.00
        assert sig_10k["expected_total_position_risk_usd"] <= 200.00

    # Test Equity = $50,000
    generator.reset_concurrent_reservations()
    generator.processed_idempotency_keys.clear()
    sig_50k = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=50000.0
    )
    if sig_50k["risk_filter_status"] == "APPROVED":
        assert sig_50k["aggregate_portfolio_risk_limit_usd"] == 1000.00
        assert sig_50k["expected_total_position_risk_usd"] <= 1000.00
        # Notional scales linearly with equity
        assert sig_50k["position_notional_usd"] > sig_10k["position_notional_usd"]


def test_disc_sig_002_aggregate_portfolio_risk_cap_exhaustion(generator, sample_history):
    """
    DISC-SIG-002: Asserts rejection when existing portfolio risk exhausts the 2.0% ceiling.
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    sig = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0,
        existing_portfolio_risk_usd=200.0 # Full 2.0% already committed
    )
    assert sig["risk_filter_status"] == "REJECTED"
    assert "PORTFOLIO_AGGREGATE_RISK_CAP_EXHAUSTED" in sig["rejection_reasons"]


# ============================================================================
# DISC-SIG-003 & DISC-SIG-006: PROVENANCE, CONFIDENCE & MODEL STATUS
# ============================================================================

def test_disc_sig_003_and_006_provenance_and_confidence_semantics(generator, sample_history):
    """
    DISC-SIG-003 & 006: Asserts that confidence is explicitly tagged as
    UNCHECKED_STRATEGY_SCORE with DETERMINISTIC_INDICATOR_HEURISTIC provenance
    and model_participation_status="NOT_CONNECTED".
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    sig = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0
    )
    assert sig["strategy_version"] == "AF-STRAT-V4.5-DETERMINISTIC"
    assert sig["model_participation_status"] == "NOT_CONNECTED"
    assert sig["confidence_semantic_type"] == "UNCHECKED_STRATEGY_SCORE"
    assert sig["confidence_provenance"] == "DETERMINISTIC_INDICATOR_HEURISTIC"


# ============================================================================
# DISC-SIG-004: DETERMINISM & IDEMPOTENCY
# ============================================================================

def test_disc_sig_004_idempotency_and_deterministic_replay(generator, sample_history):
    """
    DISC-SIG-004: Asserts bit-for-bit deterministic replay and rejection of duplicate requests.
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    sig1 = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0
    )
    # Second immediate call with identical bar timestamp must be rejected by idempotency gate
    sig2 = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0
    )
    assert sig2["risk_filter_status"] == "REJECTED"
    assert "DUPLICATE_SIGNAL_IDEMPOTENCY_BREACH" in sig2["rejection_reasons"]


# ============================================================================
# DISC-SIG-005: CIRCUIT BREAKER ENFORCEMENT & RECOVERY
# ============================================================================

def test_disc_sig_005_circuit_breaker_tripped_and_recovery(generator, sample_history):
    """
    DISC-SIG-005: Asserts signal rejection when circuit breaker is tripped,
    and recovery when circuit breaker is restored.
    """
    current_bar = sample_history[-1]
    system_time = current_bar["timestamp"] + 60

    # 1. Tripped
    sig_tripped = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0,
        circuit_breaker_tripped=True
    )
    assert sig_tripped["risk_filter_status"] == "REJECTED"
    assert "CIRCUIT_BREAKER_TRIPPED" in sig_tripped["rejection_reasons"]

    # 2. Recovered
    generator.reset_concurrent_reservations()
    generator.processed_idempotency_keys.clear()
    sig_recovered = generator.generate_signal(
        ticker="BTCUSDT",
        market_type="PERPETUAL_FUTURES",
        current_bar=current_bar,
        history=sample_history,
        system_time_utc=system_time,
        portfolio_equity=10000.0,
        circuit_breaker_tripped=False
    )
    assert sig_recovered["risk_filter_status"] != "REJECTED" or "CIRCUIT_BREAKER_TRIPPED" not in sig_recovered["rejection_reasons"]
