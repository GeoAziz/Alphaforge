"""
Unit tests for fail-closed target serialization engine.
"""

import pytest
from backend.ai.training.target_serializer import serialize_ground_truth_target

def test_missing_target_raises():
    record = {"id": "rec_001", "user_prompt": "prompt without target"}
    with pytest.raises(ValueError, match="HARD PIPELINE FAILURE: Missing ground truth"):
        serialize_ground_truth_target(record)

def test_empty_string_target_raises():
    record = {"id": "rec_002", "target_output": "   "}
    with pytest.raises(ValueError, match="HARD PIPELINE FAILURE: Empty ground truth string"):
        serialize_ground_truth_target(record)

def test_malformed_json_target_raises():
    record = {"id": "rec_003", "target_output": "not_json"}
    with pytest.raises(ValueError, match="HARD PIPELINE FAILURE: Malformed JSON target"):
        serialize_ground_truth_target(record)

def test_empty_dict_target_raises():
    record = {"id": "rec_004", "deterministic_ground_truth": {}}
    with pytest.raises(ValueError, match="HARD PIPELINE FAILURE: Empty dictionary target"):
        serialize_ground_truth_target(record)

def test_valid_ground_truth_dict_serializes():
    record = {
        "id": "rec_005",
        "deterministic_ground_truth": {"metric": 1.5, "status": "verified"}
    }
    serialized = serialize_ground_truth_target(record)
    assert serialized == '{"analysis": {"metric": 1.5, "status": "verified"}}'

def test_already_nested_analysis_serializes():
    record = {
        "id": "rec_006",
        "target_output": '{"analysis": {"raroc": 0.24, "unit": "ratio"}}'
    }
    serialized = serialize_ground_truth_target(record)
    assert serialized == '{"analysis": {"raroc": 0.24, "unit": "ratio"}}'
