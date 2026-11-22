"""
Independent financial assertions and candidate validation endpoints.
Enforces strict mathematical, currency, and unit bounds.
"""

from decimal import Decimal, InvalidOperation
from typing import Dict, Any, List, Tuple
from validation.extraction_validator import parse_decimal_safe, SUPPORTED_CURRENCIES

def validate_candidate_assertion(
    source_text: str,
    candidate: Dict[str, Any],
    expected: Dict[str, Any] = None
) -> Tuple[bool, bool, bool, bool, List[str]]:
    """
    Evaluates candidate assertions against source text and expected reference.
    Returns: (accepted, unit_mismatch, currency_mismatch, numerical_deviation, details)
    """
    details = []
    unit_mismatch = False
    currency_mismatch = False
    numerical_deviation = False

    # 1. Currency validation
    if "currency" in candidate:
        curr = str(candidate["currency"]).upper()
        if curr not in SUPPORTED_CURRENCIES:
            currency_mismatch = True
            details.append(f"Unsupported currency: {curr}")
        if expected and "currency" in expected:
            if curr != str(expected["currency"]).upper():
                currency_mismatch = True
                details.append(f"Currency mismatch: expected {expected['currency']}, got {curr}")
        elif curr not in source_text.upper():
            currency_mismatch = True
            details.append(f"Currency {curr} not found in source text")

    # 2. Unit validation
    if "unit" in candidate:
        unit = str(candidate["unit"]).lower()
        if expected and "unit" in expected:
            if unit != str(expected["unit"]).lower():
                unit_mismatch = True
                details.append(f"Unit mismatch: expected {expected['unit']}, got {unit}")

    # 3. Numerical assertion validation
    for key in ["revenue", "expenses", "raroc", "sortino", "metric", "amount"]:
        if key in candidate and expected and key in expected:
            c_val = parse_decimal_safe(candidate[key])
            e_val = parse_decimal_safe(expected[key])
            if c_val is not None and e_val is not None:
                if c_val != e_val:
                    numerical_deviation = True
                    details.append(f"Numerical deviation on {key}: candidate {c_val} != expected {e_val}")

    accepted = not (unit_mismatch or currency_mismatch or numerical_deviation)
    if not details and accepted:
        details.append("Candidate passed all deterministic financial assertions.")

    return accepted, unit_mismatch, currency_mismatch, numerical_deviation, details
