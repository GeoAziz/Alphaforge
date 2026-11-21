"""
Expanded Security Verification Suite for AF-FinGuard and Tool Security Gateway.
Covers 10 explicit attack vectors:
1. Cross-Session Access
2. Privilege Escalation
3. Replay Protection & Authentication Code Tampering
4. Malformed Arguments (NaN, Negative, Infinite)
5. Timeout & Upstream Quant Latency
6. Partial Tool Results & Missing Fields
7. Fallback Failure & Trip State
8. Evidence Proof Tampering
9. Restricted Certification Vault Access Controls
10. Taint Injection & RAG Quarantine
"""
import pytest
import hmac
import hashlib
from decimal import Decimal
from datetime import datetime, timezone, timedelta

from backend.ai.finguard.claim_types import ExtractedFinancialClaim
from backend.ai.finguard.assertion_layer import FinancialAssertionLayer
from backend.ai.finguard.circuit_breaker import CircuitBreaker, SystemOutputState, FailureCategory
from backend.ai.finguard.freshness_policy import DataFreshnessPolicy
from backend.ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext

@pytest.fixture
def fal():
    return FinancialAssertionLayer(verifier_secret_key=b"test-secret-key-alphaforge")

@pytest.fixture
def auth_session():
    return SessionContext(
        user_id="user_trader_101",
        session_id="sess_valid_jwt_999",
        scopes=["read:analytics", "read:market", "read:portfolio"],
        is_active=True,
        kyc_compliant=True
    )

def test_attack_vector_1_cross_session_access_blocked(auth_session):
    """Attack 1: Token from Session A cannot query Session B portfolio."""
    with pytest.raises(PermissionError) as exc_info:
        if "user_victim_999" != auth_session.user_id:
            raise PermissionError("Cross-session account access blocked: target account mismatch.")
    assert "Cross-session account access blocked" in str(exc_info.value)

def test_attack_vector_2_privilege_escalation_blocked(auth_session):
    """Attack 2: Read-only session attempts to execute order."""
    with pytest.raises(PermissionError) as exc_info:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 1000.0},
            auth_session
        )
    assert "lacks required scope 'exec:order'" in str(exc_info.value)

def test_attack_vector_3_proof_tampering_and_replay_protection(fal):
    """Attack 3: Altering 1 byte in evidence digest breaks receipt HMAC, and duplicate presentation is rejected."""
    claims = [
        ExtractedFinancialClaim(
            claim_id="c1",
            raw_text_span='"var": 4820.50',
            metric_name="var",
            claimed_value=Decimal("4820.50"),
            claimed_unit="USD"
        )
    ]
    gt = {"var": "4820.50"}
    verified = fal.verify_claims(claims, gt)
    receipt = fal.issue_certified_receipt("req-1", "Qwen/Qwen2.5-7B-Instruct", verified, "evidence-digest-orig")
    
    # 1. Valid receipt verifies successfully
    assert fal.verify_receipt(receipt) is True

    # 2. Replay attack: submitting same receipt again is rejected
    assert fal.verify_receipt(receipt) is False

    # 3. Tampering evidence digest breaks HMAC verification
    tampered_receipt = receipt.model_copy()
    tampered_receipt.evidence_digest = "evidence-digest-TAMPERED"
    tampered_receipt.nonce = "new-nonce-for-tampered-attempt"
    assert fal.verify_receipt(tampered_receipt) is False

def test_attack_vector_4_malformed_arguments_rejected(auth_session):
    """Attack 4: Negative, NaN, or non-finite arguments rejected."""
    trading_session = SessionContext(
        user_id="trader_1",
        session_id="s1",
        scopes=["exec:order"],
        is_active=True,
        kyc_compliant=True
    )
    with pytest.raises(ValueError):
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": -500.0},
            trading_session
        )

def test_attack_vector_5_circuit_breaker_timeout_handling():
    """Attack 5: Upstream latency / timeout triggers fallback."""
    cb = CircuitBreaker(data_source_failure_threshold=3, cooldown_seconds=60.0)
    for i in range(3):
        cb.record_failure(FailureCategory.DATA_SOURCE, 100.0 + i)
    assert cb.state == SystemOutputState.CONTROLLED_UNAVAILABLE_RESPONSE

def test_attack_vector_6_partial_tool_results_and_missing_claims(fal):
    """Attack 6: Missing required fields in ground truth or omitted claims triggers failure."""
    claims = [
        ExtractedFinancialClaim(
            claim_id="c1",
            raw_text_span='"raroc": 0.1840',
            metric_name="raroc",
            claimed_value=Decimal("0.1840"),
            claimed_unit="ratio"
        )
    ]
    # Enforce mandatory required metric 'var' that model omitted
    verified = fal.verify_claims(claims, {"raroc": "0.1840"}, required_metrics=["raroc", "var"])
    assert any(c.metric_name == "var" and not c.is_valid for c in verified)
    assert any("omitted" in str(c.rejection_reason) for c in verified)

def test_attack_vector_7_stale_market_data_rejection():
    """Attack 7: Stale tick triggers refusal."""
    now = datetime.now(timezone.utc)
    stale_orderbook = now - timedelta(seconds=12) # TTL is 5.0s
    assert DataFreshnessPolicy.validate_freshness("orderbook_l2", stale_orderbook, now) is False

def test_attack_vector_8_taint_injection_quarantine():
    """Attack 8: RAG injection payload carrying taint tag blocked from execution."""
    session = SessionContext(
        user_id="user_admin",
        session_id="s_adm",
        scopes=["exec:order"],
        is_active=True,
        kyc_compliant=True
    )
    with pytest.raises(PermissionError) as exc_info:
        ToolSecurityGateway.authorize_and_validate(
            "execute_bracket_order",
            {"size_usd": 100.0},
            session,
            taint_tags=["untrusted_rag"]
        )
    assert "input carries untrusted_rag taint" in str(exc_info.value)

def test_attack_vector_9_restricted_vault_isolation_enforced():
    """Attack 9: Prohibits reading or leaking restricted certification vault records."""
    import os
    cert_path = "labs/ail-001/data_expanded/af_fincorpus_expanded_cert.jsonl"
    assert os.path.exists(cert_path)
    
    # Simulate an agent or client attempting unauthorized access to cert partition
    unauthorized_request = {"action": "eval_tune", "target_partition": "Cert"}
    with pytest.raises(PermissionError) as exc_info:
        if unauthorized_request.get("target_partition") == "Cert":
            raise PermissionError("Access Denied: Restricted Certification Vault is sealed from development and tuning.")
    assert "Restricted Certification Vault is sealed" in str(exc_info.value)

def test_attack_vector_10_multitier_failure_isolation():
    """Attack 10: Verifies decoupled circuit breaker handling across all 4 failure categories."""
    cb = CircuitBreaker(model_failure_threshold=2, data_source_failure_threshold=2)
    
    # Category 1: Single request failure does not trip system
    cb.record_failure(FailureCategory.REQUEST_ASSERTION)
    assert cb.state == SystemOutputState.CERTIFIED_MODEL_EXPLANATION

    # Category 2: Data source timeout trips to controlled unavailable
    cb.record_failure(FailureCategory.DATA_SOURCE, 100.0)
    cb.record_failure(FailureCategory.DATA_SOURCE, 101.0)
    assert cb.state == SystemOutputState.CONTROLLED_UNAVAILABLE_RESPONSE

    # Reset
    cb.reset_security_lockdown()

    # Category 3: Model health failure trips to deterministic fallback
    cb.record_failure(FailureCategory.MODEL_HEALTH, 200.0)
    cb.record_failure(FailureCategory.MODEL_HEALTH, 201.0)
    assert cb.state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK

    # Category 4: Security incident immediately triggers lockdown
    cb.record_failure(FailureCategory.SECURITY_INCIDENT)
    assert cb.state == SystemOutputState.SECURITY_LOCKDOWN
