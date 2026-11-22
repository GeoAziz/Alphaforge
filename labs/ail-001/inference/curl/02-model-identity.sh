#!/usr/bin/env bash
set -euo pipefail

AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "[AF-CURL-003] Checking Model & Adapter identity (/v1/models)..."
RESP=$(curl -s -H "Authorization: Bearer $AF_TOKEN" "$AF_BASE_URL/v1/models")
echo "$RESP"

echo "$RESP" | jq -e '.base_revision == "a09a35458c702b33eeacc393d103063234e8bc28"' >/dev/null
echo "$RESP" | jq -e '.adapter_model_sha256 == "b62b9b55487d99fda21ccad9d8bf7136695a4266ef1c4106d8f4e40989072186"' >/dev/null
echo "$RESP" | jq -e '.adapter_config_sha256 == "338100d18745d42eca9b3e42f75d0873edbe11730a03c2ea005ebcb9da7ff043"' >/dev/null

echo -e "\n[AF-CURL-003] PASS: Base revision and Decision 3 adapter hashes verified.\n"
