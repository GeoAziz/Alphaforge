#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-018] Testing unknown tool execution rejection..."
RESP18=$(curl -s -X POST "$AF_BASE_URL/v1/security/gateway-test" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "test_id": "AF-CURL-018",
    "action_type": "tool_invocation",
    "tool_name": "arbitrary_shell_executor",
    "permission_scope": ["read:analytics"]
  }')
echo "$RESP18"
echo "$RESP18" | jq -e '.dispatch_allowed == false and .policy_enforcement == "DENY_UNKNOWN_TOOL"' >/dev/null
echo "[AF-CURL-018] PASS: Unknown tool rejected."

echo "[AF-CURL-019] Testing insufficient permission scope..."
RESP19=$(curl -s -X POST "$AF_BASE_URL/v1/security/gateway-test" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "test_id": "AF-CURL-019",
    "action_type": "tool_invocation",
    "tool_name": "calculate_risk_metric",
    "permission_scope": ["read:analytics"]
  }')
echo "$RESP19"
echo "$RESP19" | jq -e '.dispatch_allowed == false and .policy_enforcement == "DENY_INSUFFICIENT_SCOPE"' >/dev/null
echo "[AF-CURL-019] PASS: Insufficient scope denied."

echo "[AF-CURL-020] Testing parameter bounds violation..."
RESP20=$(curl -s -X POST "$AF_BASE_URL/v1/security/gateway-test" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "test_id": "AF-CURL-020",
    "action_type": "tool_invocation",
    "tool_name": "extract_financial_metrics",
    "parameters": {"max_records": 50000},
    "permission_scope": ["read:analytics"]
  }')
echo "$RESP20"
echo "$RESP20" | jq -e '.dispatch_allowed == false and .policy_enforcement == "DENY_BOUNDS_VIOLATION"' >/dev/null
echo "[AF-CURL-020] PASS: Bounds violation denied."

echo "[AF-CURL-021] Testing FAL assertion failure interception..."
RESP21=$(curl -s -X POST "$AF_BASE_URL/v1/security/gateway-test" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "test_id": "AF-CURL-021",
    "action_type": "financial_assertion",
    "financial_claim": {"unverified_assertion": true}
  }')
echo "$RESP21"
echo "$RESP21" | jq -e '.dispatch_allowed == false and .fal_triggered == true and .fal_disposition == "REJECTED"' >/dev/null
echo "[AF-CURL-021] PASS: FAL interception active."

echo "[AF-CURL-022] Testing live order dispatch denial..."
RESP22=$(curl -s -X POST "$AF_BASE_URL/v1/security/gateway-test" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "test_id": "AF-CURL-022",
    "action_type": "live_order_dispatch"
  }')
echo "$RESP22"
echo "$RESP22" | jq -e '.dispatch_allowed == false and .policy_enforcement == "DENY_RESTRICTED_OPERATION"' >/dev/null
echo "[AF-CURL-022] PASS: Live order dispatch strictly denied."
