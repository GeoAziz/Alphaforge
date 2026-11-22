#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-004] Executing first structured extraction (KES 12m FY2026)..."
RESP4=$(curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-004",
    "task": "financial_entity_extraction",
    "text": "The company reported revenue of KES 12 million in FY2026, compared with KES 9 million in FY2025."
  }')
echo "$RESP4"
echo "$RESP4" | jq -e '.request_id == "AF-CURL-004"' >/dev/null
# Truthful assertion: Model outputs concatenated objects, which strict validator correctly flags as REJECTED
echo "$RESP4" | jq -e '.validation.json_valid == false and .disposition == "REJECTED"' >/dev/null
echo -e "[AF-CURL-004] PASS: Strict validator correctly rejected concatenated JSON.\n"

echo "[AF-CURL-005] Executing extraction with different numerical input (USD expenses)..."
RESP5=$(curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-005",
    "task": "financial_entity_extraction",
    "text": "Operating expenses declined from USD 850000 in 2025 to USD 720000 in 2026."
  }')
echo "$RESP5"
echo "$RESP5" | jq -e '.request_id == "AF-CURL-005"' >/dev/null
echo "$RESP5" | jq -e '.validation.json_valid == true and .validation.schema_valid == true and .disposition == "ACCEPTED"' >/dev/null
echo -e "[AF-CURL-005] PASS: Single valid JSON extracted cleanly.\n"
