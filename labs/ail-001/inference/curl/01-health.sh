#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-001] Checking API health (/health)..."
curl -s -i "$AF_BASE_URL/health" | tee /dev/stderr | grep -q "200 OK"
echo -e "\n[AF-CURL-001] PASS\n"

echo "[AF-CURL-002] Checking Model readiness (/ready)..."
READY_RESP=$(curl -s -H "Authorization: Bearer $AF_TOKEN" "$AF_BASE_URL/ready")
echo "$READY_RESP"
echo "$READY_RESP" | jq -e '.status' >/dev/null
echo -e "[AF-CURL-002] PASS\n"
