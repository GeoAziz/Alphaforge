# AF-EXT-SIGNALS-003 — Consolidated Design Specification
## External-to-Internal Signal Lifecycle & Trust Boundary

**Programme:** AlphaForge Institutional Intelligence Platform  
**Reference:** AF-EXT-SIGNALS-003  
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Scope:** `/external-signals` (Intake & Governance) and `/signals` (Approved Intelligence Terminal)

---

## 1. Trust-Boundary & Service Interaction Architecture

```mermaid
flowchart LR
    EXT["External Provider"] --> GW["Ingestion Gateway"]
    GW --> INT["Event Integrity Service"]
    INT --> LIC["Provider Registry & Licensing"]
    LIC --> NORM["Normalization Engine"]
    NORM --> QUAL["Qualification & Conflict Engine"]
    QUAL -->|Uncertain / Conflict| QUAR["Quarantine Service"]
    QUAL -->|Eligible| SUP["Supervisory Intelligence Engine"]
    SUP -->|APPROVED| PUB["Signal Publication Service"]
    PUB --> UI_SIG["/signals Terminal"]
    PUB --> JRN["Signal Journal"]
    PUB -.->|Independent Gate| EXEC["Execution Authorization Service"]
```

- **Three Separate Control Domains:**
  1. **Ingestion Controls:** Auth, token scope, schema validation, rate limits, duplicate detection, cooldowns.
  2. **Signal Qualification Controls:** Provider eligibility, freshness, independent AlphaForge confidence, licensing, cross-source consistency.
  3. **Execution Controls:** Position limits, portfolio exposure, order authorization, kill switches (never granted via ingestion config).

---

## 2. 13-Step End-to-End Lifecycle & State Transitions

1. `SUBMITTED` → 2. `AUTHENTICATED` → 3. `INTEGRITY_CHECKED` → 4. `LICENSING_VERIFIED` → 5. `NORMALIZED` → 6. `QUALIFIED`
- Branch A (Uncertain/Conflict): `QUARANTINED` (`FALLBACK_UNCERTAIN`, `CONFLICT_UNRESOLVED`, `INSUFFICIENT_EVIDENCE`, invalid/stale/unlicensed) → Manual/Authorized Resolution → `REJECTED` or `QUALIFIED`.
- Branch B (Eligible): 8. `SUPERVISORY_REVIEW` → 9. `QUANT_MACRO_ADVERSARIAL_RISK` → 10. `APPROVED` (or `REJECTED`) → 11. `PUBLISHED` (separate transition to `/signals`) → 13. `JOURNALED`.
- **Fail-Closed Rule:** Any failure in auth, integrity, or licensing halts progression; no UI action alone may infer a state transition.

---

## 3. 8-ID Provenance & API Contract Separation

Every lifecycle object has a distinct, non-reusable identifier:
1. `externalEventId` (provider native ID)
2. `providerId` (registry ID)
3. `canonicalEventId` (AlphaForge immutable journal ID)
4. `internalSignalId` (AlphaForge-evaluated signal ID)
5. `assessmentId` (Quant/Macro/Adversarial/Risk assessment ID)
6. `governanceDecisionId` (Supervisory approval/rejection ID)
7. `publicationId` (Downstream `/signals` publication ID)
8. `executionAuthorizationId` (Independent execution gate ID)

---

## 4. Acceptance & Negative-Path Test Matrix (`AC-01` – `AC-12`)

| ID | Requirement | Verification Scenario |
|---|---|---|
| `AC-01` | External alerts cannot directly create published signals | Webhook POST never writes to `/signals` publication store |
| `AC-02` | Provider confidence distinct from AlphaForge confidence | 95% provider confidence stored as metadata; AlphaForge confidence derived independently |
| `AC-03` | Unlicensed use cases blocked | `PENDING` / `PROHIBITED` blocks publication even if technically valid |
| `AC-04` | Uncertain events enter quarantine | Missing `sourceEventId` (`FALLBACK_UNCERTAIN`) routes to Quarantine Queue |
| `AC-05` | Conflicting events cannot silently resolve | Contradictory `LONG` vs `SHORT` emits `CONFLICT_UNRESOLVED` |
| `AC-06` | Duplicate/replayed events deterministic | Exact replay deduplicated; legitimate revision linked via `supersedesEventId` |
| `AC-07` | Traceable source provenance | `/signals` item links back through all 8 IDs to `rawEvidenceRef` |
| `AC-08` | Approval and publication distinct | `APPROVED` signal requires explicit `Signal Publication Service` transition to `PUBLISHED` |
| `AC-09` | Execution independent of publication | `PUBLISHED` signal has no `executionAuthorizationId` until Execution Service approves |
| `AC-10` | Auditable consequential decisions | Quarantine, approval, publication, and suspension emit immutable audit records |
| `AC-11` | Provider suspension blocks future ingestion | Suspended `providerId` fails closed at Ingestion Gateway (`403`) |
| `AC-12` | Failure/recovery cannot bypass controls | Gateway/worker restart replays from journal without skipping supervisory checks |

---

## 5. Proposed Resolutions for the 10 Outstanding Decisions

1. **Qualification before webhook activation:** Non-production sandbox testing allowed under `RESEARCH_ONLY` token; production webhook requires full qualification.
2. **Licensing source-of-truth:** `Provider Registry` backed by Legal-signed use-case dispositions.
3. **Conflicting provider weighting:** Weight by independent reference-price alignment + Quant/Macro context, never raw reputation alone; emit `CONFLICT_UNRESOLVED` when inconclusive.
4. **Human approval transitions:** Quarantine resolution (`FALLBACK_UNCERTAIN`, `CONFLICT_UNRESOLVED`) and initial provider commercial activation.
5. **Mandatory evidence for `APPROVED`:** Validated schema, cleared licensing, fresh reference price, and Quant/Risk supervisory pass.
6. **`APPROVED` → `PUBLISHED` gate:** Publication-specific licensing clearance (`derivedSignalPublication: PERMITTED`) + active `/signals` slot.
7. **Provider suspension impact:** Halts new ingestion immediately; existing `PUBLISHED` signals remain in journal with `PROVIDER_SUSPENDED` notice.
8. **Post-revocation retention:** Purge raw vendor payloads per contract; retain anonymized AlphaForge evaluation/audit lineage where legally permitted.
9. **Stale/delayed evidence:** Enforced via `platformExpiresAt` + `PLATFORM_GOVERNANCE_EVENT` (`EXPIRED`).
10. **Publication-to-execution contract:** Separate `ExecutionAuthorizationRequest` evaluated against portfolio limits, exposure, and kill switches.
