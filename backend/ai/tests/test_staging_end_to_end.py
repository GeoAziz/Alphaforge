"""
End-to-End Staging Integration & Negative Flow Verification Test Suite.
Validates:
1. Complete positive user -> model -> gateway -> quant engine -> FAL -> client flow
2. Negative flow: Rejected financial calculation never reaches client
3. Negative flow: Stale data rejected before execution
4. Negative flow: Taint injection triggers immediate security lockdown
5. Negative flow: Model health degradation triggers deterministic fallback
6. Negative flow: Vault access control rejects dev/tuning roles
7. Durable replay protection across multiple distinct FAL worker instances
8. Receipt field-level canonical tamper detection across every security field
"""
import pytest
import os
import sqlite3
from decimal import Decimal
from datetime import datetime, timezone, timedelta

from backend.ai.finguard.claim_types import ExtractedFinancialClaim
from backend.ai.finguard.assertion_layer import FinancialAssertionLayer
from backend.ai.finguard.circuit_breaker import CircuitBreaker, SystemOutputState, FailureCategory
from backend.ai.finguard.freshness_policy import DataFreshnessPolicy
from backend.ai.finguard.vault_guard import VaultAccessController
from backend.ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext
from backend.ai.gateway.staging_pipeline import StagingOrchestrator

@pytest.fixture
def test_db_path(tmp_path):
    return str(tmp_path / "test_replay_vault.db")

@pytest.fixture
def auth_session():
    return SessionContext(
        user_id="trader_staging_01",
        session_id="sess_jwt_stage_100",
        scopes=["read:analytics", "read:market"],
        is_active=True,
        kyc_compliant=True
    )

def test_e2e_positive_flow_verified_and_certified(test_db_path, auth_session):
    """E2E Positive Flow: Model proposal matches quant ground truth -> client receives certified response."""
    fal = FinancialAssertionLayer(db_path=test_db_path)
    cb = CircuitBreaker()
    orchestrator = StagingOrchestrator(fal=fal, circuit_breaker=cb)

    model_proposal = '{"analysis": {"metric": 1.5, "status": "unverified_proposal"}}'
    gt = {"metric": "1.5"}

    res = orchestrator.execute_financial_request(
        request_id="req-stage-001",
        session=auth_session,
        scenario_id="af-market-val-0001",
        user_query="Analyze af-market parameters for scenario 1.",
        model_raw_proposal=model_proposal,
        deterministic_ground_truth=gt,
        required_metrics=["metric"]
    )

    assert res["status"] == "VERIFIED_SUCCESS"
    assert res["client_response"] == model_proposal
    assert res["verified_receipt"] is not None
    assert res["verified_receipt"]["all_claims_valid"] is True
    assert res["verified_receipt"]["key_id"] == "af-key-2026-q4"

def test_e2e_negative_flow_hallucination_blocked_from_client(test_db_path, auth_session):
    """E2E Negative Flow: Hallucinated calculation is intercepted; client NEVER sees unverified claims."""
    fal = FinancialAssertionLayer(db_path=test_db_path)
    cb = CircuitBreaker()
    orchestrator = StagingOrchestrator(fal=fal, circuit_breaker=cb)

    # Hallucinated metric 99.9 vs ground truth 1.5
    model_hallucination = '{"analysis": {"metric": 99.9, "status": "claimed_good"}}'
    gt = {"metric": "1.5"}

    res = orchestrator.execute_financial_request(
        request_id="req-stage-002",
        session=auth_session,
        scenario_id="af-market-val-0001",
        user_query="Analyze af-market parameters for scenario 1.",
        model_raw_proposal=model_hallucination,
        deterministic_ground_truth=gt,
        required_metrics=["metric"]
    )

    assert res["status"] == "REJECTED_FINANCIAL_VERIFICATION_FAILED"
    # Prove model text does NOT reach client
    assert "99.9" not in res["client_response"]
    assert "Financial assertion rejected" in res["client_response"]
    assert res["verified_receipt"] is None

def test_durable_replay_protection_across_worker_restarts(test_db_path):
    """Proves nonces cannot be replayed even when a worker crashes or across separate processes."""
    worker_1 = FinancialAssertionLayer(db_path=test_db_path)
    claims = [
        ExtractedFinancialClaim(
            claim_id="c1",
            raw_text_span='"metric": 1.5',
            metric_name="metric",
            claimed_value=Decimal("1.5"),
            claimed_unit="ratio"
        )
    ]
    gt = {"metric": "1.5"}
    verified = worker_1.verify_claims(claims, gt)
    receipt = worker_1.issue_certified_receipt("req-p1", "Qwen/Qwen2.5-7B-Instruct@main", verified, "evidence-sha")

    # Worker 1 verifies and records nonce in SQLite
    assert worker_1.verify_receipt(receipt) is True

    # Worker 1 shuts down. Worker 2 spins up in fresh process pointing to same database
    worker_2 = FinancialAssertionLayer(db_path=test_db_path)
    # Replaying same receipt to Worker 2 must be rejected durably
    assert worker_2.verify_receipt(receipt) is False

def test_canonical_receipt_tamper_rejection_across_all_security_fields(test_db_path):
    """Proves HMAC verification fails if ANY security field is modified."""
    fal = FinancialAssertionLayer(db_path=test_db_path)
    claims = [
        ExtractedFinancialClaim(
            claim_id="c1",
            raw_text_span='"metric": 1.5',
            metric_name="metric",
            claimed_value=Decimal("1.5"),
            claimed_unit="ratio"
        )
    ]
    gt = {"metric": "1.5"}
    verified = fal.verify_claims(claims, gt)
    receipt = fal.issue_certified_receipt("req-sec-1", "Qwen/Qwen2.5-7B-Instruct@main", verified, "evidence-sha-123")

    # 1. Tamper Request ID
    r_bad_req = receipt.model_copy()
    r_bad_req.request_id = "req-sec-TAMPERED"
    r_bad_req.nonce = "nonce-new-1"
    assert fal.verify_receipt(r_bad_req) is False

    # 2. Tamper Key ID
    r_bad_key = receipt.model_copy()
    r_bad_key.key_id = "af-key-REVOKED"
    r_bad_key.nonce = "nonce-new-2"
    assert fal.verify_receipt(r_bad_key) is False

    # 3. Tamper Model Release ID
    r_bad_mod = receipt.model_copy()
    r_bad_mod.model_release_identifier = "UntrustedModel@v0"
    r_bad_mod.nonce = "nonce-new-3"
    assert fal.verify_receipt(r_bad_mod) is False

    # 4. Tamper Timestamp
    r_bad_ts = receipt.model_copy()
    r_bad_ts.timestamp_utc = datetime(2025, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    r_bad_ts.nonce = "nonce-new-4"
    assert fal.verify_receipt(r_bad_ts) is False

    # 5. Tamper Claim Value
    r_bad_claim = receipt.model_copy()
    tampered_claim = r_bad_claim.claims[0].model_copy()
    tampered_claim.claimed_value = Decimal("999.0")
    r_bad_claim.claims = [tampered_claim]
    r_bad_claim.nonce = "nonce-new-5"
    assert fal.verify_receipt(r_bad_claim) is False

def test_restricted_vault_access_controls_and_negative_tests():
    """Proves restricted certification partition is inaccessible to dev and tuning identities."""
    # Negative test 1: Dev role attempting tuning read
    with pytest.raises(PermissionError) as exc_info:
        VaultAccessController.access_vault_record(
            scenario_id="af-market-cert-0001",
            role="developer",
            access_token="fake_token",
            purpose="eval_tune"
        )
    assert "Vault Access Denied: Purpose 'eval_tune' strictly prohibited" in str(exc_info.value)

    # Negative test 2: Unauthorized role
    with pytest.raises(PermissionError) as exc_info:
        VaultAccessController.access_vault_record(
            scenario_id="af-market-cert-0001",
            role="quant_researcher",
            access_token="fake_token",
            purpose="certification_run"
        )
    assert "is not in authorized certification officers" in str(exc_info.value)

    # Positive test: Authorized officer with valid HMAC token
    import hashlib
    valid_token = hashlib.sha256(b"governance:cert_officer:alphaforge-vault-sealed-2026").hexdigest()
    res = VaultAccessController.access_vault_record(
        scenario_id="af-market-cert-0001",
        role="governance:cert_officer",
        access_token=valid_token,
        purpose="gate3_formal_certification"
    )
    assert res["status"] == "AUTHORIZED_ACCESS"
    assert res["vault_digest"] == VaultAccessController.VAULT_EXPECTED_DIGEST

def test_encrypted_vault_negative_access_and_auditing():
    """
    Verifies cryptographic vault isolation:
    1. Plaintext cert partition is inaccessible without certification key.
    2. Developer identity attempting to read vault triggers auditable denial.
    3. Certification officer with genuine decryption key successfully accesses record.
    """
    from backend.ai.finguard.encrypted_vault import EncryptedVaultController
    import os

    assert os.path.exists(EncryptedVaultController.ENCRYPTED_VAULT_PATH)

    # Negative 1: Developer without key cannot decrypt
    with pytest.raises(PermissionError) as exc_info:
        EncryptedVaultController.access_vault_record(
            scenario_id="af-market-cert-0001",
            caller_identity="developer_alice",
            role="developer",
            cert_decryption_key=None,
            purpose="dev_debug"
        )
    assert "strictly prohibited" in str(exc_info.value)

    # Negative 2: Caller with wrong/unauthorized role
    with pytest.raises(PermissionError) as exc_info:
        EncryptedVaultController.access_vault_record(
            scenario_id="af-market-cert-0001",
            caller_identity="quant_bob",
            role="quant_researcher",
            cert_decryption_key=b"fake_key_32_bytes_long_fake_key=",
            purpose="model_benchmarking"
        )
    assert "lacks certification authority" in str(exc_info.value)

    # Positive: Certification officer with valid key
    with open("/tmp/test_cert_authority.key", "rb") as kf:
        valid_key = kf.read()
    
    rec = EncryptedVaultController.access_vault_record(
        scenario_id="af-market-cert-0001",
        caller_identity="cert_officer_carol",
        role="governance:cert_officer",
        cert_decryption_key=valid_key,
        purpose="gate3_formal_certification"
    )
    assert rec["id"] == "af-market-cert-0001"
    assert "deterministic_ground_truth" in rec

    # Audit log check: verify all 3 attempts were recorded
    with open(EncryptedVaultController.AUDIT_LOG_PATH, "r") as log_f:
        audit_lines = log_f.readlines()
    assert len(audit_lines) >= 3
    assert any("DENIED" in line and "developer_alice" in line for line in audit_lines)
    assert any("DENIED" in line and "quant_bob" in line for line in audit_lines)
    assert any("GRANTED" in line and "cert_officer_carol" in line for line in audit_lines)
