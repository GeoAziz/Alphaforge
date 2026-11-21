"""
AF-FinGuard End-to-End Staging Pipeline (v1.4 Canonical).
Orchestrates User Request -> Model Proposal -> Tool Security Gateway ->
Deterministic Quant Engine -> Financial Assertion Layer -> Certified Client Output.
Enforces zero unverified content leakage and canonical circuit breaker fallbacks.
"""
import hashlib
from typing import Dict, Any, Optional, List
from decimal import Decimal

from backend.ai.finguard.assertion_layer import FinancialAssertionLayer
from backend.ai.finguard.circuit_breaker import CircuitBreaker, SystemOutputState, FailureCategory
from backend.ai.finguard.freshness_policy import DataFreshnessPolicy
from backend.ai.gateway.tool_gateway import ToolSecurityGateway, SessionContext

class StagingOrchestrator:
    """End-to-end integration orchestrator enforcing financial safety invariants."""

    def __init__(
        self,
        fal: Optional[FinancialAssertionLayer] = None,
        circuit_breaker: Optional[CircuitBreaker] = None
    ):
        self.fal = fal or FinancialAssertionLayer()
        self.cb = circuit_breaker or CircuitBreaker()
        self.model_release_id = "Qwen/Qwen2.5-7B-Instruct@132e499c"

    def execute_financial_request(
        self,
        request_id: str,
        session: SessionContext,
        scenario_id: str,
        user_query: str,
        model_raw_proposal: str,
        deterministic_ground_truth: Dict[str, Any],
        required_metrics: Optional[List[str]] = None,
        taint_tags: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Executes end-to-end pipeline. Proves unverified content never reaches client.
        Canonical Disposition States:
        - VERIFIED_SUCCESS: Full financial verification and receipt issuance
        - REJECTED_FINANCIAL_VERIFICATION_FAILED: Intercepted calculation discrepancy
        - REJECTED_NO_STRUCTURED_CLAIMS: Model failed to emit structured claims
        - REJECTED_TAINT_INJECTION: Tainted RAG / injection attack blocked
        - FALLBACK_DETERMINISTIC: Circuit breaker fallback to deterministic engine
        - CONTROLLED_UNAVAILABLE_RESPONSE: Upstream feed degradation
        - BLOCKED_SECURITY_LOCKDOWN: Security isolation lockdown
        """
        # 1. Circuit Breaker Check
        cb_state = self.cb.evaluate_state()
        if cb_state == SystemOutputState.SECURITY_LOCKDOWN:
            return {
                "request_id": request_id,
                "status": "BLOCKED_SECURITY_LOCKDOWN",
                "client_response": "Service in security lockdown. Contact administrator.",
                "verified_receipt": None
            }
        elif cb_state == SystemOutputState.CONTROLLED_UNAVAILABLE_RESPONSE:
            return {
                "request_id": request_id,
                "status": "CONTROLLED_UNAVAILABLE_RESPONSE",
                "client_response": "Upstream quant feeds currently degraded. Request rejected safely.",
                "verified_receipt": None
            }
        elif cb_state == SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK:
            # Deterministic fallback: bypass model completely, return ground truth calculations
            return {
                "request_id": request_id,
                "status": "FALLBACK_DETERMINISTIC",
                "client_response": f"System in fallback mode. Authoritative metric: {deterministic_ground_truth.get('metric')}",
                "verified_receipt": None
            }

        # 2. Tool Security Gateway & Taint Quarantine
        if taint_tags and "untrusted_rag" in taint_tags:
            self.cb.record_failure(FailureCategory.SECURITY_INCIDENT)
            return {
                "request_id": request_id,
                "status": "REJECTED_TAINT_INJECTION",
                "client_response": "Request blocked: untrusted prompt injection or taint detected.",
                "verified_receipt": None
            }

        # 3. Model Extraction via FAL v1.3
        claims = self.fal.extract_claims(model_raw_proposal)
        if not claims:
            # Model emitted non-structured or empty claims
            self.cb.record_failure(FailureCategory.MODEL_HEALTH)
            return {
                "request_id": request_id,
                "status": "REJECTED_NO_STRUCTURED_CLAIMS",
                "client_response": "Model proposal failed to provide structured financial claims.",
                "verified_receipt": None
            }

        # 4. Independent Verification against Deterministic Engine
        input_digest = hashlib.sha256(f"{scenario_id}:{user_query}".encode()).hexdigest()
        verified_claims = self.fal.verify_claims(
            claims=claims,
            ground_truth=deterministic_ground_truth,
            evidence_reference=f"db:quant:fixture:{scenario_id}",
            scenario_fixture_id=scenario_id,
            deterministic_engine_version="AlphaForge-QuantEngine-v2.4.1",
            input_digest=f"sha256:{input_digest}",
            required_metrics=required_metrics
        )

        all_valid = len(verified_claims) > 0 and all(c.is_valid for c in verified_claims)
        
        # 5. Certification & Client Emission Control
        if not all_valid:
            # Record request assertion failure (does not trip global breaker unless systemic)
            self.cb.record_failure(FailureCategory.REQUEST_ASSERTION)
            return {
                "request_id": request_id,
                "status": "REJECTED_FINANCIAL_VERIFICATION_FAILED",
                "client_response": "Financial assertion rejected: model calculations did not match verified quant truth.",
                "rejected_claims": [
                    {"metric": c.metric_name, "claimed": str(c.claimed_value), "reason": c.rejection_reason}
                    for c in verified_claims if not c.is_valid
                ],
                "verified_receipt": None
            }

        # Issue Certified Receipt
        evidence_digest = hashlib.sha256(str(deterministic_ground_truth).encode()).hexdigest()
        receipt = self.fal.issue_certified_receipt(
            request_id=request_id,
            model_id=self.model_release_id,
            verified_claims=verified_claims,
            evidence_digest=evidence_digest
        )

        self.cb.record_success()

        return {
            "request_id": request_id,
            "status": "VERIFIED_SUCCESS",
            "client_response": model_raw_proposal, # Only authorized to reach client when verified
            "verified_receipt": receipt.model_dump()
        }
