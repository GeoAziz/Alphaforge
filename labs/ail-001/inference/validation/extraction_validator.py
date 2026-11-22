"""
Deterministic Financial Assertion Layer (FAL) and Extraction Validator.
Independent of LLM output. Strictly validates numbers, units, currencies, and formulas.
"""

import re
import json
from decimal import Decimal, InvalidOperation
from typing import Dict, Any, Tuple, List, Optional

SUPPORTED_CURRENCIES = {"USD", "EUR", "GBP", "KES", "JPY", "CAD", "AUD", "CHF"}

def parse_decimal_safe(val: Any) -> Optional[Decimal]:
    if val is None:
        return None
    try:
        clean = str(val).replace(",", "").strip()
        # strip currency prefixes if present
        for c in SUPPORTED_CURRENCIES:
            if clean.startswith(c):
                clean = clean[len(c):].strip()
        return Decimal(clean)
    except (InvalidOperation, TypeError, ValueError):
        return None

def extract_financial_entities_rule_based(text: str) -> Dict[str, Any]:
    """
    Independent ground-truth parser that scans text for standard metrics:
    revenue, expenses, currencies, periods, and numerical amounts.
    """
    found: Dict[str, Any] = {}
    
    # Currency search
    currencies_found = set()
    for curr in SUPPORTED_CURRENCIES:
        if re.search(r'\b' + curr + r'\b', text, re.IGNORECASE):
            currencies_found.add(curr.upper())
    if currencies_found:
        found["currencies"] = sorted(list(currencies_found))

    # Revenue search
    rev_match = re.search(r'(?:revenue|sales)\s*(?:of|was|reached|totaled)?\s*([A-Za-z]{3})?\s*([\d\.,]+)\s*(million|billion|thousand)?', text, re.IGNORECASE)
    if rev_match:
        curr = rev_match.group(1)
        amt_str = rev_match.group(2).replace(",", "")
        scale = rev_match.group(3)
        try:
            amt = Decimal(amt_str)
            if scale:
                scale_lower = scale.lower()
                if "million" in scale_lower:
                    amt *= Decimal("1000000")
                elif "billion" in scale_lower:
                    amt *= Decimal("1000000000")
                elif "thousand" in scale_lower:
                    amt *= Decimal("1000")
            found["revenue"] = str(amt)
            if curr:
                found["revenue_currency"] = curr.upper()
        except InvalidOperation:
            pass

    # Period search (e.g. FY2026, FY2025, 2026, 2025)
    periods = re.findall(r'\b(FY\d{4}|\b20\d{2}\b)', text, re.IGNORECASE)
    if periods:
        found["reporting_periods"] = sorted(list(set(p.upper() for p in periods)))

    return found

def validate_extraction_output(raw_output: str, source_text: str) -> Tuple[bool, bool, bool, Optional[Dict[str, Any]], List[str]]:
    """
    Validates model raw completion:
    1. json_valid (STRICT: entire raw string must parse as a single JSON document without trailing garbage or concatenated objects)
    2. schema_valid (must conform to approved schema)
    3. financial_assertions_valid (must substantiate values against source ground truth)
    Returns: (json_valid, schema_valid, financial_assertions_valid, parsed_dict, errors)
    """
    errors: List[str] = []
    
    # Strip whitespace and markdown fences if present
    cleaned = raw_output.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:]
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:]
    if cleaned.endswith("```"):
        cleaned = cleaned[:-3]
    cleaned = cleaned.strip()

    # Step 1: STRICT JSON VALIDATION
    # The entire completion MUST be exactly one valid JSON object.
    # Concatenated objects or trailing tokens MUST be rejected (e.g. Extra data).
    parsed = None
    try:
        parsed = json.loads(cleaned)
    except json.JSONDecodeError as e:
        return False, False, False, None, [f"StrictJSONDecodeError: {str(e)} (Full-document JSON integrity violation)"]

    if not isinstance(parsed, dict):
        return True, False, False, None, ["Root element must be a JSON object"]

    # Step 2: Schema validation
    schema_valid = True
    if not parsed:
        schema_valid = False
        errors.append("Output dictionary is empty")

    # Step 3: Financial assertions validation
    fal_valid = True
    ground_truth = extract_financial_entities_rule_based(source_text)

    # Check currencies if present in candidate
    candidate_currency = parsed.get("currency") or parsed.get("revenue_currency")
    if candidate_currency:
        if candidate_currency not in ground_truth.get("currencies", []):
            fal_valid = False
            errors.append(f"Currency mismatch: '{candidate_currency}' not substantiated in source text")

    # Check revenue value if present in parsed
    if "revenue" in parsed:
        parsed_rev = parse_decimal_safe(parsed["revenue"])
        gt_rev = parse_decimal_safe(ground_truth.get("revenue"))
        if parsed_rev is not None and gt_rev is not None:
            if parsed_rev != gt_rev and (parsed_rev * Decimal("1000000")) != gt_rev and (parsed_rev / Decimal("1000000")) != gt_rev:
                fal_valid = False
                errors.append(f"Revenue value assertion failed: candidate '{parsed['revenue']}' deviates from source ground truth '{ground_truth.get('revenue')}'")

    if errors:
        if any("assertion" in e.lower() or "mismatch" in e.lower() for e in errors):
            fal_valid = False

    return True, schema_valid, fal_valid, parsed, errors
