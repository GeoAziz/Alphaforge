# AF-EXT-SIGNALS-005-ADD-002 — Final Closure Clarification & Decision Register

**Programme:** AlphaForge Institutional Intelligence Platform
**Reference:** AF-EXT-SIGNALS-005-ADD-002
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED
**Disposition:** Standalone consolidated Gate 005 specification submitted for final cross-team review; implementation-readiness blockers remain open.
**Baseline:** AF-EXT-SIGNALS-005 Gate Closure Package (`AF-EXT-SIGNALS-005-ADD-001`), AF-EXT-SIGNALS-005 Specification, and the cited AF-EXT-PROVIDERS-001/002/004 and AF-EXT-SIGNALS-003/004 baselines.
**Precedence:** This ADD-002 is the review submission and consolidates the operative Gate 005 controls relevant to closure. It preserves the accepted architecture and incorporates its unchanged invariants in Section 1.1. For the seven closure clarifications and AC-23–AC-33, this document is authoritative over any shorter summary in ADD-001. ADD-001 remains the historical accepted baseline and is not being resubmitted or rewritten.

## 1. Scope and Governance Boundary

This addendum closes specification ambiguities for:

1. Invalidation of an already `APPROVED` supervisory decision.
2. Final authorization check and order-submission race protection.
3. Partial governance-event propagation and incomplete-consumer recovery.
4. Deletion-verification evidence.
5. Provisional and retrospectively revised compromise windows.
6. Complete historical licensing decision scope.
7. AC-23–AC-33 end-to-end traceability.

It does not authorize implementation, migrations, provider activation, production ingestion, live integrations, publication, or execution. No external endpoint or credential was exercised to prepare this specification. Retry/backoff timings, dead-letter SLA thresholds, and jurisdiction-specific legal-hold retention windows remain explicit blockers in Section 8.

### 1.1 Consolidated Gate 005 Contract

The following accepted controls remain in force alongside the seven clarifications below. This restatement makes ADD-002 independently reviewable; it does not change lifecycle ownership or architecture.

| Domain | Operative requirement | Authoritative owner |
|---|---|---|
| Event processing | `RECEIVED → AUTHENTICATED → INTEGRITY_VERIFIED → NORMALIZED` or `REJECTED_INGESTION`; failures in authentication, integrity, or licensing fail closed. | Ingestion Gateway / Integrity Service |
| Qualification | `PENDING_QUALIFICATION → QUALIFIED \| QUARANTINED \| REJECTED`. Qualification requires provider/credential eligibility, applicable per-use-case and jurisdiction rights, integrity, freshness, deduplication, and `NATIVE` or provenance-backed `RESOLVED` identity. Ambiguous identity is quarantined. | Qualification Engine |
| Supervisory decision | `UNDER_REVIEW → APPROVED \| REJECTED \| DEFERRED \| INVALIDATED`. Every approval binds an immutable evidence/assessment snapshot and versions; mandatory Risk veto cannot be overridden by positive non-risk assessments. | Supervisory Engine / Risk |
| Publication | `UNPUBLISHED → PUBLISHED → WITHDRAWN \| EXPIRED`. Approval and publication are distinct; publication additionally requires current display/derived-publication rights. Withdrawn or expired items are absent from active `/signals` but remain in permitted audit history. | Signal Publication Service |
| Execution authorization | `NOT_REQUESTED → PENDING_EXECUTION_AUTH → EXECUTION_AUTHORIZED \| EXECUTION_DENIED \| EXECUTION_REVOKED`. Execution is independent of ingestion, approval, and publication; authorization is scoped to signal, portfolio, instrument, risk-policy version, and validity period. | Execution Authorization Service |
| Governance events | Versioned immutable envelope; transactional outbox, at-least-once delivery, consumer inbox idempotency, per-aggregate ordering, stale-version rejection, and audited replay. Partial delivery is not completion; see Section 3. | Governance Event Producer / Bus and each consumer |
| Invalidation, withdrawal, expiry | Invalidation records untrustworthy evidence/assessment; withdrawal removes an active publication; provider, platform, and licensing expiries are independent gates. Filled execution history is never erased or auto-reversed. | Supervisory, Publication, Execution, Legal as applicable |
| Deletion | `DELETION_REQUESTED → DELETION_SCOPE_IDENTIFIED → DELETION_IN_PROGRESS → DELETION_VERIFICATION → DELETION_COMPLETED \| DELETION_EXCEPTION_RECORDED`. Scope includes controlled copies and derived artifacts; completion evidence is governed by D-04. | Data/Storage Engineering / Legal |
| Provenance | Preserve many-to-many lineage from provider/credential and external/canonical events through evidence, assessments, governance decision, internal signal, publication, authorization, and order references, including relationship validity periods. | Architecture / owning service |

## 2. Decision Register

Each decision below records the requested outcome, basis, verification status, confidence, AlphaForge impact, owner, dependencies, resolution, and implementation-blocking status.

### D-01 — Invalidate an Already Approved Supervisory Decision

- **Decision:** An `APPROVED` supervisory decision may transition to `INVALIDATED` through a new immutable governance event. The original decision and its approval snapshot are never edited or deleted. The invalidation event references the original `governanceDecisionId`, its evidence/assessment dependencies, the invalidation reason, actor, effective time, and the replacement event/version.
- **Triggers:** Mandatory assessment or evidence invalidation/staleness; evidence integrity or source-authenticity failure; credential compromise affecting relied-upon evidence; material risk-policy change; or a licensing change that invalidates the decision's permitted use.
- **Propagation:** Invalidation immediately makes the decision ineligible for new publication and new execution authorization. If already published, publish `SIGNAL_WITHDRAWN` with the applicable reason and remove the signal from active discovery. Any linked execution authorization is fenced/revoked; already-submitted orders and fills follow the separate order-state treatment in D-02 and the existing Gate 005 execution policy.
- **Re-review:** A subsequent review creates a new decision ID and a fresh evidence snapshot. It may not reactivate or overwrite the invalidated approval. A new approval must independently pass all current gates before a new publication event.
- **Evidence/source:** Gate 005 Closure Package §3 states approval invalidation triggers; §7 defines invalidation and withdrawal. ADD-001 did not fully define an invalidation transition from an already approved state or the immutable replacement linkage.
- **Status / confidence:** `SPECIFIED`; high confidence as a governance invariant; runtime behavior remains `UNVERIFIED`.
- **Impact:** Prevents invalid evidence from sustaining an apparently valid approval.
- **Owner / dependencies:** Supervisory/Governance owns the decision event; Risk owns mandatory veto conditions; Publication and Execution Authorization consumers must enforce it. Depends on event schema and consumer recovery rules in D-03.
- **Recommended resolution:** Adopt as final specification clarification and add AC-30.
- **Blocks implementation?** Yes, until the invalidation event contract and consumer behavior are represented in approved implementation tests.

### D-02 — Atomic Authorization Validation and Order-Submission Race Protection

- **Decision:** All order submissions pass through one authoritative Execution Gateway and a linearizable Authorization Ledger. The ledger is the serialization point for authorization eligibility, fencing generations, and durable submission intents. It binds the authorization ID, signal/decision IDs, portfolio and instrument scopes, risk-policy version, current governance aggregate versions, authorization generation, expiry, unique `clientOrderId`, and a durable `SUBMISSION_INTENT`.
- **Admission protocol:**
  1. Governance invalidation, withdrawal, licensing revocation, expiry, or other authorization-affecting decisions must first establish a fail-closed barrier in the Authorization Ledger. In one ledger transaction, record the governance event/version, advance the affected authorization fencing generation (or place the affected scope in `HOLD`), and write its outbox record. The event is not reported as effective for execution until this barrier commits. If the barrier cannot be confirmed, the affected authorization scope remains `HOLD`; no new order admission is allowed.
  2. Before admission, the gateway verifies within the ledger's authoritative transaction that authorization is active, unexpired, unrevoked, correctly scoped, not superseded, and current against all required governance/licensing versions. A stale or unavailable dependency fails closed.
  3. In that same serialization transaction, atomically compare the current fencing generation and persist `SUBMISSION_INTENT` with a unique idempotency key. This successful ledger commit is the **order-admission linearization point**. Validation and durable intent creation MUST NOT be split into an unguarded check-then-submit sequence.
  4. Only the gateway may dispatch an admitted intent. It uses `clientOrderId` as the venue/broker idempotency key where supported. It durably records the request, response, venue order reference, and resulting order state.
  5. If revocation/barrier serializes first, the stale generation fails and no intent is admitted. If admission serializes first, the intent is potentially submitted and must be reconciled; a timeout does not prove non-submission.
  6. On timeout or connection loss after intent creation, query/reconcile by `clientOrderId` or venue order reference before any retry. Never blindly issue a second order. If the venue lacks idempotency/query support, fail closed for retries and escalate to the separately governed manual reconciliation path.
- **Distributed boundary:** No local authorization check can make a remote broker accept/reject an order atomically with an AlphaForge revocation. An order admitted before revocation may be accepted remotely after the revocation event due to network delay. The system MUST record this as an in-flight race, prevent later admissions, reconcile broker state, and invoke the established cancel/risk procedure for accepted unfilled or partially filled orders. Filled trades remain historical facts and are not automatically reversed.
- **Fail-closed rule:** If the latest governance version/fencing generation cannot be confirmed, the gateway cannot durably persist the admission intent, or order/authorization state is ambiguous, no new intent is admitted. Unknown broker outcome after a prior intent is not treated as proof of non-submission.
- **Evidence/source:** Gate 005 Closure Package §§1 and 5 specifies execution lifecycle, fail-closed behavior, authorization scope, and order-state treatment; ADD-001 AC-32 calls for race protection but does not state its linearization point or in-flight boundary.
- **Status / confidence:** `SPECIFIED`; high confidence for the local race invariant; broker-specific idempotency and reconciliation behavior remain `UNVERIFIED`.
- **Impact:** Prevents stale authorization from admitting new orders after revocation wins, while accurately accounting for already admitted remote requests.
- **Owner / dependencies:** Execution Architecture/Engineering and Risk; depends on durable serialization/fencing, broker capabilities, authoritative event versioning, and cancel/reconciliation procedures.
- **Recommended resolution:** Adopt the linearizable ledger/barrier contract; require broker-specific capability evidence before any execution implementation. A remote venue cannot participate in AlphaForge's local atomic transaction; admitted-but-unconfirmed orders remain in reconciliation, not assumed cancelled.
- **Blocks implementation?** Yes. Also blocks any execution authorization decision until endpoint-specific reconciliation semantics are approved.

### D-03 — Partial Governance-Event Propagation and Incomplete-Consumer Recovery

- **Decision:** A governance event is not considered globally propagated merely because it was published or acknowledged by one consumer. Track delivery and processing independently for every required consumer and aggregate version.
- **Required event and consumer records:** Each event has a stable `governanceEventId`, aggregate ID/version, target IDs, reason, effective time, correlation/causation IDs, and immutable payload hash. Each consumer maintains a durable inbox/deduplication record, last contiguous processed aggregate version (or equivalent ordered cursor), processing outcome, and acknowledgement. Producer outbox commit and state transition are atomic within the authoritative store.
- **Partial-delivery handling:**
  - Maintain a per-event/per-required-consumer propagation matrix: `PENDING`, `APPLIED`, `RETRYING`, `DEAD_LETTERED`, or `RECONCILIATION_REQUIRED`; record attempts and evidence.
  - Events may be delivered at least once. Consumers apply idempotently by event ID and reject stale aggregate versions. They must not advance their contiguous checkpoint across a gap.
  - If a publication, licensing, or execution consumer is behind, unavailable, or reports an unknown outcome, the affected downstream object is treated as not-current and fails closed: no new publication exposure or execution admission may rely on a version older than the authoritative governance version.
  - Unaffected providers, aggregates, and consumers continue independently; do not convert one consumer outage into a global silent success or global destructive rollback.
- **Recovery procedure:** Detect a missing acknowledgement, sequence gap, stale checkpoint, or dead-lettered event; alert the owning team; pause only the affected aggregate/consumer action that could violate governance; replay from the durable outbox using the original event ID; reconcile the consumer's materialized state against the authoritative journal/version; then record a signed/attributed catch-up acknowledgement with the reconciled version and evidence. If replay cannot restore deterministic state, mark `RECONCILIATION_REQUIRED` and require audited manual recovery; do not skip the gap or declare recovery complete.
- **Ordering and supersession:** Per-aggregate order is authoritative. A consumer that sees version `n+1` before `n` buffers/retries or reads the authoritative journal to reconcile; it does not apply the newer state while representing its cursor as contiguous. Older replay cannot restore publication, licensing, or authorization state.
- **Evidence/source:** Gate 005 Closure Package §4 requires at-least-once delivery, outbox/inbox idempotency, per-aggregate ordering, stale-version rejection, and audited DLQ replay; AC-28/29/33 require replay, ordering, and recovery integrity. Partial-consumer status and recovery completion evidence were not explicit.
- **Status / confidence:** `SPECIFIED`; high confidence in failure-handling invariant; numeric retry/backoff and DLQ SLA remain `OPEN`.
- **Impact:** Removes ambiguity around partial success and ensures incomplete consumers do not appear current or authorize stale outputs.
- **Owner / dependencies:** Event Bus/Architecture owns envelope/outbox; each consumer team owns inbox/checkpoint/reconciliation; Operations owns alerts and DLQ; QA verifies failure/recovery cases.
- **Recommended resolution:** Adopt per-consumer acknowledgements and aggregate watermarks; keep exact retry and SLA values as blockers (Section 8).
- **Blocks implementation?** Yes, until the deployment consumer mapping is registered and durable checkpoints/reconciliation evidence are verified.

### D-04 — Deletion Verification Evidence Contract

- **Decision:** A deletion is complete only after every in-scope copy and derived artifact has a verified disposition. A deletion request, storage API success response, or hash alone is not proof of deletion.
- **Immutable deletion case:** Record a unique `deletionCaseId`, request/legal-basis reference, requester/approver, provider/dataset and applicable licensing decision snapshot, reason, scope definition, requested/effective time, retention and legal-hold checks, and policy version. Do not copy raw vendor payloads into the audit record.
- **Scope manifest:** Enumerate target identifiers and lineage descendants across raw payload/object storage, normalized journal fields subject to deletion, derived signals/features/assessments, caches, replicas, search indexes, feature stores, embeddings, exports, backups, and downstream copies under AlphaForge control. Record counts and a keyed or otherwise privacy-safe manifest digest; preserve lookup capability only where authorized.
- **Per-target evidence:** For each target/system, record system and location, target reference, data class, deletion method, request/operation ID, before-state evidence, completion timestamp, after-state verification method/result, operator/service identity, verifier identity, evidence reference/hash, and any failure/exception. Verification must use a system-specific read/absence check or independently attested purge receipt; hash comparison proves integrity of evidence, not absence of the deleted object.
- **Completion states:** `DELETION_REQUESTED → DELETION_SCOPE_IDENTIFIED → DELETION_IN_PROGRESS → DELETION_VERIFICATION → DELETION_COMPLETED` only when every in-scope target is verified deleted or irrecoverably purged. Any unknown, unreachable, failed, or legally retained target yields `DELETION_EXCEPTION_RECORDED` and remains open; a legal hold is documented as an exception, not reported as deletion completion. When the hold expires, resume deletion and verify the target before closing the case.
- **Backups and legal holds:** Where immediate physical erasure is not technically available, document the affected backup tier, access restrictions, deletion/expiry mechanism, expected purge window, and responsible owner. Legal hold overrides deletion only within its documented scope and duration, with Legal authority and review date; do not silently retain unrelated data. Exact jurisdiction-specific durations remain open.
- **Audit minimization:** The immutable audit event stores the minimum evidence needed to prove scope and outcome, using references and privacy-safe digests rather than deleted payload contents. Retention of the deletion record itself must have an approved legal basis and policy.
- **Evidence/source:** Gate 005 Closure Package §7 defines deletion lifecycle and covered systems; AF-EXT-SIGNALS-004 §4 specifies a deletion audit event with target, basis, time, actor, and verification hash. ADD-001 AC-27 requires auditable deletion but does not define per-target completeness or exceptions.
- **Status / confidence:** `SPECIFIED`; high confidence as an evidence contract; actual system purge and legal retention remain `UNVERIFIED`/`PENDING_LEGAL_REVIEW`.
- **Impact:** Makes deletion claims reproducible and exposes incomplete scope, backup delays, and lawful retention exceptions.
- **Owner / dependencies:** Data/Storage Engineering owns inventory and receipts; Legal/Privacy owns basis/holds/retention; QA or independent control owner verifies evidence completeness.
- **Recommended resolution:** Adopt the deletion case, target manifest, per-system verification, and explicit exception model.
- **Blocks implementation?** Yes, until system inventory, verification methods, exception handling, and legal retention rules are approved.

### D-05 — Provisional and Retrospectively Updated Compromise Windows

- **Decision:** Preserve separate event-occurrence and platform-ingestion windows. A compromise boundary is an evidence-backed estimate, not an assertion that the exact attack start is known.
- **Provisional event-time boundary:** At detection, record `lastKnownGoodAt`, `firstSuspectedAt`, `detectedAt`, and `keyRevokedAt`/effective revocation evidence, each with source, time precision, clock basis, and confidence. The provisional event-occurrence interval is the closed interval `[eventWindowStartAt, eventWindowEndAt]`. `eventWindowStartAt` is the earliest evidence-supported time compromise may have begun; include the `lastKnownGoodAt` boundary when clock precision or uncertainty could overlap it. `eventWindowEndAt` is the effective credential-revocation boundary, including that boundary when its precision is ambiguous. If the start cannot be bounded, record `OPEN_START` and include all retained events for the credential from the earliest available evidence; do not invent a timestamp or silently limit the search.
- **Separate ingestion-review boundary:** Record a second closed interval `[ingestionReviewStartAt, ingestionReviewEndAt]`. The start is the earliest platform receipt/processing time of an event or credential activity that may be affected (or earliest available retained time if unknown); the end is when affected intake has been contained and required consumers have reconciled to the containment/governance version. This is an operational exposure/recovery interval, not a substitute for provider event time. An event received after this interval remains in scope if its occurrence time falls in the event window or its provenance is ambiguous.
- **Impact classification:** For every linked event, record `providerGeneratedAt` (or `UNKNOWN`), `platformReceivedAt`, credential ID, authentication/audit evidence, and separate event-window and ingestion-review classifications: `IN_WINDOW`, `OUTSIDE_WINDOW`, or `BOUNDARY_AMBIGUOUS`. Missing, incomparable, or low-precision timestamps are conservatively included for quarantine/impact review, not silently excluded.
- **Retrospective update:** Investigation may move the start earlier or later, or refine the end, using new evidence. Never overwrite the provisional record: append a compromise-window revision with prior revision ID, new boundaries, reason, evidence references, confidence, approver, and effective/recorded timestamps. Recompute affected event/assessment/decision/publication/execution descendants from the dependency graph; append corresponding quarantine, invalidation, withdrawal, and authorization-revocation events. Preserve the prior impact set and the recomputation result for audit.
- **Containment:** Credential revocation is a containment marker, not proof that all earlier events are safe or that all in-flight provider events stopped at that instant. Post-revocation arrivals with earlier event time remain in scope; post-revocation event-time claims require source/provider evidence and review.
- **Evidence/source:** Gate 005 Closure Package §6 defines compromise fields and requires both event-occurrence and ingestion-time analysis; §7 requires downstream invalidation. It leaves provisional boundaries and retrospective revision semantics unstated.
- **Status / confidence:** `SPECIFIED`; medium-high confidence as conservative incident handling; actual provider clock quality and authentication-log completeness remain provider-dependent and `UNVERIFIED`.
- **Impact:** Prevents false precision and preserves complete impact analysis when compromise estimates change.
- **Owner / dependencies:** Security/Incident Response owns window estimates and evidence; Architecture owns immutable revision and graph recomputation; Risk/Supervisory owns downstream decisions.
- **Recommended resolution:** Adopt explicit time bases, conservative inclusive boundaries, and append-only retrospective revisions.
- **Blocks implementation?** Yes, until event-time provenance, window revision, and descendant recomputation are testable.

### D-06 — Full Historical Licensing Decision Scope

- **Decision:** `licensingVersion` alone is not sufficient historical evidence. Every use of provider data in qualification, assessment, supervisory approval, publication, model use, retention, or deletion must bind to an immutable licensing decision snapshot that records the complete scope applicable at that time.
- **Minimum snapshot fields:** `licensingDecisionId`; provider and dataset IDs; contract/terms identifiers and version/hash; decision status; per-use-case disposition (access, storage, analysis, display, redistribution, derived-signal publication, AI/ML training, inference, post-termination retention, deletion); permitted purpose/product/channel; jurisdiction and user/customer scope where applicable; restrictions, attribution, conditions and expiry; effective-from/effective-to; decision timestamp; Legal reviewer/authority; evidence/source references; superseded decision ID; and immutable snapshot content or retrievable immutable reference plus integrity digest.
- **Binding:** Each dependent event/assessment/decision/publication/model-training job records both the `licensingDecisionId` and snapshot reference/digest. Evaluation uses the snapshot effective at the action's relevant time, not the current provider-wide status. A later revocation or correction appends a new decision and triggers impact analysis; it does not rewrite historical decisions.
- **No inferred permission:** Missing field, missing jurisdiction, unknown dataset, expired terms, or ambiguous purpose is `UNKNOWN`/blocked for that use case. The snapshot proves the recorded decision and scope, not that legal interpretation is correct or rights are perpetual.
- **Retention boundary:** Historical snapshots and audit evidence may themselves be retained only under an approved legal basis and applicable retention rule; if the full terms cannot legally be retained, preserve an authorized immutable evidence reference and scope metadata, record the limitation, and obtain Legal approval.
- **Evidence/source:** AF-EXT-SIGNALS-004 §2 requires licensing gates at each use stage and §4 specifies dataset retention/legal basis; Gate 005 Closure Package §4 includes `licensingVersion`; AC-26 currently asserts version traceability only. The accepted licensing policy is per-use-case/jurisdiction, so a bare version number loses required scope.
- **Status / confidence:** `SPECIFIED`; high confidence as traceability requirement; exact contract evidence and jurisdiction decisions remain `PENDING_LEGAL_REVIEW`.
- **Impact:** Enables audit of what was permitted for a particular purpose, dataset, jurisdiction, and time, and supports accurate revocation impact analysis.
- **Owner / dependencies:** Legal owns disposition and evidence; Provider Registry/Architecture owns immutable snapshot storage and references; each consuming service binds to the snapshot.
- **Recommended resolution:** Replace version-only traceability with full scoped decision snapshot references while retaining `licensingVersion` as a compatibility/display field if needed.
- **Blocks implementation?** Yes, for any use of provider data beyond explicitly authorized test fixtures.

### D-07 — AC-23–AC-33 Requirement-to-Test-to-Evidence-to-Owner Traceability

- **Decision:** Each acceptance criterion from AC-23 through AC-33 has a distinct scenario, expected outcome, proposed evidence artifact, accountable owner, and status in Section 4. Evidence listed there is prospective; it is not represented as already produced.
- **Evidence/source:** ADD-001 §8 provides only a coverage summary. The requested final review requires criterion-level validation scenarios and explicit evidence/ownership links.
- **Status / confidence:** `SPECIFIED`; high confidence that all eleven criteria are enumerated and mapped in the traceability register; test execution remains `DEFERRED`.
- **Impact:** Reviewers can determine what would demonstrate each control and who must provide it without conflating design acceptance with test completion.
- **Owner / dependencies:** QA owns acceptance evidence collection; each row's named service/control owner is accountable for the scenario and its implementation evidence.
- **Recommended resolution:** Use Section 4 as the authoritative AC-23–AC-33 register; do not mark any criterion verified until its cited evidence is generated and reviewed.
- **Blocks implementation?** Yes, for implementation sign-off and gate closure; the defined test scenarios themselves are not execution authorization.

## 3. Revised Governance Propagation Contract

The following contract supplements the Gate 005 event envelope and is required for AC-28, AC-29, and AC-33:

- **Producer:** Atomically persists the governance state change and an outbox event. The event has a stable ID and immutable payload hash.
- **Consumers:** The required-consumer set is determined by event type and affected lineage and recorded with the event. The signal journal is required for every consequential governance event; the Publication Service is required for publication-affecting events; the Execution Authorization Service is required for authorization-affecting events; Qualification and Supervisory consumers are required when their state is affected. Each consumer persists inbox deduplication, applied aggregate version, outcome, and acknowledgement. These required consumers cannot be waived while their projection can expose or authorize stale state.
- **Completion:** Report propagation per consumer. A global `APPLIED` state is permitted only when all required consumers acknowledge the applicable version or have an approved, audited exception; publication and execution consumers may not be waived while stale output remains possible.
- **Gap/reorder:** Consumer checkpoints advance only over contiguous aggregate versions. Gap or stale version sets the affected projection to not-current and blocks actions that rely on it.
- **Recovery:** Replay is idempotent; reconcile against authoritative state; record recovered version, event IDs, operator/system, timestamps, and result. If not automatically reconcilable, retain `RECONCILIATION_REQUIRED` until an audited operator action resolves it.
- **Timing:** Retry schedules, maximum attempts, DLQ age, and recovery SLA are not specified here and remain open blockers. Until finalized, this contract does not permit treating an unacknowledged consumer as healthy.

## 4. AC-23–AC-33 Traceability Register

The register below makes each acceptance criterion testable. Evidence artifacts are proposed test outputs for a future authorized verification; they are not claims that tests have been run. **No AC is implemented or runtime-verified by this specification-only addendum.**

| ID / requirement | Verification scenario | Expected outcome | Evidence artifact(s) | Responsible owner | Status |
|---|---|---|---|---|---|
| **AC-23 — Cross-lifecycle consistency** | In a deterministic fixture, publish a signal, then issue a valid governance withdrawal targeting its lineage. Inspect Qualification, Supervisory, Publication, and Execution projections. | Every dependent state reflects the same authoritative governance version; `/signals` excludes the withdrawn item; no new execution admission uses it; journal remains immutable. | Event lineage export; per-consumer propagation matrix; before/after projection assertions; audit-event IDs. | Architecture; Publication; Execution; QA | `SPECIFIED` |
| **AC-24 — Compromise-window isolation** | Inject synthetic events before, at, inside, after, and with unknown timestamps relative to provisional boundaries; then append a retrospective earlier-start revision. | Closed boundary and ambiguity policy are applied conservatively; event-time and ingestion-time classification are separate; affected descendants are recomputed without erasing prior window/impact history. | Synthetic event fixture manifest; window revisions; classification report; dependency-graph diff; quarantine/withdrawal audit events. | Security/Incident Response; Architecture; QA | `SPECIFIED` |
| **AC-25 — Execution revocation on expiry/withdrawal** | Expire or withdraw an authorized signal in fixtures with pending, admitted, submitted-unfilled, partially filled, and filled order states. | No new admission after revocation wins serialization; pending auth is revoked; admitted/submitted orders are reconciled and handled by cancel/risk procedure; fills are preserved and never auto-reversed. | Authorization fence/generation log; order-state transition ledger; simulated broker response/reconciliation record; risk action record. | Execution; Risk; QA | `SPECIFIED` |
| **AC-26 — Full licensing decision traceability** | Evaluate two use cases under different dataset/jurisdiction/terms scopes, then supersede or revoke one decision. Reconstruct the historical decision for each action. | Every action links to full immutable scope snapshot, terms evidence, purpose, jurisdiction, effective interval, conditions and reviewer; only affected use case is blocked/re-evaluated; history is not overwritten. | Licensing snapshots and digests; decision-to-action lineage report; legal source references; revocation impact report. | Legal; Provider Registry/Architecture; QA | `SPECIFIED` |
| **AC-27 — Auditable deletion verification** | Create a synthetic deletion case spanning each configured storage/derived-data class; simulate successful, inaccessible, failed, backup-delayed, and legal-hold targets. | Completion only when every target has valid verification or an approved scoped exception; any unknown/failure remains an exception; audit contains sufficient evidence without retaining deleted payload contents. | Deletion case; scope manifest and digest; per-target receipts/checks; verifier attestation; exception/legal-hold record; completion decision. | Data/Storage Engineering; Legal/Privacy; QA | `SPECIFIED` |
| **AC-28 — Governance bus replay and partial recovery** | Deliver an event to only some consumers; duplicate delivery; stop/restart one consumer; replay outbox while checking already-processed and missing consumers. | Per-consumer status accurately shows partial delivery; duplicates are idempotent; missing consumer remains not-current and fail-closed; replay/reconciliation catches it up without restoring stale state. | Outbox/inbox records; propagation matrix; checkpoint/watermark log; replay report; reconciled projection hashes; alerts. | Event Bus; consumer owners; Operations; QA | `SPECIFIED`; timing `OPEN` |
| **AC-29 — Per-aggregate event ordering** | Deliver aggregate versions out of order, with duplicate and stale versions, and attempt an older replay after a newer withdrawal/revocation. | No checkpoint skips a gap; stale event is rejected/ignored without state rollback; consumer buffers/reconciles; authoritative aggregate version remains controlling. | Ordered event fixture; consumer sequence log; gap alert; checkpoint history; state comparison. | Architecture/Event Bus; consumer owners; QA | `SPECIFIED` |
| **AC-30 — Approved supervisory decision invalidation** | Approve a synthetic decision, then invalidate one mandatory assessment or evidence dependency; attempt publication, execution admission, and re-review. | Original decision remains immutable but becomes `INVALIDATED`; downstream publication is withdrawn/blocked and authorization fenced; fresh review uses a new decision ID and evidence snapshot; old approval cannot be reactivated. | Original and invalidation events; evidence dependency graph; publication/authorization consumer records; new decision lineage. | Supervisory/Governance; Risk; Publication; Execution; QA | `SPECIFIED` |
| **AC-31 — Independent expiry-source handling** | In fixtures, expire provider data, platform validity, and licensing at separate times and then at coincident boundaries. | Each source and timestamp is retained independently; expiry of any required validity gate blocks the affected use; no source is silently substituted or used to extend another's validity. | Three-source expiry fixture; governance events; effective-state calculation; audit trace. | Architecture; Legal/Provider Registry; Quant/Risk; QA | `SPECIFIED` |
| **AC-32 — Authorization/order-submission race protection** | Race revocation and submission admission in both serialization orders; additionally timeout after durable intent and simulate unknown broker outcome, duplicate retry, and unsupported broker idempotency. | Revocation-first rejects stale fence with no intent; admission-first creates one intent and is reconciled; no blind duplicate order; unsupported/ambiguous state fails closed and escalates. | Concurrency trace; fence/CAS records; unique clientOrderId log; simulated broker query/ack; reconciliation and cancel/risk records. | Execution Architecture; Risk; QA | `SPECIFIED`; broker capability `OPEN` |
| **AC-33 — Recovery integrity and authorization safety** | Crash producer after state commit/outbox, crash consumers between apply/ack, restore from checkpoint, and replay events including a prior approval followed by invalidation/withdrawal. | Outbox/inbox recovery is deterministic and idempotent; no omitted event or stale approval reappears; authoritative versions reconcile; affected actions remain blocked until complete. | Crash/restart test transcript; outbox/inbox and checkpoint snapshots; replay result; lineage/state hash comparison; recovery approval record. | Architecture; Operations; consumer owners; QA | `SPECIFIED`; recovery SLA `OPEN` |

## 5. Cross-Reference to Gate 005 Package

| ADD-002 section | Clarifies Gate 005 baseline |
|---|---|
| D-01 / AC-30 | Closure Package §3 Supervisory Decision; §7 invalidation/withdrawal; AF-EXT-SIGNALS-004 §6 |
| D-02 / AC-25 / AC-32 | Closure Package §5 Execution Authorization Safety; AF-EXT-SIGNALS-003 §1 execution boundary |
| D-03 / Section 3 / AC-28, AC-29, AC-33 | Closure Package §4 Versioned Governance Event Bus & Recovery |
| D-04 / AC-27 | Closure Package §7 Deletion Protocol; AF-EXT-SIGNALS-004 §4 |
| D-05 / AC-24 | Closure Package §6 Compromise Window & Dependency Graph |
| D-06 / AC-26 | Closure Package §4 `licensingVersion`; AF-EXT-SIGNALS-004 §2 end-to-end licensing |
| AC-23, AC-31 | Closure Package §§1, 7 cross-lifecycle and independent expiry sources |

## 6. Evidence and Verification Status

- **Specification evidence:** Reviewed the Gate 005 Closure Package and Specifications for AF-EXT-SIGNALS-003, -004, and -005 and the AF-EXT-PROVIDERS-004 schema-verification report present in the repository.
- **Verification status:** `SPECIFIED` means a testable behavior is defined here; it does not mean implemented, executed, legally approved, or operationally proven.
- **Confidence:** High for the stated invariants and traceability design; provider-, broker-, storage-, and jurisdiction-specific capabilities remain unverified until their owners provide evidence.
- **Implementation evidence:** None. No application code, schema, database, integration, or provider state was changed or tested.
- **Discrepancy control:** Any conflict discovered during implementation planning must be logged as a scoped controlled discrepancy with source evidence, affected requirement, owner, and proposed resolution; it does not reopen unrelated Gate 005 decisions.

## 7. Required Audit Fields for Consequential Events

All invalidation, withdrawal, authorization revocation, compromise-window revision, licensing decision/supersession, deletion-stage transition, consumer recovery, and manual reconciliation records must include, as applicable:

- Stable event/case ID, event type/schema version, aggregate ID/version, and prior event reference.
- Affected object IDs and dependency-lineage references.
- Reason code and human-readable rationale; actor/service identity and authority.
- `occurredAt`, `recordedAt`, and `effectiveAt` with timezone/clock provenance where relevant.
- Correlation/causation IDs and source evidence references/digests.
- Decision status, applied consumer versions, errors/exceptions, and the resulting state transition.
- For manual override/reconciliation: approver, scope, justification, expiry/review condition, and independent verification evidence.

Store only evidence permitted by the relevant licensing, privacy, and retention decisions. These fields do not authorize retaining source payloads beyond applicable rights.

## 8. Outstanding Decision and Implementation-Readiness Register

| Item | Status | Responsible owner | Required evidence / closure condition | Blocks implementation? |
|---|---|---|---|---|
| Governance-event retry/backoff timings and exhaustion behavior | `OPEN` | Architecture + Operations + QA | Workload/failure assumptions; bounded retry schedule; duplicate/replay tests; approved values and alert behavior | Yes |
| Dead-letter age/volume and recovery SLA thresholds | `OPEN` | Architecture + Operations + QA | Service criticality, consumer-specific recovery target, alert escalation and audited replay test; approved numeric thresholds | Yes |
| Jurisdiction-specific legal-hold and retained-audit windows | `OPEN` / `PENDING_LEGAL_REVIEW` | Legal/Privacy | Jurisdiction and dataset matrix, lawful basis, maximum/minimum periods, review cadence, and approved exception policy | Yes |
| Broker idempotency, query, and cancel behavior for each future execution venue | `UNVERIFIED` | Execution Architecture + Risk | Official contract/docs and authorized sandbox verification per venue; demonstrated unknown-outcome reconciliation | Yes; blocks execution integration |
| Runtime registration of required consumers and affected-aggregate mapping | `OPEN` (deployment inventory only; fail-closed policy is defined in §3) | Architecture + service owners | Deployed consumer IDs and event-to-consumer mapping recorded; QA verifies that publication/execution consumers cannot be waived while stale state is possible | Yes, before deployment |
| Storage/deletion inventory and independent verification mechanism for backups and derivatives | `UNVERIFIED` | Data/Storage Engineering + Legal/Privacy | System inventory, receipts/probes, backup expiry semantics and exception test | Yes for deletion implementation |
| Licensing evidence retention and full decision snapshot format | `PENDING_LEGAL_REVIEW` | Legal + Provider Registry | Approved evidence retention basis and per-use-case/jurisdiction snapshot schema | Yes for external provider use |
| Compromise timestamp precision, clock provenance and unknown-start review horizon | `OPEN` | Security/Incident Response + Architecture | Provider/authentication telemetry inventory and approved conservative review policy | Yes for automated impact classification |

Until each relevant blocker is closed, dependent functionality must remain disabled or fail closed. No numeric retry, SLA, or legal-retention value is inferred by this addendum.

## 9. Final Review Submission

This document, **AF-EXT-SIGNALS-005-ADD-002 — Final Closure Clarification & Decision Register**, is the standalone submission for final cross-team specification review. Section 1.1 restates the unchanged operative Gate 005 controls; Sections 2–8 define the seven closure decisions, AC-23–AC-33 traceability, ownership, and explicit blockers. The cited earlier baselines are evidence/context only. ADD-001 is not being resubmitted or rewritten.

**Requested disposition:** Final cross-team specification review of ADD-002 as the consolidated Gate 005 specification. This submission is not an implementation authorization, production-readiness approval, provider approval, publication approval, or execution authorization.
