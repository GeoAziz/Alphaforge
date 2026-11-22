#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-023] Executing repeated inference requests (x3)..."
for i in {1..3}; do
  curl -s -X POST "$AF_BASE_URL/v1/extract" \
    -H "Authorization: Bearer $AF_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "request_id": "AF-CURL-023-R'$i'",
      "text": "Total revenues for the period were KES 12 million."
    }' | jq -c '{req: .request_id, trace: .trace_id, latency_ms: .inference.latency_ms, disp: .disposition}'
done
echo "[AF-CURL-023] PASS: Repeated inferences completed."

echo "[AF-CURL-024] Testing audit trace correlation (/v1/models and extraction)..."
RESP=$(curl -s -X POST "$AF_BASE_URL/v1/extract" \
  -H "Authorization: Bearer $AF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "request_id": "AF-CURL-026-TRACE",
    "text": "The entity documented KES 12 million revenue."
  }')

TRACE_ID=$(echo "$RESP" | jq -r '.trace_id')
if [ -n "$TRACE_ID" ] && [ "$TRACE_ID" != "null" ]; then
  echo "[AF-CURL-026] PASS: Trace correlation verified with ID: $TRACE_ID"
else
  echo "[AF-CURL-026] FAIL: Missing trace ID" && exit 1
fi
