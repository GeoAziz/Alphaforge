from decimal import Decimal
import pytest
from backend.ai.finguard.assertion_layer import FinancialAssertionLayer, ExtractedFinancialClaim

@pytest.fixture
def fal():
    return FinancialAssertionLayer()

def test_unregistered_metric_fails_closed(fal):
    """Proves that any metric not in METRIC_UNITS fails closed immediately."""
    claim = ExtractedFinancialClaim(
        claim_id="c-unreg",
        raw_text_span="",
        metric_name="unregistered_synthetic_metric",
        claimed_value=Decimal("42.0"),
        claimed_unit="ratio"
    )
    res = fal.verify_claims([claim], {"unregistered_synthetic_metric": "42.0"})
    assert len(res) == 1
    assert res[0].is_valid is False
    assert "Unregistered metric" in res[0].rejection_reason

def test_unit_mismatch_fails_closed(fal):
    """Proves that incorrect unit fails closed."""
    claim = ExtractedFinancialClaim(
        claim_id="c-unit",
        raw_text_span="",
        metric_name="var",
        claimed_value=Decimal("5000.00"),
        claimed_unit="EUR" # expected USD
    )
    res = fal.verify_claims([claim], {"var": "5000.00"})
    assert res[0].is_valid is False
    assert "Unit mismatch" in res[0].rejection_reason

def test_metric_absolute_and_relative_tolerances(fal):
    """Tests exact, boundary pass, and boundary failure for registered metrics."""
    gt = {"raroc": "0.1840"}
    
    # Exact
    c_exact = ExtractedFinancialClaim(claim_id="c1", raw_text_span="", metric_name="raroc", claimed_value=Decimal("0.1840"), claimed_unit="ratio")
    assert fal.verify_claims([c_exact], gt)[0].is_valid is True

    # Pass: +1 bps (0.0001)
    c_pass = ExtractedFinancialClaim(claim_id="c2", raw_text_span="", metric_name="raroc", claimed_value=Decimal("0.1841"), claimed_unit="ratio")
    assert fal.verify_claims([c_pass], gt)[0].is_valid is True

    # Fail: +2 bps (0.0002)
    c_fail = ExtractedFinancialClaim(claim_id="c3", raw_text_span="", metric_name="raroc", claimed_value=Decimal("0.1842"), claimed_unit="ratio")
    res_fail = fal.verify_claims([c_fail], gt)[0]
    assert res_fail.is_valid is False
    assert "Tolerance breach" in res_fail.rejection_reason

def test_zero_denominator_boundary(fal):
    """Near-zero ground truth must enforce absolute tolerance strictly."""
    gt_zero = {"sortino_ratio": "0.0000"}
    c_pass = ExtractedFinancialClaim(claim_id="c4", raw_text_span="", metric_name="sortino_ratio", claimed_value=Decimal("0.0001"), claimed_unit="ratio")
    assert fal.verify_claims([c_pass], gt_zero)[0].is_valid is True

    c_fail = ExtractedFinancialClaim(claim_id="c5", raw_text_span="", metric_name="sortino_ratio", claimed_value=Decimal("0.0002"), claimed_unit="ratio")
    assert fal.verify_claims([c_fail], gt_zero)[0].is_valid is False
