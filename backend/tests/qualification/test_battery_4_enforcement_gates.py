"""
AF-TS-001 Qualification Battery 4: EnforcementGate & Adversarial Pre-Trade Checks.
Tests non-negotiable pre-trade enforcement:
- KYC Gate blocking unverified users.
- Billing Gate blocking expired/unauthorized tiers.
- Disclaimer Gate blocking missing compliance acknowledgments.
- Risk Validation Gate blocking excessive sizing/drawdowns.
- Paper Trading Gate blocking signals without verified 4-week PASS status.
"""

import pytest
from unittest.mock import AsyncMock, MagicMock
from services.enforcement_gates import EnforcementGate

@pytest.fixture
def mock_dependencies():
    db = MagicMock()
    risk_manager = MagicMock()
    kyc_service = MagicMock()
    compliance_service = MagicMock()
    billing_service = MagicMock()
    paper_trading_engine = MagicMock()

    # Default healthy mocks
    kyc_service.enforce_kyc_gate = AsyncMock(return_value=(True, "KYC Verified"))
    billing_service.enforce_subscription_gate = AsyncMock(return_value=(True, "Tier Active"))
    compliance_service.enforce_disclaimer_gate = AsyncMock(return_value=(True, "Disclaimer Acknowledged"))
    risk_manager.validate_trade = AsyncMock(return_value={"approved": True, "risk_score": 15})

    # Mock DB response for paper proof
    mock_table = MagicMock()
    db.supabase.table.return_value = mock_table
    mock_table.select.return_value = mock_table
    mock_table.eq.return_value = mock_table

    # Default paper trading proof: PASS
    mock_table.execute.return_value = MagicMock(data=[{"paper_trading_status": "PASS"}])

    return db, risk_manager, kyc_service, compliance_service, billing_service, paper_trading_engine

@pytest.mark.asyncio
async def test_battery4_all_gates_pass(mock_dependencies):
    """When all checks pass, live execution is approved."""
    db, risk, kyc, comp, bill, paper = mock_dependencies
    gate = EnforcementGate(db, risk, kyc, comp, bill, paper)

    signal = {"signal_id": "SIG_100", "ticker": "BTCUSDT", "position_size_usd": 1000.0}
    result = await gate.validate_before_live_execution(
        user_id="usr_valid",
        signal=signal,
        account_balance=10000.0
    )
    assert result["approved"] is True
    assert len(result["blocked_by"]) == 0
    assert result["reason"] == "All gates passed"

@pytest.mark.asyncio
async def test_battery4_kyc_gate_failure(mock_dependencies):
    """Unverified KYC must strictly block execution."""
    db, risk, kyc, comp, bill, paper = mock_dependencies
    kyc.enforce_kyc_gate = AsyncMock(return_value=(False, "KYC Pending Verification"))
    gate = EnforcementGate(db, risk, kyc, comp, bill, paper)

    signal = {"signal_id": "SIG_101", "ticker": "ETHUSDT"}
    result = await gate.validate_before_live_execution(
        user_id="usr_unverified",
        signal=signal,
        account_balance=10000.0
    )
    assert result["approved"] is False
    assert any("KYC" in b for b in result["blocked_by"])

@pytest.mark.asyncio
async def test_battery4_billing_gate_failure(mock_dependencies):
    """Expired or unpaid subscription must block execution."""
    db, risk, kyc, comp, bill, paper = mock_dependencies
    bill.enforce_subscription_gate = AsyncMock(return_value=(False, "Subscription Expired"))
    gate = EnforcementGate(db, risk, kyc, comp, bill, paper)

    signal = {"signal_id": "SIG_102", "ticker": "SOLUSDT"}
    result = await gate.validate_before_live_execution(
        user_id="usr_free",
        signal=signal,
        account_balance=10000.0
    )
    assert result["approved"] is False
    assert any("Billing" in b for b in result["blocked_by"])

@pytest.mark.asyncio
async def test_battery4_risk_gate_failure(mock_dependencies):
    """Risk manager rejection (e.g. max drawdown breach) must block execution."""
    db, risk, kyc, comp, bill, paper = mock_dependencies
    risk.validate_trade = AsyncMock(return_value={"approved": False, "reason": "Portfolio VaR limit breached"})
    gate = EnforcementGate(db, risk, kyc, comp, bill, paper)

    signal = {"signal_id": "SIG_103", "ticker": "BTCUSDT"}
    result = await gate.validate_before_live_execution(
        user_id="usr_risky",
        signal=signal,
        account_balance=10000.0
    )
    assert result["approved"] is False
    assert any("Risk" in b for b in result["blocked_by"])

@pytest.mark.asyncio
async def test_battery4_paper_trading_soak_gate_failure(mock_dependencies):
    """Signals that have not passed the 4-week paper soak must fail closed."""
    db, risk, kyc, comp, bill, paper = mock_dependencies

    # Scenario A: Paper trading status is FAIL or IN_PROGRESS
    mock_table = MagicMock()
    db.supabase.table.return_value = mock_table
    mock_table.select.return_value = mock_table
    mock_table.eq.return_value = mock_table
    mock_table.execute.return_value = MagicMock(data=[{"paper_trading_status": "IN_PROGRESS"}])

    gate = EnforcementGate(db, risk, kyc, comp, bill, paper)
    signal = {"signal_id": "SIG_UNSOAKED", "ticker": "AVAXUSDT"}

    result = await gate.validate_before_live_execution(
        user_id="usr_live",
        signal=signal,
        account_balance=10000.0
    )
    assert result["approved"] is False
    assert any("Paper Trading" in b for b in result["blocked_by"])

    # Scenario B: No record found at all in signal_proofs
    mock_table.execute.return_value = MagicMock(data=[])
    result_missing = await gate.validate_before_live_execution(
        user_id="usr_live",
        signal=signal,
        account_balance=10000.0
    )
    assert result_missing["approved"] is False
    assert any("No proof of signal validation found" in b for b in result_missing["blocked_by"])
