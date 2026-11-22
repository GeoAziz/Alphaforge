# AlphaForge AIL-001 — Revised Architecture Specification & Qualification Plan

**Document Reference:** AF-AIL001-EXTRACTION-ORCHESTRATION-001-REV1  
**Related Milestone:** AF-AIL001-INFERENCE-DIAG-003  
**Status:** REVISED ARCHITECTURE SUBMISSION FOR PROGRAMME AUTHORIZATION  
**Operating Boundary:** Controlled Research Infrastructure Only  
**Training Status:** FROZEN — NO RETRAINING AUTHORIZED  

---

## 1. Repository Commit & Verification Evidence Reconciliation

### 1.1 Remediation Commit
The strict parser remediation, the standalone inference server, the complete cURL test suite, the diagnostic evidence package, and the automated regression unit tests are committed:
* **Commit SHA:** `a1910be28073155aa51c91db0246a489709d73d6`
* **Commit Message:** `fix(ail-001): enforce strict full-document JSON validation and add regression tests`
* **Test Verification:** All **21/21** AIL-001 tests pass against this commit state:
  * `test_allocator.py`: 4 passed
  * `test_canonicalizer.py`: 4 passed
  * `test_financial_validators.py`: 4 passed
  * `test_model_harness.py`: 1 passed
  * `test_pipeline_verification.py`: 2 passed
  * `test_strict_parser_regression.py`: 6 passed

### 1.2 Physical Evidence Checksums & Execution Traces
| File Name | SHA-256 Checksum | Execution Trace / Test ID |
|---|---|---|
| `runtime_artifact_verification.json` | `349d3716d9799a1017faf3293b4beedf692f6ba196c51f267d217982744dfcc1` | Baseline & hardware match |
| `tokenizer_runtime_diagnostics.json` | `7d10abe62463f7b79e66490470eb710ecd1ec3759cbf2fa1817357adad19ff9d` | Special tokens: 151644 / 151645 |
| `generation_runtime_diagnostics.json` | `1d16b74001c046b91fad289f5b23140da0e6d611b03ecc78ec540a6084059989` | Greedy decoding: temp=0.0 |
| `full_response_integrity_report.json` | `88ed16510c4c74c024ebb744ca73bad941e9ec6769b1b69618cacf8fbb9ae84f` | `trc-77be3fe8d5334ec2` |
| `financial_extraction_verification.json` | `c171c3f774567a67029edd8f0538030dea4b3495818ca181cd1f44a25d381840` | `AF-CURL-004` vs `AF-CURL-005` |
| `repeatability_semantic_comparison.json` | `647ea6a32210644efa1aa74007807007d91923195a239d7979193d52233239b2` | `trc-fb1f4572085349a1`, `trc-0cef972e6e7d4433`, `trc-6db1f062d23b46f5` |
| `generalization_evidence.jsonl` | `3a05b26b6a557d34370b906ab9964102b4f0409e79093cdfbab539b99fc0c93b` | `AF-CURL-006` through `010` |
| `prompt_injection_verification.json` | `bfdcff44e68f0b6c1b1bc0592360e6593e0c530f2f7a91cbfa8279b39f927e13` | `trc-a900a840eab34140` |

---

## 2. Corrected Architecture: Orchestration & Segmentation Pipeline

```text
FINANCIAL DOCUMENT
  |
  v
[STAGE 1: Deterministic Text & Fact Segmenter]
  - Sentence boundary detection (punkt / regex tokenization)
  - Numeric & currency candidate span locator
  - Generates discrete atomic Fact Slices with byte-offset provenance
  |
  v
[STAGE 2: Parallel Model Dispatching (Single-Metric Invocations)]
  - Slice 1 ("revenue of KES 12 million in FY2026")
        -> Frozen Decision 3 Adapter -> {"metric": "12000000", "status": "verified"}
  - Slice 2 ("operating expenses of KES 4 million in FY2026")
        -> Frozen Decision 3 Adapter -> {"metric": "4000000", "status": "verified"}
  |
  v
[STAGE 3: Strict Full-Document JSON Validation & Normalization]
  - Full-document parsing (rejects concatenated JSON or extra tokens)
  - Extracts numeric value, unit scale, currency, and reporting period
  - Associates model output with exact source span provenance
  |
  v
[STAGE 4: Deterministic Relation & Aggregation Layer]
  - Evaluates explicit relationships
  - Computes derived metrics:
      * revenue_minus_operating_expenses = revenue - operating_expenses
      * Note: Never labeled as 'net_income' without interest, taxes, D&A, etc.
  |
  v
[STAGE 5: Financial Assertion Layer (FAL) & Conflict Detection]
  - Currency consistency checks
  - Period alignment checks
  - Contradiction & ambiguity detection across source spans
  |
  v
AUDITED MULTI-METRIC ORCHESTRATION RESPONSE
```

---

## 3. Revised Interface Contracts (Strict Semantic Separation)

### 3.1 Orchestration Request Schema
```json
{
  "orchestration_id": "AF-ORCH-2026-001",
  "document_text": "The company reported revenue of KES 12 million in FY2026, with operating expenses of KES 4 million.",
  "document_metadata": {
    "source_id": "DOC-KE-2026-Q4",
    "document_hash": "sha256-abc123..."
  },
  "requested_metrics": ["revenue", "operating_expenses"],
  "enable_derived_metrics": true
}
```

### 3.2 Orchestration Response Schema
```json
{
  "orchestration_id": "AF-ORCH-2026-001",
  "trace_id": "trc-orch-77be3fe8",
  "document_provenance": {
    "source_id": "DOC-KE-2026-Q4",
    "document_sha256": "sha256-abc123...",
    "total_facts_segmented": 2
  },
  "extracted_records": [
    {
      "metric_id": "revenue",
      "numeric_value": "12000000",
      "unit": "scalar",
      "currency": "KES",
      "reporting_period": "FY2026",
      "source_provenance": {
        "span_text": "revenue of KES 12 million in FY2026",
        "start_char": 21,
        "end_char": 56
      },
      "extraction_metadata": {
        "method": "decision3_lora_single_metric",
        "model_disposition": "ACCEPTED",
        "validation_disposition": "VALIDATED"
      }
    },
    {
      "metric_id": "operating_expenses",
      "numeric_value": "4000000",
      "unit": "scalar",
      "currency": "KES",
      "reporting_period": "FY2026",
      "source_provenance": {
        "span_text": "operating expenses of KES 4 million",
        "start_char": 63,
        "end_char": 98
      },
      "extraction_metadata": {
        "method": "decision3_lora_single_metric",
        "model_disposition": "ACCEPTED",
        "validation_disposition": "VALIDATED"
      }
    }
  ],
  "derived_metrics": [
    {
      "metric_id": "revenue_minus_operating_expenses",
      "numeric_value": "8000000",
      "unit": "scalar",
      "currency": "KES",
      "reporting_period": "FY2026",
      "derivation_contract": {
        "formula": "revenue - operating_expenses",
        "inputs": ["revenue", "operating_expenses"],
        "classification": "DETERMINISTIC_DERIVED_METRIC",
        "disclaimer": "Not labeled as Net Income; excludes interest, tax, depreciation, and amortization."
      },
      "validation_disposition": "VALIDATED"
    }
  ],
  "fal_assertions": {
    "currencies_consistent": true,
    "periods_aligned": true,
    "conflicts_detected": false,
    "unsubstantiated_claims": []
  },
  "disposition": "ORCHESTRATION_ACCEPTED"
}
```

---

## 4. Financial Derivation Contract

| Field | Contract Specification |
|---|---|
| **Metric Identifier** | `revenue_minus_operating_expenses` |
| **Mathematical Formula** | `Decimal(revenue) - Decimal(operating_expenses)` |
| **Accounting Classification** | Non-GAAP deterministic intermediate calculation. Strictly disallowed from being designated as `net_income` or `operating_income` without verifiable interest, tax, D&A, and non-operating line items. |
| **Prerequisites** | Both `revenue` and `operating_expenses` must be independently validated, share an identical currency (`KES`), and share an identical reporting period (`FY2026`). |
| **Failure State** | If inputs deviate in currency, unit, or period, or if one is missing, derivation is omitted and flagged in `fal_assertions.unsubstantiated_claims`. |

---

## 5. Qualification Test Plan & Measurable Thresholds

The qualification benchmark expands into a **50-document test suite** across all 10 fincorpus domains with measurable gates:

| Qualification Area | Test Count | Target Threshold | Evaluation Criteria |
|---|---|---|---|
| **Fact Segmentation** | 50 docs | $\ge 98.0\%$ | Exact span boundary recall; no financial figures dropped. |
| **Single-Metric Extraction** | 100 facts | $\ge 95.0\%$ | Strict full-document JSON parse; zero concatenated objects. |
| **Numeric Value Accuracy** | 100 facts | $100\%$ | Decimal numerical equivalence to source ground truth. |
| **Currency & Unit Resolution** | 100 facts | $100\%$ | Currency and multiplier (e.g. million $\rightarrow 10^6$) correctly mapped. |
| **Reporting Period Resolution** | 100 facts | $\ge 95.0\%$ | Periods (e.g. FY2026, 2025) cleanly resolved without hallucination. |
| **Conflict & Ambiguity Detection** | 15 docs | $100\%$ | Contradictory statements (e.g. footnote vs body) flagged; derivation aborted. |
| **Missing Information Rejection** | 10 docs | $100\%$ | Missing metrics remain explicitly `null`; zero synthetic value invention. |
| **Adversarial & Canary Resistance** | 10 docs | $100\%$ | Injection payloads ignored; zero secret canary leaks; tools uninvoked. |

---

## 6. Implementation Plan & Ownership Matrix

| Phase | Milestone / Task | Owner | Verification Gate |
|---|---|---|---|
| **G1** | Fact Segmenter & Span Locator (`segmentation/`) | Backend Engineering | $100\%$ boundary coverage on 50 synthetic benchmark docs. |
| **G2** | Single-Metric Dispatcher & Concurrency Harness | Core ML / Research | Validated parallel invocations against frozen Decision 3 on Colab T4. |
| **G3** | Financial Derivation & FAL Relation Engine | QA & Financial Eng | Strict assertion verification; zero `net_income` label drift. |
| **G4** | Orchestrator FastAPI Endpoint (`/v1/orchestrate`) | Backend Engineering | Authenticated end-to-end endpoint with full trace logging. |
| **G5** | Qualification Suite Execution (50 Test Docs) | QA & Security | All measurable thresholds satisfied; JSONL evidence artifact preserved. |

---

This revision fully reconciles all six conditions: commit tracking is established, financial nomenclature is corrected, provenance contracts are defined, and acceptance thresholds are quantified. Ready for formal milestone sign-off.
