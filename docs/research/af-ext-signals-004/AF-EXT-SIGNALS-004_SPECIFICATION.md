# AF-EXT-SIGNALS-004 — Lifecycle Integrity, Licensing Revocation & Publication Withdrawal Specification

**Programme:** AlphaForge Institutional Intelligence Platform  
**Reference:** AF-EXT-SIGNALS-004  
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Reconciled Against:** `AF-EXT-PROVIDERS-001`, `AF-EXT-PROVIDERS-002`, `AF-EXT-PROVIDERS-004`, `AF-EXT-SIGNALS-003`

---

## 1. Independent Lifecycle Models (Separated Governance)

1. **Event Processing:** `RECEIVED` → `AUTHENTICATED` → `INTEGRITY_VERIFIED` → `NORMALIZED` (or `REJECTED_INGESTION`).
2. **Qualification:** `PENDING_QUALIFICATION` → `QUALIFIED` | `QUARANTINED` (`FALLBACK_UNCERTAIN`, `CONFLICT_UNRESOLVED`, `INSUFFICIENT_EVIDENCE`, `STALE`).
3. **Supervisory Decision:** `UNDER_REVIEW` → `APPROVED` | `REJECTED` | `DEFERRED`.
4. **Publication:** `UNPUBLISHED` → `PUBLISHED` → `WITHDRAWN` | `EXPIRED`.
5. **Execution Authorization:** `NOT_REQUESTED` → `PENDING_EXECUTION_AUTH` → `EXECUTION_AUTHORIZED` | `EXECUTION_DENIED` | `EXECUTION_REVOKED`.

---

## 2. End-to-End Licensing Enforcement

Licensing is enforced as a **hard, non-compensable gate** at every stage—not only at ingestion:
- **Ingestion:** `access`
- **Enrichment & Analytics:** `storage`, `analysis`, `modelTraining`
- **Downstream Exposure:** `display`, `derivedSignalPublication`, `redistribution`
- **Retention:** `postTerminationRetention`

---

## 3. Provider Suspension & Incident Classification

| Incident Type | Trigger | Impact on New Ingestion | Impact on Previously Published Signals |
|---|---|---|---|
| **Administrative Suspension** | Policy / billing / SLA breach | Blocked (`403`) | Retained in journal; flagged for supervisory review |
| **Licensing Revocation** | ToS / MSA termination or legal hold | Blocked (`403`) | Immediate `WITHDRAWN` (`LICENSING_REVOKED`) if display/publication rights lost |
| **Credential Compromise** | Leaked secret / unauthorized key use | Immediate key revocation | Quarantine/withdraw events within compromise window |
| **Data-Integrity Incident** | Spoofed/corrupted/tampered payloads | Blocked (`403`) | Immediate `INVALIDATED` / `WITHDRAWN` (`DATA_INTEGRITY_FAILURE`) |

---

## 4. Evidence Retention & Auditable Deletion

- Every dataset carries `retentionPeriodDays`, `legalBasis`, and `deletionObligation`.
- **Anonymization is not blanket permission:** Derived intelligence must still be purged if contractually required upon termination.
- Every deletion emits an immutable `DELETION_AUDIT_EVENT` (`targetRef`, `legalBasis`, `deletedAt`, `executedBy`, `verificationHash`).

---

## 5. Confidence Governance

- **External Confidence:** Preserved strictly as `sourceConfidence` metadata.
- **AlphaForge Confidence:** Independently derived (`alphaforgeConfidence` + `uncertaintyInterval` + `calibrationVersion`), gated by minimum sample size, out-of-sample validation, and regime coverage. If evidence is insufficient, AlphaForge confidence is explicitly `UNAVAILABLE`.

---

## 6. Publication Withdrawal Lifecycle

- **Transition:** `PUBLISHED` → `WITHDRAWN` (never deleted).
- **Reason Codes:** `LICENSING_REVOKED`, `DATA_INTEGRITY_FAILURE`, `CREDENTIAL_COMPROMISE`, `SUPERVISORY_REVERSAL`, `EVIDENCE_EXPIRED`.
- **UI Rule:** A `WITHDRAWN` signal is immediately removed from active `/signals` discovery and retained only in the immutable historical audit journal.

---

## 7. Extended Acceptance Register (`AC-13` – `AC-22`)

| ID | Requirement | Verification Scenario |
|---|---|---|
| `AC-13` | Licensing enforced at enrichment & publication | `derivedSignalPublication: PENDING` blocks `/signals` even if `access: PERMITTED` |
| `AC-14` | Licensing revocation withdraws active signals | Revoking `display` transitions `PUBLISHED` → `WITHDRAWN` (`LICENSING_REVOKED`) |
| `AC-15` | Credential compromise isolates window | Compromised secret revokes key and quarantines/withdraws affected window |
| `AC-16` | Data-integrity incident invalidates signals | Tampered payload triggers `DATA_INTEGRITY_FAILURE` withdrawal |
| `AC-17` | Withdrawn signals excluded from active `/signals` | `WITHDRAWN` signals never appear in active discovery |
| `AC-18` | Auditable deletion evidence | Post-termination purge emits immutable `DELETION_AUDIT_EVENT` |
| `AC-19` | Replay recovery preserves governance gates | Replayed events cannot bypass licensing or supervisory checks |
| `AC-20` | Evidence expiry transitions disposition | Expired evidence emits `PLATFORM_GOVERNANCE_EVENT` (`EXPIRED`) |
| `AC-21` | Confidence provenance & uncertainty | `sourceConfidence` never overwrites `alphaforgeConfidence`; insufficient data yields `UNAVAILABLE` |
| `AC-22` | Execution authorization scope | `EXECUTION_AUTHORIZED` requires independent portfolio/risk approval |
