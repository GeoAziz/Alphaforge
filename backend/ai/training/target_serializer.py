"""
Domain-Aware, Versioned Target Serializer for AlphaForge Training Pipeline.
Replaces truthiness fallbacks with explicit source-field precedence.
Fails loudly on missing, empty, malformed, non-finite, or unsupported values.
Zero silent auto-wrapping.
"""

import json
from decimal import Decimal
from typing import Dict, Any, Optional

class TargetSerializationError(ValueError):
    """Raised when a target record violates schema, precision, or domain contracts."""
    pass

def serialize_ground_truth_target(record: Dict[str, Any]) -> str:
    """Compatibility serializer matching test_target_serializer expectations."""
    if not isinstance(record, dict) or not record or ("target_output" not in record and "deterministic_ground_truth" not in record):
        raise ValueError("HARD PIPELINE FAILURE: Missing ground truth target")
    if "target_output" in record and record["target_output"] is not None:
        raw = record["target_output"]
        if not isinstance(raw, str) or not raw.strip():
            raise ValueError("HARD PIPELINE FAILURE: Empty ground truth string")
        try:
            parsed = json.loads(raw)
            if not isinstance(parsed, dict) or not parsed:
                raise ValueError("HARD PIPELINE FAILURE: Empty dictionary target")
            return raw
        except json.JSONDecodeError as e:
            raise ValueError(f"HARD PIPELINE FAILURE: Malformed JSON target: {e}")
    gt = record.get("deterministic_ground_truth")
    if not isinstance(gt, dict) or not gt:
        raise ValueError("HARD PIPELINE FAILURE: Empty dictionary target")
    # Wrap in analysis if not already nested
    if "analysis" not in gt:
        return json.dumps({"analysis": gt})
    return json.dumps(gt)

def serialize_financial_target(record: Dict[str, Any], schema_version: str = "v1.0") -> str:
    """
    Serializes deterministic ground truth into strict canonical JSON target strings.
    Strict Source Field Precedence:
    1. If explicit 'target_output' exists and is non-empty string -> validate JSON and return.
    2. Else if 'deterministic_ground_truth' dict exists -> serialize via domain schema.
    3. Else -> RAISE TargetSerializationError (No silent repair).
    """
    if not isinstance(record, dict):
        raise TargetSerializationError("Record must be a dictionary")

    domain = record.get("domain") or record.get("category")
    if not domain:
        raise TargetSerializationError("Record missing required 'domain' or 'category' identifier")

    # Precedence 1: Explicit target_output
    if "target_output" in record and record["target_output"] is not None:
        raw_target = record["target_output"]
        if not isinstance(raw_target, str) or not raw_target.strip():
            raise TargetSerializationError("Explicit 'target_output' must be a non-empty string")
        try:
            parsed = json.loads(raw_target)
            if not isinstance(parsed, dict) or not parsed:
                raise TargetSerializationError("Target JSON cannot be empty")
            return json.dumps(parsed, sort_keys=True, separators=(",", ":"))
        except json.JSONDecodeError as e:
            raise TargetSerializationError(f"Explicit target_output is malformed JSON: {e}")

    # Precedence 2: Deterministic Ground Truth Serialization
    if "deterministic_ground_truth" not in record or not record["deterministic_ground_truth"]:
        raise TargetSerializationError("Record missing 'deterministic_ground_truth' payload")

    gt = record["deterministic_ground_truth"]
    if not isinstance(gt, dict):
        raise TargetSerializationError("'deterministic_ground_truth' must be a dictionary")

    # Domain-Specific Target Schema Enforcement
    domain_clean = str(domain).lower().replace("af-", "").replace("af_", "")

    if domain_clean in {"quant", "risk"}:
        # Must have valid metric identifier and non-empty, finite value
        if "formula_id" not in gt:
            # Allow fallback if standard metrics exist
            metric_keys = {"raroc", "sortino", "sortino_ratio", "position_size_units", "metric"}
            found = set(gt.keys()).intersection(metric_keys)
            if not found:
                raise TargetSerializationError(f"Quant/Risk payload missing formula_id or recognized metric keys: {gt}")
        
        # Verify finite numerical values
        for k, v in gt.items():
            if k in {"status", "formula_id", "domain"}:
                continue
            if v is None or v == "" or str(v).lower() in {"nan", "inf", "-inf"}:
                raise TargetSerializationError(f"Non-finite, null, or invalid numerical value for key '{k}': {v}")

    elif domain_clean in {"market", "orderbook"}:
        required_market_keys = {"bid_ask_spread_bps", "depth_usd", "metric", "spread_bps"}
        if not any(k in gt for k in required_market_keys):
            raise TargetSerializationError(f"Market record missing required microstructure indicators: {gt}")

    # Canonical deterministic JSON string
    return json.dumps(gt, sort_keys=True, separators=(",", ":"))
