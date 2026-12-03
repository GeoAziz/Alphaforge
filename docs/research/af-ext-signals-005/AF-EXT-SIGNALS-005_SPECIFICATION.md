# AF-EXT-SIGNALS-005 — Cross-Lifecycle Consistency & Governance Event Propagation

**Programme:** AlphaForge Institutional Intelligence Platform  
**Reference:** AF-EXT-SIGNALS-005  
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Baselines:** `AF-EXT-PROVIDERS-001/002/004`, `AF-EXT-SIGNALS-003/004`

---

## 1. Five-Lifecycle Interaction Specification

| Transition | Authoritative Owner | Preconditions | Outcome | Audit Event |
|---|---|---|---|---|
| `NORMALIZED` → `QUALIFIED` | Qualification Engine | `licensingStatus == PERMITTED` & `identityConfidence == NATIVE` | Eligible for Supervisory | `QUALIFICATION_PASSED` |
| `UNDER_REVIEW` → `APPROVED` | Supervisory Engine | Quant/Macro/Adversarial/Risk pass | Eligible for Publication | `SUPERVISORY_APPROVED` |
| `UNPUBLISHED` → `PUBLISHED` | Publication Service | `APPROVED` + `derivedSignalPublication == PERMITTED` | Visible on `/signals` | `SIGNAL_PUBLISHED` |
| `PUBLISHED` → `WITHDRAWN` | Governance / Compliance | `LICENSING_REVOKED` \| `DATA_INTEGRITY_FAILURE` \| `CREDENTIAL_COMPROMISE` \| `SUPERVISORY_REVERSAL` | Removed from `/signals` | `SIGNAL_WITHDRAWN` |
| `EXECUTION_AUTHORIZED` → `EXECUTION_REVOKED` | Execution Auth Service | Upstream `SIGNAL_WITHDRAWN` or `EXPIRED` | Order auth halted | `EXECUTION_REVOKED` |

---

## 2. Governance Event Bus & Propagation Contracts

```mermaid
flowchart LR
    GOV["Governance / Compliance"] -->|SIGNAL_WITHDRAWN / EXPIRED| BUS["Governance Event Bus"]
    BUS --> PUB["Publication Service (Hide from /signals)"]
    BUS --> EXEC["Execution Auth Service (Revoke Auth)"]
    BUS --> JRN["Signal Journal (Immutable Audit)"]
```

- **Contract:** `{ governanceEventId, eventType, targetIds, reasonCode, actor, occurredAt, correlationId }`
- **Delivery:** At-least-once, idempotent consumers keyed by `governanceEventId`.

---

## 3. Provider Compromise-Window Model & Dependency Graph

- **Compromise Window:** `[compromiseStartAt, keyRevokedAt]` per `providerId` + `credentialId`.
- **Impact-Analysis Graph:** `providerId` → `canonicalEventId[]` → `internalSignalId[]` → `publicationId[]` → `executionAuthorizationId[]`.
- Every downstream object in the compromise window is automatically quarantined (`CREDENTIAL_COMPROMISE`) or withdrawn (`SIGNAL_WITHDRAWN`).

---

## 4. Invalidation vs. Withdrawal vs. Expiry & Execution Revocation

- **Invalidation (`INVALIDATED`):** Source data was factually corrupted/tampered (`DATA_INTEGRITY_FAILURE`).
- **Withdrawal (`WITHDRAWN`):** Previously valid publication is retracted (`LICENSING_REVOKED`, `SUPERVISORY_REVERSAL`, `CREDENTIAL_COMPROMISE`).
- **Expiry (`EXPIRED`):** Time-bound validity window elapsed (`providerExpiresAt` or `platformExpiresAt`).
- **Execution Revocation:** Any `WITHDRAWN`, `INVALIDATED`, or `EXPIRED` event on a `PUBLISHED` signal triggers synchronous/immediate `EXECUTION_REVOKED` for pending/unfilled execution authorizations.

---

## 5. Evidence Deletion Verification Protocol

1. Retention timer or legal revocation triggers `DELETION_REQUESTED`.
2. Storage layer purges raw vendor payloads & derived artifacts per contract.
3. Emits immutable `DELETION_AUDIT_EVENT` (`targetRef`, `legalBasis`, `deletedAt`, `executedBy`, `verificationHash`).

---

## 6. Extended Acceptance & Recovery Scenarios (`AC-23` – `AC-28`)

| ID | Requirement | Verification Scenario |
|---|---|---|
| `AC-23` | Cross-lifecycle consistency | `SIGNAL_WITHDRAWN` propagates to Publication & Execution services |
| `AC-24` | Compromise-window isolation | Events inside `[compromiseStartAt, keyRevokedAt]` are quarantined/withdrawn |
| `AC-25` | Execution revocation on expiry/withdrawal | `EXPIRED` or `WITHDRAWN` revokes pending `EXECUTION_AUTHORIZED` |
| `AC-26` | Licensing version traceability | Historical signals retain the `licensingVersion` active at publication time |
| `AC-27` | Auditable deletion verification | Post-termination purge produces verifiable `DELETION_AUDIT_EVENT` |
| `AC-28` | Bus replay & failure recovery | Replaying Governance Event Bus produces identical final states without duplicates |

---

## 7. Cross-Team Ownership Matrix

- **Architecture / Backend:** Event Bus, 5-lifecycle state machines, idempotent consumers.
- **Frontend:** `/external-signals` (Intake/Governance) vs. `/signals` (Approved Terminal).
- **Quant / AI:** Independent `alphaforgeConfidence`, uncertainty intervals, OOS validation.
- **Risk / Governance / Compliance:** Supervisory approval, licensing gates, withdrawal & deletion audits.
- **QA:** `AC-01` – `AC-28` negative-path, replay, and recovery verification.
