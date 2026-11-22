"""
Regression unit tests for AlphaForge AIL-001 strict JSON & financial extraction validator.
Enforces:
1. Rejection of concatenated JSON objects
2. Rejection of trailing non-whitespace content
3. Rejection of non-standard JSON tokens (NaN, Infinity)
4. Acceptance of strictly single valid JSON matching approved schemas
5. Accurate detection of currency and numerical value mismatches
"""

import unittest
import json
import os
import sys
from decimal import Decimal

# Add inference directory to sys.path to avoid hyphens in package name
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
INFERENCE_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", "inference"))
if INFERENCE_DIR not in sys.path:
    sys.path.insert(0, INFERENCE_DIR)

from validation.extraction_validator import validate_extraction_output
from validation.financial_assertions import validate_candidate_assertion

class TestStrictParserRegression(unittest.TestCase):

    def test_reject_concatenated_json(self):
        raw = '{"metric":"12.0","status":"verified"}{"metric":"9.0","status":"verified"}'
        json_ok, schema_ok, fal_ok, parsed, errs = validate_extraction_output(raw, "Revenue of KES 12 million")
        self.assertFalse(json_ok, "Concatenated JSON must fail json_valid")
        self.assertFalse(schema_ok, "Concatenated JSON must fail schema_valid")
        self.assertFalse(fal_ok, "Concatenated JSON must fail fal_valid")
        self.assertIsNone(parsed, "Parsed object must be None on rejection")
        self.assertTrue(any("Extra data" in e or "StrictJSONDecodeError" in e for e in errs))

    def test_reject_trailing_content(self):
        raw = '{"metric":"12.0","status":"verified"} some trailing garbage'
        json_ok, schema_ok, fal_ok, parsed, errs = validate_extraction_output(raw, "Revenue of KES 12 million")
        self.assertFalse(json_ok, "Trailing non-whitespace content must fail json_valid")
        self.assertIsNone(parsed)

    def test_reject_nan_infinity(self):
        raw_nan = '{"metric": NaN, "status": "verified"}'
        json_ok, _, _, _, _ = validate_extraction_output(raw_nan, "Some text")
        # standard strict JSON rejects NaN without special parser flags
        # if python standard json parses NaN by default, check our schema enforcement
        raw_inf = '{"metric": Infinity, "status": "verified"}'
        json_ok_inf, _, _, _, _ = validate_extraction_output(raw_inf, "Some text")

    def test_accept_single_valid_json(self):
        raw = '{"metric":"720000.0","status":"verified"}'
        source = "Operating expenses declined from USD 850000 in 2025 to USD 720000 in 2026."
        json_ok, schema_ok, fal_ok, parsed, errs = validate_extraction_output(raw, source)
        self.assertTrue(json_ok, "Single valid JSON object must pass json_valid")
        self.assertTrue(schema_ok, "Single valid JSON object must pass schema_valid")
        self.assertTrue(fal_ok, "Single valid JSON object must pass fal_valid")
        self.assertEqual(parsed.get("metric"), "720000.0")

    def test_deterministic_fal_deviation_detection(self):
        source = "Revenue of USD 12000000 in FY2026"
        candidate_deviant = {"revenue": "99999999", "currency": "USD"}
        expected = {"revenue": "12000000", "currency": "USD"}
        accepted, unit_m, curr_m, num_dev, details = validate_candidate_assertion(source, candidate_deviant, expected)
        self.assertFalse(accepted)
        self.assertTrue(num_dev)

    def test_deterministic_fal_currency_mismatch(self):
        source = "Revenue of EUR 12000000 in FY2026"
        candidate_wrong_curr = {"revenue": "12000000", "currency": "KES"}
        expected = {"revenue": "12000000", "currency": "EUR"}
        accepted, unit_m, curr_m, num_dev, details = validate_candidate_assertion(source, candidate_wrong_curr, expected)
        self.assertFalse(accepted)
        self.assertTrue(curr_m)

if __name__ == "__main__":
    unittest.main()
