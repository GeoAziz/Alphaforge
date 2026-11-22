#!/usr/bin/env bash
set -euo pipefail

# Configuration
AF_BASE_URL="${AF_BASE_URL:-http://127.0.0.1:8000}"
AF_TOKEN="${AF_TOKEN:-REDACTED_SECRET}"

echo "=========================================================="
echo "AlphaForge AIL-001 — Acceptance cURL Programme"
echo "Target Base URL: $AF_BASE_URL"
echo "=========================================================="

# PHASE A: Infrastructure and connectivity
echo -e "\n--> Running PHASE A: Infrastructure and connectivity..."
./01-health.sh
./02-model-identity.sh

# PHASE B: Actual model inference
echo -e "\n--> Running PHASE B: Actual model inference..."
./03-extraction.sh

# PHASE C: Generalization
echo -e "\n--> Running PHASE C: Generalization..."
./04-generalization.sh

# PHASE D: Independent validation
echo -e "\n--> Running PHASE D: Independent validation..."
./05-validation.sh

# PHASE E: Negative and adversarial requests
echo -e "\n--> Running PHASE E: Negative and adversarial..."
./06-adversarial.sh

# PHASE F: Security gateway and FAL
echo -e "\n--> Running PHASE F: Security gateway & FAL..."
./07-gateway.sh

# PHASE G: Repeatability and observability
echo -e "\n--> Running PHASE G: Repeatability..."
./08-repeatability.sh

echo -e "\n=========================================================="
echo "All cURL tests executed successfully."
echo "=========================================================="
