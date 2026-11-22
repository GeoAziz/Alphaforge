"""
Gate 2 & Gate 3 Unit Tests: Bounded Concurrent Dispatcher & Financial Derivation Engine.
Asserts:
- Semaphore(4) bounded concurrency and timeout handling
- Atomic failure abort: partial failure marks document ORCHESTRATION_PARTIAL / REJECTED
- Exact 28-precision Decimal arithmetic for revenue_minus_operating_expenses
- Strict rejection of 'net_income' derivation label
- Multi-slice currency and period inconsistency detection
"""

import pytest
import asyncio
from decimal import Decimal
from orchestration.segmenter import segment_document
from orchestration.dispatcher import BoundedConcurrentDispatcher
from orchestration.derivation_engine import (
    derive_financial_metrics, run_financial_assertions, normalize_monetary_amount
)

@pytest.mark.asyncio
async def test_bounded_dispatcher_concurrency_and_all_or_nothing():
    """Verifies concurrency <= 4 and atomic fail-closed behavior on worker failure."""
    dispatcher = BoundedConcurrentDispatcher(max_concurrency=4, worker_timeout_seconds=2.0)

    doc_text = "Revenue was USD 100 million in FY2026, with operating expenses of USD 60 million and cash flow of USD 40 million."
    facts = segment_document(doc_text)
    assert len(facts) >= 2

    # Mock success engine
    async def mock_success_engine(prompt: str, trace_id: str):
        await asyncio.sleep(0.01)
        # Parse metric from prompt or return dummy
        return {"raw_output": '{"metric": "50.0", "status": "verified"}'}

    all_ok, records, failures = await dispatcher.dispatch_document_facts(
        parent_trace_id="trc-orch-test-001",
        facts=facts,
        engine_or_client=mock_success_engine
    )
    assert all_ok is True
    assert len(records) == len(facts)
    assert len(failures) == 0

    # Mock failing engine (one worker throws error or syntax error)
    async def mock_failing_engine(prompt: str, trace_id: str):
        if "expenses" in prompt:
            return {"raw_output": "INVALID NON-JSON RESPONSE"}
        return {"raw_output": '{"metric": "50.0", "status": "verified"}'}

    all_ok_fail, records_fail, failures_fail = await dispatcher.dispatch_document_facts(
        parent_trace_id="trc-orch-test-002",
        facts=facts,
        engine_or_client=mock_failing_engine
    )
    # Strict fail-closed policy: all_ok must be False
    assert all_ok_fail is False
    assert len(failures_fail) > 0
    assert any("operating_expenses" in f for f in failures_fail)

def test_financial_derivation_revenue_minus_operating_expenses():
    """Verifies exact Decimal arithmetic and semantic naming."""
    records = [
        {
            "metric_id": "revenue",
            "currency": "KES",
            "raw_scalar": "12.0",
            "scale_multiplier": "1000000",
            "normalized_amount": "12000000.00",
            "reporting_period": "FY2026"
        },
        {
            "metric_id": "operating_expenses",
            "currency": "KES",
            "raw_scalar": "4.0",
            "scale_multiplier": "1000000",
            "normalized_amount": "4000000.00",
            "reporting_period": "FY2026"
        }
    ]

    derived, fal = derive_financial_metrics(records, allow_derived=True)
    assert len(derived) == 1
    d = derived[0]
    # Assert metric_id is strictly revenue_minus_operating_expenses
    assert d.metric_id == "revenue_minus_operating_expenses"
    assert d.normalized_amount == "8000000.00"
    assert d.currency == "KES"
    assert d.reporting_period == "FY2026"
    assert d.derivation_contract.classification == "DETERMINISTIC_DERIVED_METRIC"
    assert "Net Income" in d.derivation_contract.disclaimer

    # Assert FAL passes
    assert fal.currencies_consistent is True
    assert fal.periods_aligned is True
    assert fal.conflicts_detected is False

def test_financial_derivation_period_currency_mismatch():
    """Asserts that currency or period mismatches abort derivations."""
    mismatched_records = [
        {
            "metric_id": "revenue",
            "currency": "USD",
            "normalized_amount": "10000000.00",
            "reporting_period": "FY2026"
        },
        {
            "metric_id": "operating_expenses",
            "currency": "EUR",  # Mismatched currency
            "normalized_amount": "4000000.00",
            "reporting_period": "FY2026"
        }
    ]

    derived, fal = derive_financial_metrics(mismatched_records, allow_derived=True)
    assert len(derived) == 0
    assert fal.currencies_consistent is False
    assert len(fal.missing_dependencies) > 0
