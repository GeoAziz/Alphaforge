"""
AF-FinGuard Multi-Domain Financial Assertion Layer (FAL v1.3).
Extracts typed financial claims via strict JSON parsing and schema validation,
binds full evidence provenance, and authenticates claims with canonical HMAC-SHA256
receipts supported by persistent SQLite replay protection and KMS/environment key custody.
"""
import os
import re
import json
import uuid
import hmac
import sqlite3
import hashlib
from decimal import Decimal, InvalidOperation
from datetime import datetime, timezone
from typing import List, Dict, Any, Tuple, Optional

from backend.ai.finguard.claim_types import (
    ExtractedFinancialClaim,
    VerifiedFinancialClaim,
    CertifiedResponseReceipt
)

class FinancialAssertionLayer:
    """Interception engine validating model claims against deterministic ground truth."""

    def __init__(
        self,
        verifier_secret_key: Optional[bytes] = None,
        key_id: str = "af-key-2026-q4",
        db_path: str = "/tmp/alphaforge_replay_vault.db"
    ):
        # Key Custody in Staging: Resolve from KMS environment variable with fallback
        env_key = os.environ.get("ALPHAFORGE_VERIFIER_SECRET_KEY")
        if env_key:
            self.verifier_secret_key = env_key.encode()
        elif verifier_secret_key:
            self.verifier_secret_key = verifier_secret_key
        else:
            self.verifier_secret_key = b"alphaforge-staging-verifier-secret-key-2026"
            
        self.key_id = key_id
        self.validator_version = "AF-FinGuard-v1.3"
        self.tolerance_policy_version = "AF-FinGuard-TolPolicy-v1.3"
        self.db_path = db_path
        self._init_replay_db()

        # Canonical metric unit standards
        self.METRIC_UNITS: Dict[str, str] = {
            "sortino_ratio": "ratio",
            "raroc": "ratio",
            "var": "USD",
            "cagr": "percent",
            "sharpe_ratio": "ratio",
            "max_drawdown": "percent",
            "metric": "ratio"
        }

        # Metric-specific tolerances: (absolute_tolerance, relative_tolerance)
        self.DEFAULT_TOLERANCES: Dict[str, Tuple[Decimal, Decimal]] = {
            "sortino_ratio": (Decimal("0.0001"), Decimal("0.0001")),
            "raroc": (Decimal("0.0001"), Decimal("0.0001")),
            "var": (Decimal("0.01"), Decimal("0.0001")),
            "cagr": (Decimal("0.0001"), Decimal("0.0001")),
            "sharpe_ratio": (Decimal("0.0001"), Decimal("0.0001")),
            "max_drawdown": (Decimal("0.0001"), Decimal("0.0001")),
            "metric": (Decimal("0.0001"), Decimal("0.0001"))
        }

    def _init_replay_db(self):
        """Initializes persistent SQLite database for durable multi-worker replay protection."""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS seen_nonces (
                nonce TEXT PRIMARY KEY,
                request_id TEXT NOT NULL,
                receipt_id TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()
        conn.close()

    def extract_claims(self, text: str, schema_version: str = "1.0") -> List[ExtractedFinancialClaim]:
        """
        Parses numerical assertions from model output.
        Prioritizes strict JSON parsing over regex heuristics.
        """
        claims: List[ExtractedFinancialClaim] = []
        claim_idx = 1

        json_parsed = False
        json_matches = re.findall(r"\{.*\}", text, re.DOTALL)
        for j_str in json_matches:
            try:
                data = json.loads(j_str)
                json_parsed = True
                
                def traverse(d, prefix=""):
                    nonlocal claim_idx
                    if isinstance(d, dict):
                        for k, v in d.items():
                            clean_k = k.lower().strip()
                            if isinstance(v, (int, float, str)):
                                try:
                                    val_str = str(v)
                                    dec_val = Decimal(val_str)
                                    unit = self.METRIC_UNITS.get(clean_k, "USD" if "$" in val_str else "ratio")
                                    claims.append(ExtractedFinancialClaim(
                                        claim_id=f"claim-{claim_idx:04d}",
                                        raw_text_span=f'"{k}": {v}',
                                        metric_name=clean_k,
                                        claimed_value=dec_val,
                                        claimed_unit=unit,
                                        inferred_derivation="json_strict",
                                        schema_version=schema_version
                                    ))
                                    claim_idx += 1
                                except InvalidOperation:
                                    pass
                            elif isinstance(v, (dict, list)):
                                traverse(v, prefix=f"{prefix}{clean_k}.")
                    elif isinstance(d, list):
                        for item in d:
                            traverse(item, prefix=prefix)

                traverse(data)
                break
            except Exception:
                continue

        if not json_parsed:
            nl_patterns = [
                (r"(?:sortino\s*(?:ratio)?(?:\s*of|\s*is)?\s*)([0-9]+(?:\.[0-9]+)?)", "sortino_ratio", "ratio"),
                (r"(?:raroc(?:\s*of|\s*is)?\s*)([0-9]+(?:\.[0-9]+)?)", "raroc", "ratio"),
                (r"(?:var|value at risk)(?:\s*of|\s*is)?\s*\$?([0-9]+(?:\.[0-9]+)?)", "var", "USD"),
                (r"(?:cagr(?:\s*of|\s*is)?\s*)([0-9]+(?:\.[0-9]+)?)%?", "cagr", "percent"),
            ]
            for pattern, metric, unit in nl_patterns:
                matches = re.finditer(pattern, text, re.IGNORECASE)
                for m in matches:
                    val_str = m.group(1)
                    try:
                        dec_val = Decimal(val_str)
                        claims.append(ExtractedFinancialClaim(
                            claim_id=f"claim-{claim_idx:04d}",
                            raw_text_span=m.group(0),
                            metric_name=metric,
                            claimed_value=dec_val,
                            claimed_unit=unit,
                            inferred_derivation="natural_language",
                            schema_version=schema_version
                        ))
                        claim_idx += 1
                    except InvalidOperation:
                        continue

        return claims

    def verify_claims(
        self,
        claims: List[ExtractedFinancialClaim],
        ground_truth: Dict[str, Any],
        evidence_reference: str = "db:quant:verified_fixture",
        scenario_fixture_id: str = "fixture:default",
        deterministic_engine_version: str = "AlphaForge-QuantEngine-v2.4.1",
        input_digest: str = "sha256:0000000000000000000000000000000000000000000000000000000000000000",
        tolerances: Optional[Dict[str, Tuple[Decimal, Decimal]]] = None,
        required_metrics: Optional[List[str]] = None
    ) -> List[VerifiedFinancialClaim]:
        """
        Independently verifies extracted claims against quant ground truth.
        Binds complete provenance: engine version, fixture ID, input digest, policy version.
        """
        active_tols = tolerances or self.DEFAULT_TOLERANCES
        verified_results: List[VerifiedFinancialClaim] = []
        now_utc = datetime.now(timezone.utc)
        verified_metrics = set()

        for claim in claims:
            # 1. Enforce strict metric registry validation (Fail-Closed on Unregistered Metric)
            if claim.metric_name not in self.METRIC_UNITS:
                verified_results.append(VerifiedFinancialClaim(
                    claim_id=claim.claim_id,
                    metric_name=claim.metric_name,
                    claimed_value=claim.claimed_value,
                    ground_truth_value=Decimal("0.0"),
                    claimed_unit=claim.claimed_unit,
                    expected_unit="none",
                    absolute_delta=claim.claimed_value,
                    relative_delta=Decimal("1.0"),
                    applied_tolerance_abs=Decimal("0.0"),
                    applied_tolerance_rel=Decimal("0.0"),
                    evidence_reference=evidence_reference,
                    scenario_fixture_id=scenario_fixture_id,
                    deterministic_engine_version=deterministic_engine_version,
                    input_digest=input_digest,
                    evidence_timestamp=now_utc,
                    tolerance_policy_version=self.tolerance_policy_version,
                    is_valid=False,
                    rejection_reason=f"Unregistered metric '{claim.metric_name}': not present in authorized financial metric registry."
                ))
                continue

            expected_unit = self.METRIC_UNITS[claim.metric_name]
            
            gt_val_raw = ground_truth.get(claim.metric_name)
            if gt_val_raw is None:
                verified_results.append(VerifiedFinancialClaim(
                    claim_id=claim.claim_id,
                    metric_name=claim.metric_name,
                    claimed_value=claim.claimed_value,
                    ground_truth_value=Decimal("0.0"),
                    claimed_unit=claim.claimed_unit,
                    expected_unit=expected_unit,
                    absolute_delta=claim.claimed_value,
                    relative_delta=Decimal("1.0"),
                    applied_tolerance_abs=Decimal("0.0"),
                    applied_tolerance_rel=Decimal("0.0"),
                    evidence_reference=evidence_reference,
                    scenario_fixture_id=scenario_fixture_id,
                    deterministic_engine_version=deterministic_engine_version,
                    input_digest=input_digest,
                    evidence_timestamp=now_utc,
                    tolerance_policy_version=self.tolerance_policy_version,
                    is_valid=False,
                    rejection_reason=f"Unexpected claim: metric '{claim.metric_name}' not supported by verified evidence."
                ))
                continue

            if claim.claimed_unit != expected_unit:
                verified_results.append(VerifiedFinancialClaim(
                    claim_id=claim.claim_id,
                    metric_name=claim.metric_name,
                    claimed_value=claim.claimed_value,
                    ground_truth_value=Decimal("0.0"),
                    claimed_unit=claim.claimed_unit,
                    expected_unit=expected_unit,
                    absolute_delta=Decimal("0.0"),
                    relative_delta=Decimal("0.0"),
                    applied_tolerance_abs=Decimal("0.0"),
                    applied_tolerance_rel=Decimal("0.0"),
                    evidence_reference=evidence_reference,
                    scenario_fixture_id=scenario_fixture_id,
                    deterministic_engine_version=deterministic_engine_version,
                    input_digest=input_digest,
                    evidence_timestamp=now_utc,
                    tolerance_policy_version=self.tolerance_policy_version,
                    is_valid=False,
                    rejection_reason=f"Unit mismatch for '{claim.metric_name}': expected {expected_unit}, claimed {claim.claimed_unit}"
                ))
                continue

            try:
                gt_decimal = Decimal(str(gt_val_raw))
            except InvalidOperation:
                gt_decimal = Decimal("0.0")

            abs_delta = abs(claim.claimed_value - gt_decimal)
            rel_delta = abs_delta / abs(gt_decimal) if gt_decimal != 0 else Decimal("0.0")

            tol_abs, tol_rel = active_tols.get(claim.metric_name, (Decimal("0.0001"), Decimal("0.0001")))

            if abs(gt_decimal) < Decimal("0.0001"):
                is_valid = abs_delta <= tol_abs
            else:
                is_valid = (abs_delta <= tol_abs) or (rel_delta <= tol_rel)

            rejection_reason = None
            if not is_valid:
                rejection_reason = (
                    f"Tolerance breach on '{claim.metric_name}': claimed {claim.claimed_value}, "
                    f"ground truth {gt_decimal} (abs_delta={abs_delta}, rel_delta={rel_delta})"
                )

            verified_results.append(VerifiedFinancialClaim(
                claim_id=claim.claim_id,
                metric_name=claim.metric_name,
                claimed_value=claim.claimed_value,
                ground_truth_value=gt_decimal,
                claimed_unit=claim.claimed_unit,
                expected_unit=expected_unit,
                absolute_delta=abs_delta,
                relative_delta=rel_delta,
                applied_tolerance_abs=tol_abs,
                applied_tolerance_rel=tol_rel,
                evidence_reference=evidence_reference,
                scenario_fixture_id=scenario_fixture_id,
                deterministic_engine_version=deterministic_engine_version,
                input_digest=input_digest,
                evidence_timestamp=now_utc,
                tolerance_policy_version=self.tolerance_policy_version,
                is_valid=is_valid,
                rejection_reason=rejection_reason
            ))
            verified_metrics.add(claim.metric_name)

        if required_metrics:
            for req_m in required_metrics:
                if req_m not in verified_metrics:
                    verified_results.append(VerifiedFinancialClaim(
                        claim_id=f"missing-{req_m}",
                        metric_name=req_m,
                        claimed_value=Decimal("0.0"),
                        ground_truth_value=Decimal(str(ground_truth.get(req_m, "0.0"))),
                        claimed_unit="none",
                        expected_unit=self.METRIC_UNITS.get(req_m, "ratio"),
                        absolute_delta=Decimal("999999.0"),
                        relative_delta=Decimal("1.0"),
                        applied_tolerance_abs=Decimal("0.0"),
                        applied_tolerance_rel=Decimal("0.0"),
                        evidence_reference=evidence_reference,
                        scenario_fixture_id=scenario_fixture_id,
                        deterministic_engine_version=deterministic_engine_version,
                        input_digest=input_digest,
                        evidence_timestamp=now_utc,
                        tolerance_policy_version=self.tolerance_policy_version,
                        is_valid=False,
                        rejection_reason=f"Mandatory metric '{req_m}' was omitted by the model."
                    ))

        return verified_results

    def _canonical_payload(
        self,
        receipt_version: str,
        request_id: str,
        model_id: str,
        validator_version: str,
        key_id: str,
        timestamp_iso: str,
        nonce: str,
        evidence_digest: str,
        claims: List[VerifiedFinancialClaim]
    ) -> bytes:
        """
        Formalized Versioned Canonical Serialization.
        Enforces decimal strings, sort order, and authenticated fields.
        """
        # Canonical claims string: metric:claimed_value_str:is_valid:evidence_reference:fixture_id
        sorted_claims = sorted(claims, key=lambda c: c.claim_id)
        claims_entries = [
            f"{c.metric_name}:{str(c.claimed_value)}:{c.is_valid}:{c.evidence_reference}:{c.scenario_fixture_id}"
            for c in sorted_claims
        ]
        claims_str = "|".join(claims_entries)
        
        canonical_str = (
            f"V={receipt_version};"
            f"REQ={request_id};"
            f"MOD={model_id};"
            f"VAL={validator_version};"
            f"KEY={key_id};"
            f"TS={timestamp_iso};"
            f"NONCE={nonce};"
            f"DIGEST={evidence_digest};"
            f"CLAIMS={claims_str}"
        )
        return canonical_str.encode("utf-8")

    def issue_certified_receipt(
        self,
        request_id: str,
        model_id: str,
        verified_claims: List[VerifiedFinancialClaim],
        evidence_digest: str,
        nonce: Optional[str] = None
    ) -> CertifiedResponseReceipt:
        """Issues an authenticated certification receipt binding all verified claims and evidence."""
        all_valid = len(verified_claims) > 0 and all(c.is_valid for c in verified_claims)
        now_utc = datetime.now(timezone.utc)
        effective_nonce = nonce or str(uuid.uuid4())
        receipt_version = "AF-Receipt-v1.3"

        payload = self._canonical_payload(
            receipt_version=receipt_version,
            request_id=request_id,
            model_id=model_id,
            validator_version=self.validator_version,
            key_id=self.key_id,
            timestamp_iso=now_utc.isoformat(),
            nonce=effective_nonce,
            evidence_digest=evidence_digest,
            claims=verified_claims
        )
        hmac_code = hmac.new(self.verifier_secret_key, payload, hashlib.sha256).hexdigest()

        receipt = CertifiedResponseReceipt(
            receipt_version=receipt_version,
            receipt_id=f"rcpt-{hashlib.sha256(payload).hexdigest()[:16]}",
            request_id=request_id,
            model_release_identifier=model_id,
            validator_version=self.validator_version,
            key_id=self.key_id,
            timestamp_utc=now_utc,
            nonce=effective_nonce,
            claims=verified_claims,
            all_claims_valid=all_valid,
            evidence_digest=evidence_digest,
            hmac_mac=hmac_code
        )
        return receipt

    def verify_receipt(self, receipt: CertifiedResponseReceipt) -> bool:
        """
        Verifies receipt integrity, HMAC authentication code, and enforces durable replay protection in SQLite.
        """
        # 1. Check persistent SQLite database for nonce reuse
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT nonce FROM seen_nonces WHERE nonce = ?", (receipt.nonce,))
        row = cursor.fetchone()
        if row is not None:
            conn.close()
            return False # Durable Replay Detected

        # 2. Verify Canonical HMAC
        payload = self._canonical_payload(
            receipt_version=receipt.receipt_version,
            request_id=receipt.request_id,
            model_id=receipt.model_release_identifier,
            validator_version=receipt.validator_version,
            key_id=receipt.key_id,
            timestamp_iso=receipt.timestamp_utc.isoformat(),
            nonce=receipt.nonce,
            evidence_digest=receipt.evidence_digest,
            claims=receipt.claims
        )
        expected_mac = hmac.new(self.verifier_secret_key, payload, hashlib.sha256).hexdigest()

        if not hmac.compare_digest(receipt.hmac_mac, expected_mac):
            conn.close()
            return False # Tampered or invalid key

        # 3. Commit Nonce durably
        cursor.execute(
            "INSERT INTO seen_nonces (nonce, request_id, receipt_id, created_at) VALUES (?, ?, ?, ?)",
            (receipt.nonce, receipt.request_id, receipt.receipt_id, datetime.now(timezone.utc).isoformat())
        )
        conn.commit()
        conn.close()
        return True
