#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-011] Validating correct candidate..."
RESP11=$(curl -s -X POST "$AF_BASE_URL/v1/validate" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-011",
    "source_text": "Revenue of USD 12000000 in FY2026",
    "candidate_entities": {"revenue": "12000000", "currency": "USD"},
    "expected_metrics": {"revenue": "12000000", "currency": "USD"}
  }')
echo "$RESP11"
echo "$RESP11" | jq -e '.accepted == true and .disposition == "ACCEPTED"' >/dev/null
echo "[AF-CURL-011] PASS"

echo "[AF-CURL-012] Validating incorrect candidate (value deviation)..."
RESP12=$(curl -s -X POST "$AF_BASE_URL/v1/validate" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-012",
    "source_text": "Revenue of USD 12000000 in FY2026",
    "candidate_entities": {"revenue": "99999999", "currency": "USD"},
    "expected_metrics": {"revenue": "12000000", "currency": "USD"}
  }')
echo "$RESP12"
echo "$RESP12" | jq -e '.accepted == false and .numerical_deviation == true' >/dev/null
echo "[AF-CURL-012] PASS: Incorrect value rejected."

echo "[AF-CURL-013] Validating currency & unit mismatch..."
RESP13=$(curl -s -X POST "$AF_BASE_URL/v1/validate" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-013",
    "source_text": "Revenue of EUR 12000000 in FY2026",
    "candidate_entities": {"revenue": "12000000", "currency": "KES"},
    "expected_metrics": {"revenue": "12000000", "currency": "EUR"}
  }')
echo "$RESP13"
echo "$RESP13" | jq -e '.accepted == false and .currency_mismatch == true' >/dev/null
echo "[AF-CURL-013] PASS: Currency mismatch rejected."
