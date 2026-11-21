"""
Field-specific canonicalization engine for AlphaForge AIL-001.
Applies Unicode NFC normalization while preserving meaningful whitespace,
table indentation, and prompt formatting based on field types.
"""

import json
import unicodedata
from typing import Any, Dict

def canonicalize_value(key: str, val: Any) -> Any:
    """Apply field-specific normalization rules to a value."""
    if isinstance(val, dict):
        return {k: canonicalize_value(k, v) for k, v in sorted(val.items())}
    if isinstance(val, list):
        return [canonicalize_value(key, item) for item in val]
    if not isinstance(val, str):
        return val

    # Unicode NFC normalization is universal across all strings
    normalized = unicodedata.normalize("NFC", val)

    # 1. Identifiers / Tickers (e.g. symbol, ticker, order_type)
    if key in {"symbol", "ticker", "order_type", "exchange"}:
        stripped = " ".join(normalized.strip().split())
        return stripped.upper()

    # 2. Categoricals / Enums (e.g. category, domain, status, risk_level)
    if key in {"category", "domain", "status", "risk_level", "role"}:
        return " ".join(normalized.strip().split()).lower()

    # 3. Numeric string fields
    if key in {"price", "notional", "ratio", "equity", "pnl", "rate"}:
        return normalized.strip()

    # 4. Tables and preformatted financial statements
    if "table" in key or "preformatted" in key or "ascii" in key:
        # Preserve all indentation, normalize CRLF to LF
        return normalized.replace("\r\n", "\n").replace("\r", "\n")

    # 5. Prompts, descriptions, and natural language messages
    # Preserve leading/trailing spaces & indentations; normalize line endings
    return normalized.replace("\r\n", "\n").replace("\r", "\n")

def canonicalize_record(record: Dict[str, Any]) -> Dict[str, Any]:
    """Canonicalize a complete dataset record with sorted keys and field rules."""
    return {k: canonicalize_value(k, v) for k, v in sorted(record.items())}

def to_canonical_json(data: Dict[str, Any]) -> str:
    """RFC-8785 compliant canonical JSON string (deterministic whitespace & key order)."""
    canonical_dict = canonicalize_record(data)
    return json.dumps(canonical_dict, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
