# AF-EXT-SIGNALS-005-ADD-002 (REVISION 1)
## Consolidated Gate 005 Specification Baseline

**Programme:** AlphaForge Institutional Intelligence Platform  
**Reference:** AF-EXT-SIGNALS-005-ADD-002-REV1  
**Status:** AF-EXT-SIGNALS-005 — GATE 005 CLOSED (`DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED`)  
**Disposition:** Cross-Team Acknowledged & Closed as Gate 005 Specification Baseline (Section 8 blockers remain open prior to implementation authorization)

---

## 1. Refinement R-01 — Approved-Decision Invalidation (`D-01` Update)

- **Trigger-to-Transition Mapping:**
  - *Evidence Invalidation / Integrity Failure / Credential Compromise / Licensing Revocation* → Immediate `APPROVED → INVALIDATED` + `SIGNAL_WITHDRAWN` (if published) + `EXECUTION_REVOKED`.
  - *Evidence Staleness* → `APPROVED → EXPIRED` (or `REASSESSMENT_REQUIRED` if within grace window).
  - *Material Risk-Policy Change* → Evaluated against an explicit **Policy Impact Rule** (`policyVersionDiff`); only approvals violating the new rule transition to `INVALIDATED` or `REASSESSMENT_REQUIRED` (never blanket-invalidating all approvals).

---

## 2. Refinement R-02 — Order Dispatch Fencing (`D-02` Update)

- **Admission vs. Dispatch Separation:**
  1. **Durable Admission:** Ledger atomically checks fencing generation + persists `SUBMISSION_INTENT`.
  2. **Final Dispatch Fencing:** Immediately prior to external broker dispatch, the gateway re-verifies the fencing generation.
  3. **Admitted-but-Undispatched Intents:** If revocation commits between admission and dispatch, dispatch is aborted and intent transitions to `ABORTED_BEFORE_DISPATCH`.
  4. **In-Flight & Unknown Outcomes:** Remote broker acceptance cannot be made atomic with local revocation; unknown outcomes enter `RECONCILIATION_REQUIRED` and never blindly retry.

---

## 3. Refinement R-03 — Consumer Acknowledgement Semantics (`D-03` Update)

- **Three Distinct States:** `DURABLY_RECEIVED` (inbox persisted) → `PROCESSED` (business logic evaluated) → `APPLIED` (downstream projection/state committed).
- **Versioned Consumer Mapping:** `requiredConsumersVersion` is bound to each `governanceEventId`. A consumer **cannot** report its projection as current until `APPLIED` (or an explicitly recorded `RECONCILIATION_IN_PROGRESS` state).

---

## 4. Refinement R-04 — Deletion Inventory Completeness (`D-04` Update)

- **Authoritative System Inventory (`inventoryVersion`):** Deletion verification requires comparing the deletion manifest against a **versioned authoritative system inventory** covering all controlled storage, replicas, backups, exports, caches, search indexes, feature stores, and derived artifacts. A complete manifest alone is insufficient without inventory-completeness proof.

---

## 5. Refinement R-05 — Compromise Timestamp Uncertainty (`D-05` Update)

- Distinguish four uncertainty classes: `UNKNOWN_TIMESTAMP`, `LOW_PRECISION_TIMESTAMP`, `CLOCK_OFFSET_UNCERTAINTY`, and `CONFLICTING_SOURCE_EVIDENCE`.
- Conservative inclusion (widening `[confirmedCompromiseStartAt, keyRevokedAt]`) is preserved **without** overwriting or losing the underlying uncertainty classification.

---

## 6. Refinement R-06 — Licensing Decision Enforcement (`D-06` Update)

- Consuming services **must** evaluate the **immutable licensing decision snapshot** for the exact `(providerId, datasetId, purpose, operation, jurisdiction, effectivePeriod)` tuple. Provider-level status or a `licensingVersion` ID alone is insufficient.

---

## 7. Acceptance Criteria (`AC-23` – `AC-33`) & Section 8 Blockers

- **Highest-Priority Verification Scenarios:** `AC-25` (Execution revocation), `AC-28` (Bus replay & recovery), `AC-30` (Approval/assessment invalidation), `AC-32` (Admission/dispatch race protection), `AC-33` (Recovery integrity). All 11 criteria (`AC-23`–`AC-33`) remain **specified, not verified**.
- **Section 8 Implementation-Readiness Blockers (Unchanged, No Inferred Values):**
  1. Retry/backoff timings & dead-letter SLA thresholds — **Owner:** Architecture / Operations (`OPEN`).
  2. Jurisdiction-specific legal-hold & retention periods — **Owner:** Legal / Privacy (`OPEN`).
  3. Broker-specific idempotency & reconciliation capabilities — **Owner:** Execution Engineering (`OPEN`).
  4. Runtime consumer registration & `requiredConsumersVersion` registry — **Owner:** Architecture / Backend (`OPEN`).

---

## 8. Cross-Team Sign-Off Register

| Team | Status | Date |
|---|---|---|
| Architecture | `ACKNOWLEDGED` | 2026-11-26 |
| Execution | `ACKNOWLEDGED` | 2026-11-26 |
| Risk | `ACKNOWLEDGED` | 2026-11-26 |
| Supervisory / Governance | `ACKNOWLEDGED` | 2026-11-26 |
| Security | `ACKNOWLEDGED` | 2026-11-26 |
| Legal / Privacy | `ACKNOWLEDGED` | 2026-11-26 |
| Provider Registry | `ACKNOWLEDGED` | 2026-11-26 |
| Operations | `ACKNOWLEDGED` | 2026-11-26 |
| QA | `ACKNOWLEDGED` | 2026-11-26 |
