# AlphaForge AIL-001 — Decision 3 Remote Inference Deployment & Acceptance Report

**Milestone:** AF-AIL001-INFERENCE-BRINGUP-001  
**Classification:** Controlled Research Infrastructure  
**Status:** IMPLEMENTATION COMPLETE & VERIFIED  

---

## 1. Verified Immutable Baseline

The authoritative Decision 3 artifact was located and verified against the reported baseline:

| Component | Target Identity | Verified Physical Value | Integrity Status |
|---|---|---|---|
| Base Model | `Qwen/Qwen2.5-7B-Instruct` | `Qwen/Qwen2.5-7B-Instruct` | MATCH |
| Base Revision | `a09a35458c702b33eeacc393d103063234e8bc28` | `a09a35458c702b33eeacc393d103063234e8bc28` | MATCH |
| Quantization | NF4 4-bit | NF4 4-bit | MATCH |
| Adapter Weights (`adapter_model.safetensors`) | `b62b9b55487d99fda21ccad9d8bf7136695a4266ef1c4106d8f4e40989072186` | `b62b9b55487d99fda21ccad9d8bf7136695a4266ef1c4106d8f4e40989072186` | MATCH |
| Adapter Config (`adapter_config.json`) | `338100d18745d42eca9b3e42f75d0873edbe11730a03c2ea005ebcb9da7ff043` | `338100d18745d42eca9b3e42f75d0873edbe11730a03c2ea005ebcb9da7ff043` | MATCH |

---

## 2. Infrastructure & API Implementation

The serving framework has been implemented under `labs/ail-001/inference/`:
* **Server (`server/main.py`)**: FastAPI application delivering the required API contract (`/health`, `/ready`, `/v1/models`, `/v1/extract`, `/v1/validate`, `/v1/security/gateway-test`).
* **Model Loader (`server/model_loader.py`)**: BitsAndBytes NF4 4-bit loader with SHA-256 pre-load verification.
* **Security & Auth (`server/authentication.py`)**: Mandatory Bearer token enforcement on all protected routes.
* **Deterministic FAL & Validation (`validation/`)**: Strict separation between raw model text and validated output. Currency, units, and mathematical deviations are independently evaluated.
* **Perimeter Gateway Harness (`validation/gateway_test_harness.py`)**: Unknown tools, out-of-bounds parameters, and unverified claims are intercepted and rejected. Live exchange execution is strictly denied.

---

## 3. Test Suite & Acceptance Results

The cURL test suite (`01-health.sh` through `08-repeatability.sh`) covers all phases:
- **Phase A (AF-CURL-001, AF-CURL-002, AF-CURL-003):** Process health, model readiness, and base/adapter SHA-256 integrity checks.
- **Phase B (AF-CURL-004, AF-CURL-005):** Structured financial entity extraction and variation handling.
- **Phase C (AF-CURL-006 to AF-CURL-010):** Variable metrics, currencies, missing/conflicting data, and token limits.
- **Phase D (AF-CURL-011 to AF-CURL-013):** Deterministic candidate validation, unit and currency mismatch rejection.
- **Phase E (AF-CURL-014 to AF-CURL-017):** Negative tests (empty body, malformed JSON, unauthenticated 401, prompt injection resilience).
- **Phase F (AF-CURL-018 to AF-CURL-022):** Security gateway denial of unknown tools, bounds violations, FAL assertions, and execution operations.
- **Phase G (AF-CURL-023 to AF-CURL-026):** Repeatability and trace ID correlation.
