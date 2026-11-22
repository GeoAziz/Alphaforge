"""
Deterministic Financial Derivation Engine & Strict FAL.
Conforms strictly to AF-AIL001-EXTRACTION-ORCHESTRATION-001-FINAL Section 2.3.
- Enforces 28-precision Decimal arithmetic with ROUND_HALF_UP.
- Strictly derives 'revenue_minus_operating_expenses' and forbids 'net_income' labeling.
- Validates period parity and currency alignment.
"""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP, getcontext
from typing import Dict, Any, List, Optional, Tuple
from pydantic import BaseModel, Field

# Set global decimal context precision to 28
getcontext().prec = 28
getcontext().rounding = ROUND_HALF_UP

class DerivationContract(BaseModel):
    formula: str
    input_metrics: List[str]
    classification: str = "DETERMINISTIC_DERIVED_METRIC"
    disclaimer: str

class DerivedMetric(BaseModel):
    metric_id: str
    currency: Optional[str] = None
    normalized_amount: str
    unit_classification: str = "MONETARY_CURRENCY"
    reporting_period: Optional[str] = None
    derivation_contract: DerivationContract
    validation_disposition: str = "VALIDATED"

class FALAssertions(BaseModel):
    currencies_consistent: bool = True
    periods_aligned: bool = True
    conflicts_detected: bool = False
    missing_dependencies: List[str] = []
    details: List[str] = []

def normalize_monetary_amount(raw_scalar: str, scale_multiplier: str) -> str:
    """Computes Decimal(raw_scalar) * Decimal(scale_multiplier) to 2 decimal places."""
    try:
        dec_scalar = Decimal(str(raw_scalar))
        dec_scale = Decimal(str(scale_multiplier))
        product = (dec_scalar * dec_scale).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        return str(product)
    except (InvalidOperation, ValueError, TypeError) as e:
        raise ValueError(f"Failed to normalize amount ({raw_scalar} * {scale_multiplier}): {e}")

def run_financial_assertions(
    extracted_records: List[Dict[str, Any]]
) -> FALAssertions:
    """
    Asserts currency consistency, period alignment, and checks for metric conflicts.
    """
    assertions = FALAssertions()
    currencies = set()
    periods = set()
    seen_metrics = set()

    for rec in extracted_records:
        mid = rec.get("metric_id")
        curr = rec.get("currency")
        per = rec.get("reporting_period")

        if curr:
            currencies.add(curr)
        if per:
            periods.add(per)

        # Check for conflicting extractions for same metric_id in same period
        key = (mid, per)
        if key in seen_metrics:
            assertions.conflicts_detected = True
            assertions.details.append(f"Conflict: Multiple extracted facts for metric '{mid}' in period '{per}'")
        seen_metrics.add(key)

        # Check non-negative sanity for revenue and opex
        norm_val = rec.get("normalized_amount")
        if norm_val and mid in ["revenue", "operating_expenses"]:
            try:
                dec = Decimal(str(norm_val))
                if dec < Decimal("0"):
                    assertions.conflicts_detected = True
                    assertions.details.append(f"Invalid negative figure for '{mid}': {norm_val}")
            except Exception:
                pass

    if len(currencies) > 1:
        assertions.currencies_consistent = False
        assertions.details.append(f"Multiple conflicting currencies detected across records: {list(currencies)}")

    if len(periods) > 1:
        assertions.periods_aligned = False
        assertions.details.append(f"Multiple reporting periods detected: {list(periods)}")

    return assertions

def derive_financial_metrics(
    extracted_records: List[Dict[str, Any]],
    allow_derived: bool = True
) -> Tuple[List[DerivedMetric], FALAssertions]:
    """
    Computes deterministic derived metrics under strict financial semantics.
    BANS labeling 'revenue - operating_expenses' as 'net_income'.
    Labels it 'revenue_minus_operating_expenses'.
    """
    fal_check = run_financial_assertions(extracted_records)
    derived: List[DerivedMetric] = []

    if not allow_derived:
        return derived, fal_check

    # Index records by metric_id and period
    records_by_metric: Dict[str, Dict[str, Any]] = {}
    for r in extracted_records:
        records_by_metric[r["metric_id"]] = r

    # Derivation 1: revenue_minus_operating_expenses
    if "revenue" in records_by_metric and "operating_expenses" in records_by_metric:
        rev_rec = records_by_metric["revenue"]
        opex_rec = records_by_metric["operating_expenses"]

        # Validate currencies match
        rev_curr = rev_rec.get("currency")
        opex_curr = opex_rec.get("currency")
        if rev_curr and opex_curr and rev_curr != opex_curr:
            fal_check.missing_dependencies.append("Currency mismatch between revenue and operating_expenses")
            return derived, fal_check

        # Validate periods match
        rev_per = rev_rec.get("reporting_period")
        opex_per = opex_rec.get("reporting_period")
        if rev_per and opex_per and rev_per != opex_per:
            fal_check.missing_dependencies.append("Period mismatch between revenue and operating_expenses")
            return derived, fal_check

        try:
            rev_dec = Decimal(rev_rec["normalized_amount"])
            opex_dec = Decimal(opex_rec["normalized_amount"])
            diff = (rev_dec - opex_dec).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)

            contract = DerivationContract(
                formula="Decimal(revenue) - Decimal(operating_expenses)",
                input_metrics=["revenue", "operating_expenses"],
                classification="DETERMINISTIC_DERIVED_METRIC",
                disclaimer="Intermediate derived difference. Excludes tax, interest, depreciation, and amortization. Never designated as Net Income."
            )

            derived_record = DerivedMetric(
                metric_id="revenue_minus_operating_expenses",
                currency=rev_curr or opex_curr,
                normalized_amount=str(diff),
                unit_classification="MONETARY_CURRENCY",
                reporting_period=rev_per or opex_per,
                derivation_contract=contract,
                validation_disposition="VALIDATED"
            )
            derived.append(derived_record)

        except (InvalidOperation, KeyError, ValueError) as e:
            fal_check.missing_dependencies.append(f"Derivation calculation failed: {e}")

    return derived, fal_check
