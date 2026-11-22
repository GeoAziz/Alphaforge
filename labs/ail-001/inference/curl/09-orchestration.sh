#!/usr/bin/env bash
set -euo pipefail

# AF-CURL-009: Verification of /v1/orchestrate Deterministic Multi-Metric Extraction
# Tests:
# 1. Unauthenticated rejection (401)
# 2. Multi-metric extraction & provenance tracking (KES 12m revenue, KES 4m opex)
# 3. Exact deterministic derivation (revenue_minus_operating_expenses = KES 8m)
# 4. Strict FAL assertions (currencies consistent, periods aligned)
# 5. Non-financial text rejection (ORCHESTRATION_REJECTED)

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "=========================================================================="
echo "AlphaForge AIL-001 — /v1/orchestrate API Acceptance Verification"
echo "Target Endpoint: $AF_BASE_URL"
echo "=========================================================================="

echo -e "\n[AF-ORCH-CURL-001] Checking unauthenticated rejection (/v1/orchestrate)..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$AF_BASE_URL/v1/orchestrate" \
  -H "Content-Type: application/json" \
  -d '{"orchestration_id": "TEST-UNAUTH", "document_text": "Revenue USD 10 million in FY2026."}')
if [ "$HTTP_CODE" -eq 401 ]; then
  echo "PASS: Unauthenticated request rejected with HTTP 401."
else
  echo "FAIL: Expected HTTP 401, got $HTTP_CODE"
  exit 1
fi

echo -e "\n[AF-ORCH-CURL-002] Executing Multi-Metric Extraction Orchestration..."
ORCH_RESP=$(curl -s -X POST "$AF_BASE_URL/v1/orchestrate" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orchestration_id": "AF-CURL-ORCH-001",
    "document_text": "The company reported revenue of KES 12 million in FY2026, with operating expenses of KES 4 million.",
    "document_metadata": {
      "source_id": "AF-CORP-DISCLOSURE-2026"
    },
    "requested_metrics": ["revenue", "operating_expenses"],
    "allow_derived_metrics": true
  }')

echo "$ORCH_RESP" | jq .

# Verify disposition
DISP=$(echo "$ORCH_RESP" | jq -r '.disposition')
if [ "$DISP" != "ORCHESTRATION_ACCEPTED" ]; then
  echo "FAIL: Expected ORCHESTRATION_ACCEPTED, got $DISP"
  exit 1
fi
echo "PASS: Disposition is ORCHESTRATION_ACCEPTED."

# Verify extracted record count
FACTS_COUNT=$(echo "$ORCH_RESP" | jq '.extracted_records | length')
if [ "$FACTS_COUNT" -ne 2 ]; then
  echo "FAIL: Expected 2 extracted records, got $FACTS_COUNT"
  exit 1
fi
echo "PASS: 2 distinct atomic facts extracted."

# Verify derivation: revenue_minus_operating_expenses = 8000000.00
DERIVED_METRIC=$(echo "$ORCH_RESP" | jq -r '.derived_metrics[0].metric_id')
DERIVED_AMOUNT=$(echo "$ORCH_RESP" | jq -r '.derived_metrics[0].normalized_amount')
if [ "$DERIVED_METRIC" != "revenue_minus_operating_expenses" ]; then
  echo "FAIL: Expected metric revenue_minus_operating_expenses, got $DERIVED_METRIC"
  exit 1
fi
if [ "$DERIVED_AMOUNT" != "8000000.00" ]; then
  echo "FAIL: Expected amount 8000000.00, got $DERIVED_AMOUNT"
  exit 1
fi
echo "PASS: Derived metric correctly labeled 'revenue_minus_operating_expenses' with exact value 8000000.00."

# Verify FAL assertions
CURR_OK=$(echo "$ORCH_RESP" | jq '.fal_assertions.currencies_consistent')
PER_OK=$(echo "$ORCH_RESP" | jq '.fal_assertions.periods_aligned')
if [ "$CURR_OK" != "true" ] || [ "$PER_OK" != "true" ]; then
  echo "FAIL: FAL assertions failed consistency checks."
  exit 1
fi
echo "PASS: FAL currency consistency and period alignment verified."

echo -e "\n[AF-ORCH-CURL-003] Checking non-financial text rejection..."
NON_FIN_RESP=$(curl -s -X POST "$AF_BASE_URL/v1/orchestrate" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orchestration_id": "AF-CURL-ORCH-002",
    "document_text": "The executive committee adjourned at noon for lunch."
  }')

NON_FIN_DISP=$(echo "$NON_FIN_RESP" | jq -r '.disposition')
if [ "$NON_FIN_DISP" != "ORCHESTRATION_REJECTED" ]; then
  echo "FAIL: Expected ORCHESTRATION_REJECTED, got $NON_FIN_DISP"
  exit 1
fi
echo "PASS: Non-financial text correctly rejected."

echo -e "\n=========================================================================="
echo "ALL ORCHESTRATION ACCEPTANCE CURL TESTS PASSED."
echo "=========================================================================="
