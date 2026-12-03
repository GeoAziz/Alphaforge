# AF-EXT-PROVIDERS-004 — Endpoint & Ingestion Verification Plan

**Status:** `DEFERRED` — specification and test plan only; execution requires explicit implementation authorization and an approved test scope.  
**Baseline:** AF-EXT-PROVIDERS-001 ingestion/security requirements and closed AF-EXT-PROVIDERS-002 contract.  
**Boundary:** No production provider connections, credentials, connectors, deployments, database changes, or production data were used.

## Verification Approach

Run first against deterministic fixtures and a local mock server, then provider-approved sandbox/test environments only after authorization. Every test must record build/commit identifier, environment, test data provenance, clock source, test timestamps, request/response hashes with secrets redacted, result, and operator. Do not send live requests until provider-specific legal clearance, written scope, credentials, and a rollback/stop procedure exist.

## Test Plan

| ID | Area and test | Expected result / evidence | Status |
|---|---|---|---|
| EP-01 | REST DNS/TLS/connectivity, timeout, health probe, and unavailable endpoint using mocks | TLS hostname/certificate checks enforced; bounded connect/read timeout; unavailable source isolated and surfaced | `DEFERRED` |
| EP-02 | Authentication success/failure, least-privilege scope, secret redaction, rotation and revocation | No credentials in logs, fixtures, URLs, source control, or error bodies; invalid/revoked credential fails closed | `DEFERRED` |
| EP-03 | Rate-limit response and provider-specific quota exhaustion | Honor documented quota and `Retry-After` where present; bounded exponential backoff with jitter; no retry storm | `DEFERRED` |
| EP-04 | REST pagination, cursor recovery, partial responses, 4xx/5xx, and duplicate fetch | Cursor is durable and validated; transient retries are bounded; permanent errors surfaced; duplicate pages do not duplicate events | `DEFERRED` |
| EP-05 | WebSocket auth, heartbeat, disconnect/reconnect, sequence gap and replay | Connection state visible; reconnect bounded; gap detected and recovered by provider-supported cursor/snapshot, else marked incomplete | `DEFERRED` |
| EP-06 | Webhook signature with raw body, valid/invalid signature, timestamp window, and replayed delivery | Verify signature before parsing; constant-time comparison; stale/replayed requests rejected or idempotently handled; unsigned sources receive explicitly weaker controls | `DEFERRED` |
| EP-07 | Payload normalization, schema versions, required fields, unknown fields, enum/type errors, and date-time formats | Only accepted canonical events proceed; malformed/unsupported events are rejected or quarantined with reason and evidence hash | `DEFERRED` |
| EP-08 | Same native source ID repeated, fallback fingerprint collision, out-of-order delivery | Native duplicate is idempotent; ambiguous fallback is quarantined, never silently merged; ordering/conflict policy applied and journaled | `DEFERRED` |
| EP-09 | CREATE/UPDATE/CANCEL/EXPIRE revision and supersession graph | Valid transitions append immutable events; invalid/orphan/cyclic or non-monotonic lineage is rejected/quarantined; no silent overwrite | `DEFERRED` |
| EP-10 | UTC conversion, units/timezone ambiguity, clock skew, future timestamp, and stale event | Preserve original timestamp and normalized UTC; ambiguity fails closed; staleness is asset/feed-specific and uses Quant/Risk-approved values | `DEFERRED` |
| EP-11 | Entry/reference-price reconciliation, spread, depth/liquidity, divergence, and outlier fixtures | Independent qualified source set is recorded; missing/low-liquidity/divergent quotes do not produce a falsely precise reference price | `DEFERRED` |
| EP-12 | One connector failure, queue pressure, storage failure, restart, and recovery | Failures isolated per provider; alerts and backlog visible; replay is deterministic and does not create duplicate journal records | `DEFERRED` |
| EP-13 | Audit evidence and replay from retained fixtures | Reprocessing yields equivalent normalized output and decisions while preserving original raw evidence hash and lineage; operator actions are auditable | `DEFERRED` |
| EP-14 | Security review: SSRF, request allowlists, payload size limits, parser limits, injection, access control, and secret exposure | Requests restricted to approved destinations; hostile payloads bounded; authorization enforced; no sensitive data disclosure | `DEFERRED` |

## Dependencies and Owners

- **Architecture:** Confirm canonical event schema, identity/revision conditionals, journal invariants, and quarantine transitions. The schema verification report documents current enforcement gaps.
- **Legal:** Clear each provider, dataset, and intended use before any data access/storage/display/training test.
- **Quant & Risk:** Ratify freshness, spread, divergence, liquidity, outlier, and reference-price acceptance rules for each supported asset class.
- **Security/Engineering:** Approve threat model, secret store, webhook authentication, destination allowlist, retention, logging, and incident/rollback plan.
- **Operations:** Approve environments, monitoring, rate-limit budgets, ownership, on-call, and recovery objectives.
- **Programme owner:** Provide explicit implementation authorization and an approved provider-by-provider test scope.

## Implementation-Readiness Checklist

- [ ] Explicit authorization and narrowly bounded test scope recorded; production access expressly excluded unless separately approved.
- [ ] Provider identity, official API documentation, sandbox/test facilities, terms, and legal use case verified.
- [ ] Credentials issued through approved secret management, least privilege applied, rotation/revocation tested.
- [ ] Canonical schema validator/version and semantic lineage rules ratified; accepted/rejected/quarantine fixtures reviewed.
- [ ] Rate limits, retry budgets, timeouts, reconnect/backfill, and provider outage behaviors configured and tested.
- [ ] Event timestamp, staleness, reference price, and cost assumptions approved by Quant & Risk.
- [ ] Idempotency and replay tests pass without duplicate journal mutation; evidence retention and access controls approved.
- [ ] Alerts, dashboards, runbooks, ownership, rollback/disable controls, and audit evidence requirements approved.
- [ ] No publication or automated execution capability is enabled by ingestion verification.

## Decision Boundary

This plan does not establish that any endpoint works, a provider is commercially eligible, or an ingestion implementation is ready to deploy. All endpoint behavior remains `UNVERIFIED` until the above dependencies and authorization are satisfied.
