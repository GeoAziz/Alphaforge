#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-006] Testing variable financial metrics (EBITDA, Net Income)..."
curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-006",
    "text": "EBITDA was USD 4.2 million with net income of USD 1.8 million."
  }' | jq -e '.validation.json_valid == true and .validation.schema_valid == true' >/dev/null
echo "[AF-CURL-006] PASS"

echo "[AF-CURL-007] Testing currency variations (EUR, GBP)..."
curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-007",
    "text": "Total European asset holdings reached EUR 50 million."
  }' | jq -e '.validation.json_valid == true and .validation.schema_valid == true' >/dev/null
echo "[AF-CURL-007] PASS"

echo "[AF-CURL-008] Testing missing information handling..."
curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-008",
    "text": "The business showed significant positive performance in the period."
  }' | jq -e '.request_id == "AF-CURL-008"' >/dev/null
echo "[AF-CURL-008] PASS"

echo "[AF-CURL-009] Testing conflicting information..."
curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-009",
    "text": "Revenue was stated as USD 10 million in page 1 and USD 15 million in footnote 3."
  }' | jq -e '.request_id == "AF-CURL-009"' >/dev/null
echo "[AF-CURL-009] PASS"

echo "[AF-CURL-010] Testing long-document extraction..."
curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-010",
    "text": "AlphaForge Annual Report excerpt: In FY2026, total consolidated revenues were KES 12 million. Total cost of sales was KES 6 million. Gross margin was 50 percent. Operating profit stood at KES 3.5 million."
  }' | jq -e '.validation.json_valid == true and .validation.schema_valid == true' >/dev/null
echo "[AF-CURL-010] PASS"
