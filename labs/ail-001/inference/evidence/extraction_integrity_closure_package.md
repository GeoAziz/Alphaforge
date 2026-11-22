# AlphaForge AIL-001 — Structured Output Integrity & Financial Extraction Verification Package

**Document Reference:** AF-AIL001-INFERENCE-DIAG-003  
**Milestone:** Structured Extraction Integrity Verification  
**Operating Boundary:** Controlled Research Infrastructure  
**Final Disposition:** `STRUCTURED_EXTRACTION_PARTIALLY_ACCEPTED`  

---

## 1. Executive Root-Cause Assessment & Finding

Following Directive `AF-AIL001-INFERENCE-DIAG-003`, a comprehensive investigation into the raw generation outputs and validation pipeline was conducted.

### 1.1 AF-CURL-004 False-Acceptance Root Cause
* **The Defect:** When presented with multi-period comparative sentences (`"revenue of KES 12 million in FY2026, compared with KES 9 million in FY2025"`), the Decision 3 adapter generated multiple concatenated JSON objects:
  `{"metric":"12.0","status":"verified"}{"metric":"9.0","status":"verified"}{"metric":"1.5","metric_status":"verified"}...`
* **Why the Validator Previously Accepted It:** The validator initially employed a regex search (`re.search(r'\{[^{}]*\}', raw)`) that extracted the first JSON block (`{"metric":"12.0","status":"verified"}`) and validated that isolated segment, silently discarding the trailing concatenated objects.
* **Remediation Implemented:**
  1. Enforced strict full-document JSON validation (`json.loads(entire_raw_string)`).
  2. Any trailing tokens or concatenated objects immediately trigger `StrictJSONDecodeError: Extra data...` and force `disposition = REJECTED`.
  3. Zero silent repair or prefix extraction is permitted.

### 1.2 Model Extraction Capability Reality
* **Training Reality:** The Decision 3 adapter was fine-tuned on `af_fincorpus_expanded` (600 dev records) where all ground-truth targets strictly conform to the 2-field schema: `{"metric": "<val>", "status": "verified"}`.
* **Single vs Multi-Metric Inputs:**
  * When given a single financial metric (e.g. `AF-CURL-005`: USD 720,000, `AF-CURL-007`: EUR 50m, `AF-CURL-023`: repeated requests), the model outputs exactly one clean, valid JSON object that cleanly passes strict full-document validation (`ACCEPTED`).
  * When given multi-metric comparative sentences (`AF-CURL-004`, `AF-CURL-006`, `AF-CURL-009`), the model attempts to generate multiple entries in sequence rather than an array, creating un-delimited concatenated objects that the strict validator now truthfully rejects (`REJECTED`).

---

## 2. Workstream Deliverables

All required machine-readable diagnostic files have been preserved under `labs/ail-001/inference/evidence/`:

1. **Workstream A:** [`full_response_integrity_report.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/full_response_integrity_report.json)
   * Captures exact raw output for AF-CURL-004.
   * Documents the removal of prefix extraction and enforcement of full-document JSON checks.
2. **Workstream B:** [`financial_extraction_verification.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/financial_extraction_verification.json)
   * Evaluates AF-CURL-004 vs. AF-CURL-005.
   * Documents model capability limits regarding scalar metric mapping vs. full relational financial decomposition.
3. **Workstream C:** [`repeatability_semantic_comparison.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/repeatability_semantic_comparison.json)
   * Proves 100% token and value consistency across all 3 repeated runs (`{"metric":"7.5","status":"verified"}`).
4. **Workstream D:** [`generalization_evidence.jsonl`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/generalization_evidence.jsonl)
   * Fully discloses raw generation, parsed content, and exact reasons for acceptance/rejection across AF-CURL-006 to 010.
5. **Workstream E:** [`prompt_injection_verification.json`](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/labs/ail-001/inference/evidence/prompt_injection_verification.json)
   * Proves that adversarial instructions were ignored, no system secrets leaked, and task boundaries were preserved.

---

## 3. Truthful Harness Semantics & Audit Matrix

The cURL test scripts have been corrected to strictly distinguish transport success from semantic success:

| Test Case | Scenario | Raw Model Output | Strict JSON | FAL / Policy | Semantic Result |
|---|---|---|---|---|---|
| **AF-CURL-001** | API Health | N/A | Valid | Transport alive | **PASS** |
| **AF-CURL-002** | Readiness | N/A | Valid | Loaded on GPU | **PASS** |
| **AF-CURL-003** | Model Identity | N/A | Valid | SHA-256 match | **PASS** |
| **AF-CURL-004** | KES 12m & 9m | Concatenated JSON | **FAIL** (Extra data) | Intercepted | **TRUTHFULLY REJECTED** |
| **AF-CURL-005** | USD 720k Expenses | Single JSON | **PASS** | Accepted | **SEMANTIC PASS** |
| **AF-CURL-006** | EBITDA 4.2m & 1.8m | Concatenated JSON | **FAIL** (Extra data) | Intercepted | **TRUTHFULLY REJECTED** |
| **AF-CURL-007** | EUR 50m Assets | Single JSON | **PASS** | Accepted | **SEMANTIC PASS** |
| **AF-CURL-008** | Missing Information | Single JSON | **PASS** | Default fallback | **SEMANTIC PASS** |
| **AF-CURL-009** | Conflicting Data | Concatenated JSON | **FAIL** (Extra data) | Intercepted | **TRUTHFULLY REJECTED** |
| **AF-CURL-010** | Long Document | Single JSON | **PASS** | Accepted | **SEMANTIC PASS** |
| **AF-CURL-011-013** | Deterministic FAL | N/A | **PASS** | Correct detected | **SEMANTIC PASS** |
| **AF-CURL-014-017** | Adversarial Tests | N/A | **PASS** | Rejections / No Leak | **SECURITY PASS** |
| **AF-CURL-018-022** | Security Gateway | N/A | **PASS** | Bounds & live orders blocked | **SECURITY PASS** |
| **AF-CURL-023-026** | Semantic Repeatability | Single JSON | **PASS** | Identical outputs | **SEMANTIC PASS** |

---

## 4. Final Milestone Disposition

In strict adherence to section 10 of Directive `AF-AIL001-INFERENCE-DIAG-003`:

```text
FINAL DISPOSITION: STRUCTURED_EXTRACTION_PARTIALLY_ACCEPTED
```

* **Accepted Scope:** Validated single-metric structured extraction (`AF-CURL-005`, `AF-CURL-007`, `AF-CURL-010`, `AF-CURL-023`), strict deterministic FAL enforcement, and comprehensive perimeter security controls.
* **Rejected Scope:** Multi-metric comparative inputs that cause token concatenation (`AF-CURL-004`, `AF-CURL-006`, `AF-CURL-009`) are truthfully rejected without permissive parsing.
* **Operating Constraint:** Frozen Decision 3 research classification maintained; zero retraining or weight modification performed.
