"""
Comprehensive Adversarial & Integration Test Suite for Phase 3:
- AF-FinGuard (Assertion Layer, Claim Types, Circuit Breaker, Freshness)
- Tool Security Gateway (Session Auth, Scopes, Bounds, Taint Tracking)
"""
import pytest
import time
from decimal import Decimal
from datetime import datetime, timezone, timedelta

from backend.ai.finguard.claim_types import ExtractedFinancialClaim
from backend.ai.finguard.assertion_layer import FinancialAssertionLayer
from backend.ai.finguard.circuit_breaker import CircuitBreaker, SystemOutputState, FailureCategory
from backend.ai.finguard.freshness_policy import DataFreshnessPolicy
from backend.ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext

def test_fal_claim_extraction_and_verification():
    fal = FinancialAssertionLayer()
    text = (
        '{"analysis": {"sortino_ratio": 0.5809, "raroc": 0.1840, "var": 4820.50}}'
    )
    claims = fal.extract_claims(text)
    assert len(claims) >= 3

    # Ground truth matches
    gt = {
        "sortino_ratio": "0.5809",
        "raroc": "0.1840",
        "var": "4820.50"
    }
    verified = fal.verify_claims(claims, gt)
    assert all(c.is_valid for c in verified)

    # Issue receipt
    rcpt = fal.issue_certified_receipt("req-101", "Qwen/Qwen2.5-7B-Instruct", verified, "evidence-sha256-abc")
    assert rcpt.all_claims_valid is True
    assert len(rcpt.hmac_mac) == 64
    assert fal.verify_receipt(rcpt) is True
    # Replay protection check
    assert fal.verify_receipt(rcpt) is False

def test_fal_tolerance_breach_detection():
    fal = FinancialAssertionLayer()
    text = '{"analysis": {"raroc": 0.2500}}' # Hallucinated 25% vs ground truth 18.4%
    claims = fal.extract_claims(text)
    assert len(claims) == 1

    gt = {"raroc": "0.1840"}
    verified = fal.verify_claims(claims, gt)
    assert verified[0].is_valid is False
    assert "Tolerance breach" in verified[0].rejection_reason

def test_circuit_breaker_trips_to_fallback_and_hysteresis():
    cb = CircuitBreaker(model_failure_threshold=3, cooldown_seconds=10.0)
    assert cb.state == SystemOutputState.CERTIFIED_MODEL_EXPLANATION

    t0 = 1000.0
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0)
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0 + 5.0)
    assert cb.state == SystemOutputState.CERTIFIED_MODEL_EXPLANATION # Not yet threshold

    # 3rd failure trips into fallback
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0 + 10.0)
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK

    # During cooldown (e.g. t0 + 15), evaluate state remains fallback
    assert cb.evaluate_state(t0 + 15.0) == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK

    # After cooldown, four consecutive canary successes are required
    cb.record_success(t0 + 25.0)
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK
    cb.record_success(t0 + 26.0)
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK
    cb.record_success(t0 + 27.0)
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK
    cb.record_success(t0 + 28.0)
    assert cb.state == SystemOutputState.CERTIFIED_MODEL_EXPLANATION

def test_circuit_breaker_canary_failure_restarts_probe_sequence():
    cb = CircuitBreaker(model_failure_threshold=3, cooldown_seconds=10.0)
    t0 = 1000.0
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0)
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0 + 1.0)
    cb.record_failure(FailureCategory.MODEL_HEALTH, t0 + 2.0)

    cb.record_success(t0 + 12.0)
    cb.record_success(t0 + 13.0)
    assert cb.canary_successes == 2

    cb.record_failure(FailureCategory.MODEL_HEALTH, t0 + 14.0)
    assert cb.canary_successes == 0
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK

def test_circuit_breaker_isolation_tiers():
    cb = CircuitBreaker(model_failure_threshold=3, data_source_failure_threshold=2)

    # 1. Request assertion failure does NOT trip global circuit breaker
    cb.record_failure(FailureCategory.REQUEST_ASSERTION)
    assert cb.state == SystemOutputState.CERTIFIED_MODEL_EXPLANATION

    # 2. Security incident IMMEDIATELY locks down
    cb.record_failure(FailureCategory.SECURITY_INCIDENT)
    assert cb.state == SystemOutputState.SECURITY_LOCKDOWN

def test_data_freshness_enforcement():
    now = datetime.now(timezone.utc)
    
    # 3s old orderbook is fresh (threshold 5s)
    fresh_ob = now - timedelta(seconds=3)
    assert DataFreshnessPolicy.validate_freshness("orderbook_l2", fresh_ob, now) is True

    # 8s old orderbook is stale
    stale_ob = now - timedelta(seconds=8)
    assert DataFreshnessPolicy.validate_freshness("orderbook_l2", stale_ob, now) is False

    # 45s old spot ticker is stale (threshold 15s)
    stale_ticker = now - timedelta(seconds=45)
    assert DataFreshnessPolicy.validate_freshness("spot_ticker", stale_ticker, now) is False

def test_tool_security_gateway_privilege_escalation_blocked():
    read_only_session = SessionContext(
        user_id="user_123",
        session_id="sess_abc",
        scopes=["read:analytics", "read:market"],
        is_active=True,
        kyc_compliant=True
    )

    # Permitted: analytics tool
    res = ToolSecurityGateway.authorize_and_validate(
        "calculate_historical_var",
        {"confidence": 0.99},
        read_only_session
    )
    assert res["authorized"] is True

    # Blocked: execution tool requested by read-only user
    with pytest.raises(PermissionError) as exc_info:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 500.0},
            read_only_session
        )
    assert "lacks required scope 'exec:order'" in str(exc_info.value)

def test_tool_security_gateway_bounds_and_taint_defense():
    trading_session = SessionContext(
        user_id="trader_pro",
        session_id="sess_xyz",
        scopes=["exec:order", "read:market"],
        is_active=True,
        kyc_compliant=True
    )

    # Exceeding max order limit ($50,000)
    with pytest.raises(ValueError) as exc_info:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 150000.0},
            trading_session
        )
    assert "violates gateway bounds" in str(exc_info.value)

    # Tainted RAG input attempting to trigger execution
    with pytest.raises(PermissionError) as exc_info:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 1000.0},
            trading_session,
            taint_tags=["untrusted_rag"]
        )
    assert "input carries untrusted_rag taint" in str(exc_info.value)
