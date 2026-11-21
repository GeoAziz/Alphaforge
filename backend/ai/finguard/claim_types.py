"""
AF-FinGuard Typed Financial Claim Models & Receipts (v1.3 Canonical).
Strictly separates untrusted model emissions from trusted verifier outcomes.
Enforces versioned canonical serialization, decimal strings, and provenance.
"""
from decimal import Decimal
from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

class ExtractedFinancialClaim(BaseModel):
    """UNTRUSTED: Raw financial claim parsed from model emission."""
    claim_id: str
    raw_text_span: str                   # Exact substring extracted from model text
    metric_name: str                     # e.g., "value_at_risk", "sortino_ratio", "raroc", "metric"
    claimed_value: Decimal               # Numerical claim parsed as Decimal
    claimed_unit: str                    # e.g., "USD", "percent", "ratio", "basis_points"
    inferred_derivation: Optional[str] = None # Referenced tool or source
    schema_version: str = "1.0"

class VerifiedFinancialClaim(BaseModel):
    """TRUSTED: Verified outcome calculated strictly by independent quant services with full provenance."""
    claim_id: str
    metric_name: str
    claimed_value: Decimal
    ground_truth_value: Decimal          # Independently queried from quant service
    claimed_unit: str
    expected_unit: str
    absolute_delta: Decimal              # |claimed_value - ground_truth_value|
    relative_delta: Optional[Decimal] = None
    applied_tolerance_abs: Decimal       # Determined by verifier policy
    applied_tolerance_rel: Decimal
    
    # Detailed Evidence Provenance
    evidence_reference: str              # e.g., "db:quant:risk_engine_fixture_9f8a"
    scenario_fixture_id: str             # Frozen scenario ID, e.g. "af-market-val-0001"
    deterministic_engine_version: str    # e.g., "AlphaForge-QuantEngine-v2.4.1"
    input_digest: str                    # SHA-256 of input parameters fed to deterministic engine
    evidence_timestamp: datetime         # Authoritative database/source timestamp
    tolerance_policy_version: str        # e.g., "AF-FinGuard-TolPolicy-v1.3"
    
    is_valid: bool
    rejection_reason: Optional[str] = None

class CertifiedResponseReceipt(BaseModel):
    """
    CERTIFIED RECEIPT: Binds execution and verified claims with HMAC-SHA256 authentication.
    Uses versioned canonical serialization with decimal strings and key identifier.
    """
    receipt_version: str = "AF-Receipt-v1.3"
    receipt_id: str
    request_id: str
    model_release_identifier: str        # e.g., "Qwen/Qwen2.5-7B-Instruct@d80ef74"
    validator_version: str               # "AF-FinGuard-v1.3"
    key_id: str                          # Identifier of the active verifier key, e.g. "af-key-2026-q4"
    timestamp_utc: datetime
    nonce: str                           # Unique single-use UUID for replay protection
    claims: List[VerifiedFinancialClaim]
    all_claims_valid: bool
    evidence_digest: str                 # SHA-256 digest of verified evidence inputs
    hmac_mac: str                        # HMAC-SHA256 authentication code computed over canonical string
