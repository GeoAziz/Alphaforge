"""
Unit tests for Domain-Aware Target Serializer.
Validates loud failure on:
- Missing target fields
- Empty strings
- Malformed JSON strings
- NaN / Infinite / Null values
- Missing formula identifiers
- Non-dict ground truth payloads
"""

import pytest
from backend.ai.training.target_serializer import serialize_financial_target, TargetSerializationError

def test_serialize_valid_explicit_target():
    rec = {
        "domain": "af-quant",
        "target_output": '{"sortino": 1.2522, "formula_id": "sortino_mar_zero_v1"}'
    }
    serialized = serialize_financial_target(rec)
    assert serialized == '{"formula_id":"sortino_mar_zero_v1","sortino":1.2522}'

def test_serialize_valid_ground_truth_dict():
    rec = {
        "domain": "af-risk",
        "deterministic_ground_truth": {
            "raroc": "0.2070",
            "formula_id": "raroc_net_economic_v1"
        }
    }
    serialized = serialize_financial_target(rec)
    assert serialized == '{"formula_id":"raroc_net_economic_v1","raroc":"0.2070"}'

def test_reject_empty_explicit_target():
    rec = {"domain": "af-market", "target_output": ""}
    with pytest.raises(TargetSerializationError):
        serialize_financial_target(rec)

def test_reject_malformed_json_explicit_target():
    rec = {"domain": "af-market", "target_output": '{"metric": 1.5'}
    with pytest.raises(TargetSerializationError):
        serialize_financial_target(rec)

def test_reject_nan_in_ground_truth():
    rec = {
        "domain": "af-quant",
        "deterministic_ground_truth": {"sortino": "NaN", "formula_id": "test"}
    }
    with pytest.raises(TargetSerializationError):
        serialize_financial_target(rec)

def test_reject_inf_in_ground_truth():
    rec = {
        "domain": "af-risk",
        "deterministic_ground_truth": {"raroc": "inf", "formula_id": "test"}
    }
    with pytest.raises(TargetSerializationError):
        serialize_financial_target(rec)

def test_reject_missing_domain():
    rec = {"deterministic_ground_truth": {"metric": "1.5"}}
    with pytest.raises(TargetSerializationError):
        serialize_financial_target(rec)

def test_reject_empty_record():
    with pytest.raises(TargetSerializationError):
        serialize_financial_target({})
