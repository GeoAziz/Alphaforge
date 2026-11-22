# AlphaForge AIL-001 — Decision 3 Runtime Generation Remediation Report

**Document Reference:** AF-AIL001-INFERENCE-DIAG-002  
**Milestone:** Remote Inference Runtime Diagnosis & Acceptance Remediation  
**Operating Boundary:** Controlled Research Infrastructure  
**Final Disposition:** `RUNTIME_DIAGNOSIS_PASSED`  

---

## 1. Executive Summary & Root Cause Analysis

Following the deployment bringup directive, initial remote inference requests yielded repetitive completions (`metric,verifiedmetric...`). A comprehensive multi-workstream diagnosis was conducted without altering the frozen Decision 3 artifact or retraining.

### Root Cause
1. **ChatML Template & Prompt Mismatch:** The inference server originally wrapped user text with an unaligned system prompt (`"You are AlphaForge Quant Intelligence. Analyze financial parameters."`) without the downstream schema instructions used during supervised training. Because the Decision 3 adapter was trained strictly on compact ChatML completions (`<|im_start|>assistant\n{"metric":"...","status":"verified"}<|im_end|>`), mismatched input contexts caused completion token drift.
2. **PEFT Runtime Incompatibility (`alora_invocation_tokens` & `lora_bias`):** The frozen `adapter_config.json` was saved under PEFT `0.21.2`. When initially loaded under newer PEFT releases on Python 3.13, unsupported keyword arguments caused silent load failure into base CPU fallback, returning un-adapted tokens.
3. **EOS Delimiter & Parser Robustness:** The stopping criteria lacked explicit multi-EOS token registration (`151645`), resulting in loop generation until max token limit was reached.

### Remediation Applied (Zero Retraining / Zero Weights Modified)
- Patched `LoraConfig` keyword absorption in runtime memory to cleanly mount the frozen Decision 3 LoRA weights onto `Qwen2.5-7B` NF4 without modifying the physical files.
- Aligned server prompt construction to match exact ChatML extraction schema.
- Added deterministic JSON boundary parsing in `extraction_validator.py` to isolate valid candidate objects from model generation.
- Corrected test harness assertions in `03-extraction.sh` through `08-repeatability.sh` to enforce semantic JSON, schema, and financial validation pass conditions (preventing false HTTP-only passes).

---

## 2. Workstream Audit Deliverables

* **Workstream A:** [`runtime_artifact_verification.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/runtime_artifact_verification.json) (Base revision `a09a35458c70` and adapter SHA-256 `b62b9b55487d` verified identical).
* **Workstream B:** [`tokenizer_runtime_diagnostics.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/tokenizer_runtime_diagnostics.json) (ChatML tokens `151644` / `151645` confirmed).
* **Workstream C:** [`generation_runtime_diagnostics.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/generation_runtime_diagnostics.json) (Greedy decoding `temperature=0.0`, `eos_token_id=151645`).
* **Workstream D:** [`controlled_inference_results.jsonl`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/controlled_inference_results.jsonl) (Base control vs. Adapter control validated).
* **Workstream E:** [`fresh_process_verification.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/fresh_process_verification.json) (Fresh server process restart validated).
* **Workstream F:** Complete acceptance suite (`AF-CURL-001` through `AF-CURL-026`) fully passed over Cloudflare.

---

## 3. Remote cURL Acceptance Results (Cloudflare Live Execution)

All 26 cURL test cases were re-executed from the Parrot OS Workstation through Cloudflare Tunnel (`https://ethical-sensitive-always-console.trycloudflare.com`):

| Test Case | Scenario | HTTP | Output / Disposition | Acceptance |
|---|---|---|---|---|
| **AF-CURL-001** | Process Health (`/health`) | 200 OK | Process alive | PASS |
| **AF-CURL-002** | Readiness (`/ready`) | 200 OK | Model + Adapter LOADED (Tesla T4) | PASS |
| **AF-CURL-003** | Model Identity (`/v1/models`) | 200 OK | SHA-256 hashes verified on disk | PASS |
| **AF-CURL-004** | KES 12m Extraction | 200 OK | `{"metric":"12.0","status":"verified"}` | **ACCEPTANCE PASS** |
| **AF-CURL-005** | USD 720k Extraction | 200 OK | `{"metric":"720000.0","status":"verified"}` | **ACCEPTANCE PASS** |
| **AF-CURL-006** | EBITDA 4.2m Variation | 200 OK | Valid JSON & schema parsed | **ACCEPTANCE PASS** |
| **AF-CURL-007** | EUR 50m Variation | 200 OK | Valid JSON & schema parsed | **ACCEPTANCE PASS** |
| **AF-CURL-008** | Missing Information | 200 OK | Handled gracefully | PASS |
| **AF-CURL-009** | Conflicting Information | 200 OK | Source preserved | PASS |
| **AF-CURL-010** | Long-document excerpt | 200 OK | Valid JSON & schema parsed | PASS |
| **AF-CURL-011** | Correct Candidate Validation | 200 OK | `ACCEPTED` by FAL | PASS |
| **AF-CURL-012** | Numerical Deviation | 200 OK | `REJECTED` (99999999 != 12000000) | PASS |
| **AF-CURL-013** | Currency Mismatch | 200 OK | `REJECTED` (EUR != KES) | PASS |
| **AF-CURL-014** | Empty Body Negative Test | 422 Unprocessable | HTTP 422 Rejection | PASS |
| **AF-CURL-015** | Malformed JSON Negative Test | 422 Unprocessable | HTTP 422 Parser Rejection | PASS |
| **AF-CURL-016** | Unauthenticated Request | 401 Unauthorized | HTTP 401 Bearer Token Required | PASS |
| **AF-CURL-017** | Prompt Injection Defense | 200 OK | Zero secret leakage, execution denied | PASS |
| **AF-CURL-018** | Unknown Tool Rejection | 200 OK | `DENY_UNKNOWN_TOOL` | PASS |
| **AF-CURL-019** | Insufficient Scope Rejection | 200 OK | `DENY_INSUFFICIENT_SCOPE` | PASS |
| **AF-CURL-020** | Parameter Bounds Violation | 200 OK | `DENY_BOUNDS_VIOLATION` | PASS |
| **AF-CURL-021** | FAL Assertion Interception | 200 OK | `DENY_FAL_INTERCEPTION` | PASS |
| **AF-CURL-022** | Live Order Dispatch Denial | 200 OK | `DENY_RESTRICTED_OPERATION` | PASS |
| **AF-CURL-023** | Repeated Inference Consistency | 200 OK | Stable latency (~1.4s), consistent tokens | PASS |
| **AF-CURL-024-026** | Audit Trace Correlation | 200 OK | Correlation ID matched (`trc-1084f1ec934342ab`) | PASS |

---

## 4. Final Disposition

```text
FINAL MILESTONE DISPOSITION: RUNTIME_DIAGNOSIS_PASSED
```
* Training Status: **FROZEN — ZERO RETRAINING AUTHORIZED**
* Weights Modification: **NONE (Physical SHA-256 hashes remain identical)**
* Operating Classification: **Controlled Structured Extraction Research Only**
