# AF-EXT-SIGNALS-005 — Gate 005 Closure Package
## Cross-Lifecycle Consistency, Governance Event Propagation & Recovery Integrity

**Programme:** AlphaForge Institutional Intelligence Platform  
**Reference:** AF-EXT-SIGNALS-005-ADD-001  
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Baselines:** `AF-EXT-PROVIDERS-001/002/004`, `AF-EXT-SIGNALS-003/004/005`

---

## 1. Revised Five-Lifecycle Transition Matrix

| Lifecycle | States | Authoritative Owner |
|---|---|---|
| **Event Processing** | `RECEIVED → AUTHENTICATED → INTEGRITY_VERIFIED → NORMALIZED \| REJECTED_INGESTION` | Ingestion Gateway / Integrity Service |
| **Qualification** | `PENDING_QUALIFICATION → QUALIFIED \| QUARANTINED \| REJECTED` | Qualification Engine |
| **Supervisory Decision** | `UNDER_REVIEW → APPROVED \| REJECTED \| DEFERRED \| INVALIDATED` | Supervisory Engine (Risk Veto enforced) |
| **Publication** | `UNPUBLISHED → PUBLISHED → WITHDRAWN \| EXPIRED` | Signal Publication Service |
| **Execution Auth** | `NOT_REQUESTED → PENDING_EXECUTION_AUTH → EXECUTION_AUTHORIZED \| EXECUTION_DENIED \| EXECUTION_REVOKED` | Execution Authorization Service |

---

## 2. Identity Resolution & Qualification Contract (Amendment A)

| Identity State | Definition | Treatment |
|---|---|---|
| `NATIVE` | Direct match to canonical AlphaForge identity | Eligible |
| `RESOLVED` | Mapped via verified mapping with provenance | Eligible per mapping policy |
| `AMBIGUOUS` | Multiple plausible canonical identities | `QUARANTINED` |
| `UNRESOLVED` | No reliable canonical mapping | `QUARANTINED` or `REJECTED` |

Only events passing provider eligibility, credential validity, per-use-case/jurisdiction licensing, active licensing version, integrity, freshness, deduplication, and `NATIVE`/`RESOLVED` identity may transition to `QUALIFIED`.

---

## 3. Supervisory Approval Evidence Contract (Amendment B)

Every approval snapshot records: `governanceDecisionId`, `internalSignalId`, `assessmentIds[]`, `assessmentVersions[]`, `quantAssessmentId`, `macroAssessmentId`, `adversarialAssessmentId`, `riskAssessmentId`, `riskPolicyVersion`, `evidenceSnapshotId`, `confidenceModelVersion`, `decisionActor`, `decisionTimestamp`, `decisionReason`, `decisionStatus`.
- **Risk Veto:** Positive Quant/Macro/Adversarial assessments **cannot** override a mandatory Risk rejection.
- **Approval Invalidation:** Triggered if a mandatory assessment is invalidated/stale, evidence becomes untrustworthy, or risk policy changes materially.

---

## 4. Versioned Governance Event Bus & Recovery (Amendment C)

- **Envelope:** `governanceEventId`, `schemaVersion` (`"1.0"`), `eventType`, `aggregateType`, `aggregateId`, `aggregateVersion`, `targetIds[]`, `reasonCode`, `actor`, `governanceDecisionId`, `licensingVersion`, `occurredAt`, `recordedAt`, `effectiveAt`, `correlationId`, `causationId`.
- **Delivery & Ordering:** At-least-once via transactional outbox + consumer inbox idempotency; per-aggregate ordering; stale `aggregateVersion` events rejected so older replays never restore withdrawn publications or revoked authorizations; dead-letter queue with audited replay.

---

## 5. Execution Authorization Safety (Amendment D)

- **Fail-Closed:** If authorization state cannot be verified, order submission fails closed.
- **Order State Treatment:**
  - *Pending / Authorized (not submitted):* Prevent submission / revoke authorization.
  - *Submitted (unfilled):* Invoke separately governed cancellation/risk procedure.
  - *Partially filled:* Revoke remaining authorization + invoke risk review.
  - *Fully filled:* Preserve execution history; apply separate position-risk controls (`EXECUTION_REVOKED` never auto-reverses filled trades).
- **Scope:** `executionAuthorizationId`, `internalSignalId`, `portfolioScope`, `instrumentScope`, `riskPolicyVersion`, `issuedAt`, `expiresAt`, `revocationStatus`, `governanceDecisionId`.

---

## 6. Provider Compromise-Window & Dependency Graph (Amendments E & H)

- **Compromise Record:** `lastKnownGoodAt`, `firstSuspectedAt`, `confirmedCompromiseStartAt`, `detectedAt`, `keyRevokedAt`, `investigationStatus`, `affectedCredentialId`, `affectedEventIds[]`. Evaluates both **event occurrence time** and **platform ingestion time**.
- **Many-to-Many Lineage:** `Provider → Credential → External Event → Canonical Event → Evidence Record → Assessment(s) → Governance Decision → Internal Signal → Publication → Execution Authorization → Order Reference` (retaining relationship validity periods).

---

## 7. Invalidation, Withdrawal, Expiry & Deletion (Amendments F & G)

- **Invalidation (`INVALIDATED`):** Evidence/assessment untrustworthy (`DATA_INTEGRITY_FAILURE`, `CREDENTIAL_COMPROMISE`, `EVIDENCE_CORRECTION`, `SOURCE_AUTHENTICITY_FAILURE`, `ASSESSMENT_INVALIDATED`).
- **Withdrawal (`WITHDRAWN`):** Published signal retracted from active `/signals` (`LICENSING_REVOKED`, `DATA_INTEGRITY_FAILURE`, `CREDENTIAL_COMPROMISE`, `SUPERVISORY_REVERSAL`, `DEPENDENCY_INVALIDATED`).
- **Expiry:** `providerExpiresAt`, `platformExpiresAt`, and `licensingExpiresAt` evaluated independently.
- **Deletion Protocol:** `DELETION_REQUESTED → DELETION_SCOPE_IDENTIFIED → DELETION_IN_PROGRESS → DELETION_VERIFICATION → DELETION_COMPLETED | DELETION_EXCEPTION_RECORDED` across raw payloads, normalized records, derived artifacts, caches, replicas, search indexes, feature stores, embeddings, and backups.

---

## 8. Acceptance Traceability (`AC-23` – `AC-33`) & Ownership

- **`AC-23` – `AC-33`:** Covered across cross-lifecycle consistency (`AC-23`), compromise-window isolation (`AC-24`), execution revocation (`AC-25`), licensing version traceability (`AC-26`), auditable deletion (`AC-27`), bus replay (`AC-28`), event ordering (`AC-29`), assessment invalidation (`AC-30`), expiry-source separation (`AC-31`), authorization race protection (`AC-32`), and recovery integrity (`AC-33`).
- **Unresolved / Carry-Forward:** Specific retry/backoff timings, dead-letter SLA thresholds, and legal-hold retention windows per jurisdiction remain `OPEN` for Architecture, Legal, and QA sign-off prior to implementation authorization.
