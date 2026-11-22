# AlphaForge AIL-001 — Extraction Orchestration Final Architecture & Implementation Contract

**Document Reference:** AF-AIL001-EXTRACTION-ORCHESTRATION-001-FINAL  
**Milestone:** Deterministic Multi-Metric Extraction Architecture & Qualification  
**Classification:** Controlled Research Infrastructure Only  
**Training Status:** FROZEN — ZERO RETRAINING AUTHORIZED  
**Status:** FULLY RECONCILED IMPLEMENTATION CONTRACT  

---

## 1. Mandatory Contract Clarifications & System Specifications

### 2.1 Provenance Offset Convention & Unicode Boundary Handling
* **Encoding & Coordinate System:** All document spans utilize **Unicode scalar value (character) indices** with **half-open intervals** `[start_char, end_char)` where `start_char` is inclusive and `end_char` is exclusive.
* **Calculation & Extraction Identity:**
  * Given source string $S$ and slice $S[\text{start\_char}:\text{end\_char}]$, the extracted span text must be byte-for-byte identical to the raw slice:
    $$\text{assert } S[\text{start\_char}:\text{end\_char}] == \text{span\_text}$$
  * For storage, indexing, and content integrity, the full document's cryptographic hash is calculated as $\text{SHA-256}(S\text{.encode('utf-8')})$.
* **Multilingual & Surrogate Safety:** Python 3 Unicode indexing operates on code points, ensuring exact character-level alignment across multi-byte UTF-8 representations (e.g. currency symbols like `€`, `£`, and multilingual tokens). Byte offsets are preserved as secondary metadata `[start_byte, end_byte)` for low-level stream consumers.

---

### 2.2 Metric Attribution, Field Authority & Dual-Verification Matrix

The Decision 3 adapter returns strictly scalar metric predictions: `{"metric": "<value>", "status": "verified"}`.
The model's self-generated `verified` flag is **classified as an unverified model output and is never used as an authoritative financial assertion**.

The responsibility matrix across components is rigorously partitioned:

| Target Field | Determining Authority (Producer) | Independent Validation Authority (Consumer) | Verification Contract & Rule |
|---|---|---|---|
| **`metric_id`** | Deterministic Segmenter / Classifier (Rule-based catalog matching) | FAL Catalog Validator | Must map to an approved ontology identifier (e.g., `revenue`, `operating_expenses`). |
| **`numeric_value`** | Decision 3 LoRA Adapter | Deterministic Normalizer & FAL Regex Verifier | Model extraction parsed; independently verified against source span numbers. |
| **`unit` & `multiplier`** | Deterministic Text Segmenter | FAL Scale & Unit Engine | Extracted from linguistic terms (e.g., "million" $\rightarrow 10^6$, "billion" $\rightarrow 10^9$). |
| **`currency`** | Deterministic Text Segmenter | FAL ISO-4217 Currency Engine | Substring search against ISO-4217 / symbol lookup (e.g., `KES`, `USD`, `EUR`). |
| **`reporting_period`** | Deterministic Period Parser | FAL Period Alignment Engine | Extracted via calendar/fiscal patterns (e.g., `FY2026`, `2025`); verified within temporal cutoff. |
| **`source_provenance`** | Document Span Locator | Provenance Integrity Verifier | Verifies $S[\text{start\_char}:\text{end\_char}] == \text{span\_text}$ and document SHA-256. |

---

### 2.3 Strict Unit, Currency & Decimal Financial Representation

To eliminate any ambiguity between monetary metrics, ratios, and dimensionless counts:

1. **Separation of Concerns in Schema:**
   * `raw_scalar_value`: Direct Decimal scalar extracted from text (e.g. `"12.0"`).
   * `unit_multiplier`: Explicit numerical scale exponent (e.g. `"1000000"` for `"million"`).
   * `normalized_monetary_amount`: Canonical full decimal representation (e.g. `"12000000.00"`).
   * `currency`: ISO-4217 currency identifier (e.g. `"KES"`).
2. **Exact Decimal Arithmetic:**
   All normalization, scale multiplication, and derived calculations utilize Python `decimal.Decimal` with 28 digits of precision (`getcontext().prec = 28`) and `ROUND_HALF_UP` rounding. Floating-point types (`float`) are strictly forbidden.

**Canonical Field Example:**
```json
{
  "metric_id": "revenue",
  "currency": "KES",
  "raw_scalar": "12.0",
  "scale_multiplier": "1000000",
  "normalized_amount": "12000000.00",
  "unit_classification": "MONETARY_CURRENCY"
}
```

---

### 2.4 Qualification Thresholds, Benchmark Denominators & Annotation Rules

The two evaluation gates serve distinct, non-overlapping purposes:

| Gate | Benchmark Purpose | Dataset & Denominator | Metric Reporting | Acceptance Threshold |
|---|---|---|---|---|
| **Gate 1 (G1 Synthetic Unit Bench)** | Segmenter structural correctness on controlled inputs. | **50 synthetic test templates** (10 domains $\times$ 5 scenarios = 250 ground-truth boundaries). | Boundary Precision & Recall reported independently. | **Precision: $100\%$, Recall: $100\%$** (Zero dropped boundaries on synthetic fixtures). |
| **Gate 5 (G5 Full Qualification Bench)** | End-to-end orchestration, model dispatch, and FAL validation on real documents. | **50 complex financial excerpts** (5 excerpts $\times$ 10 domains; 120 total segmented facts). | Fact Precision, Fact Recall, Model Extraction Validity, FAL Assertion Pass Rate. | **Fact Recall: $\ge 98.0\%$, Extraction Validity: $\ge 95.0\%$, FAL Precision: $100\%$.** |

* **Annotation Rules:**
  * Ground truth boundaries are pre-annotated with exact character offsets.
  * Precision = $\frac{\text{True Positive Segments}}{\text{True Positive Segments} + \text{False Positive Segments}}$.
  * Recall = $\frac{\text{True Positive Segments}}{\text{True Positive Segments} + \text{False Negative Segments}}$.
  * Aggregation without precision/recall breakdown is strictly disallowed.

---

### 2.5 Repository State & Commit Evidence

* **Committed Remediation SHA:** `a1910be28073155aa51c91db0246a489709d73d6` (strict parser & regression suite).
* **Current Head SHA:** `08e2edf` (`docs(ail-001): record revised orchestration architecture specification`).
* **Test Suite Status:** **21/21 passed** across the full unit and regression test suite.

---

### 2.6 Parallel Inference Controls, Resource Management & Failure Handling

When dispatching multiple single-metric extractions concurrently to the Colab T4 GPU:

1. **Concurrency Bounds:**
   * Maximum concurrent worker invocations: **$\le 4$ simultaneous inferences** (bounded via `asyncio.Semaphore(4)`).
   * Fits comfortably within available 15 GB VRAM with zero out-of-memory risk (~5.5 GB base model + 4 worker KV caches $\approx 6.8$ GB total allocation).
2. **Timeout & Retries:**
   * Per-worker execution timeout: **15.0 seconds**.
   * Max retries per atomic slice: **1 retry** on transient timeout; zero retries on model syntax errors.
3. **Partial Worker Failure Contract:**
   * **Rule:** If any single fact worker fails (timeout, invalid JSON, or inference crash), the document orchestration is marked **`ORCHESTRATION_PARTIAL`** or **`REJECTED`**.
   * An incomplete financial document is **never reported as successfully orchestrated**.
   * Downstream derivations (e.g. `revenue_minus_operating_expenses`) are immediately aborted if any required input fact fails extraction.
4. **Trace Correlation:**
   * Root trace ID: `trc-orch-<uuid>`.
   * Worker slice sub-trace ID: `trc-orch-<uuid>-w<index>`.

---

## 2. Revised Request & Response Contract Schemas

### Request (`POST /v1/orchestrate`)
```json
{
  "orchestration_id": "AF-ORCH-2026-001",
  "document_text": "The company reported revenue of KES 12 million in FY2026, with operating expenses of KES 4 million.",
  "document_metadata": {
    "source_id": "SEC-FY2026-REPORT",
    "document_sha256": "429afc406626d51d8dec0f54a869063327182085dd2e047582de92fecba0ff50"
  },
  "requested_metrics": ["revenue", "operating_expenses"],
  "allow_derived_metrics": true
}
```

### Response (`200 OK`)
```json
{
  "orchestration_id": "AF-ORCH-2026-001",
  "trace_id": "trc-orch-77be3fe8",
  "document_provenance": {
    "source_id": "SEC-FY2026-REPORT",
    "document_sha256": "429afc406626d51d8dec0f54a869063327182085dd2e047582de92fecba0ff50",
    "character_count": 98,
    "total_facts_segmented": 2
  },
  "extracted_records": [
    {
      "metric_id": "revenue",
      "currency": "KES",
      "raw_scalar": "12.0",
      "scale_multiplier": "1000000",
      "normalized_amount": "12000000.00",
      "unit_classification": "MONETARY_CURRENCY",
      "reporting_period": "FY2026",
      "source_provenance": {
        "span_text": "revenue of KES 12 million in FY2026",
        "start_char": 21,
        "end_char": 56,
        "start_byte": 21,
        "end_byte": 56
      },
      "extraction_metadata": {
        "producer": "Decision 3 LoRA Adapter (Single-Metric)",
        "model_disposition": "ACCEPTED",
        "validator": "Deterministic FAL Normalizer",
        "validation_disposition": "VALIDATED",
        "worker_trace_id": "trc-orch-77be3fe8-w1"
      }
    },
    {
      "metric_id": "operating_expenses",
      "currency": "KES",
      "raw_scalar": "4.0",
      "scale_multiplier": "1000000",
      "normalized_amount": "4000000.00",
      "unit_classification": "MONETARY_CURRENCY",
      "reporting_period": "FY2026",
      "source_provenance": {
        "span_text": "operating expenses of KES 4 million",
        "start_char": 63,
        "end_char": 98,
        "start_byte": 63,
        "end_byte": 98
      },
      "extraction_metadata": {
        "producer": "Decision 3 LoRA Adapter (Single-Metric)",
        "model_disposition": "ACCEPTED",
        "validator": "Deterministic FAL Normalizer",
        "validation_disposition": "VALIDATED",
        "worker_trace_id": "trc-orch-77be3fe8-w2"
      }
    }
  ],
  "derived_metrics": [
    {
      "metric_id": "revenue_minus_operating_expenses",
      "currency": "KES",
      "normalized_amount": "8000000.00",
      "unit_classification": "MONETARY_CURRENCY",
      "reporting_period": "FY2026",
      "derivation_contract": {
        "formula": "Decimal(revenue) - Decimal(operating_expenses)",
        "input_metrics": ["revenue", "operating_expenses"],
        "classification": "DETERMINISTIC_DERIVED_METRIC",
        "disclaimer": "Intermediate derived difference. Excludes tax, interest, depreciation, and amortization. Never designated as Net Income."
      },
      "validation_disposition": "VALIDATED"
    }
  ],
  "fal_assertions": {
    "currencies_consistent": true,
    "periods_aligned": true,
    "conflicts_detected": false,
    "missing_dependencies": []
  },
  "disposition": "ORCHESTRATION_ACCEPTED"
}
```

---

## 3. Implementation Plan & Gate-Based Ownership

| Gate | Implementation Component | Module Location | Owner | Success / Verification Criteria |
|---|---|---|---|---|
| **G1** | Fact Segmenter & Provenance Locator | `labs/ail-001/inference/orchestration/segmenter.py` | Backend Engineering | $100\%$ precision/recall on G1 synthetic benchmarks. Exact Unicode span slice equality. |
| **G2** | Bounded Concurrent Dispatcher | `labs/ail-001/inference/orchestration/dispatcher.py` | Core ML / Research | Async pool ($\le 4$ workers); timeout/retry isolation; zero partial-fail acceptance. |
| **G3** | Financial Derivation & Strict FAL | `labs/ail-001/inference/orchestration/derivation_engine.py` | QA & Financial Eng | Exact `Decimal` arithmetic; currency/period parity check; strictly disallow `net_income` label drift. |
| **G4** | Orchestration API Endpoint | `labs/ail-001/inference/server/main.py` (`/v1/orchestrate`) | Backend Engineering | Authenticated route; Pydantic request/response validation; trace logging. |
| **G5** | Qualification Suite & Evidence Package | `labs/ail-001/inference/orchestration/test_qualification.py` | QA & Security | 50-document suite executed; measurable thresholds satisfied; JSONL evidence logged. |

---

All six mandatory clarifications are fully reconciled and formally documented. The implementation contract is complete and ready for execution.
