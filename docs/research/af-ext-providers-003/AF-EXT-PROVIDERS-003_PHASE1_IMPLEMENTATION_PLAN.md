# AF-EXT-PROVIDERS-003 — Phase 1 Implementation Plan
## Core Contracts, Registry, Governance Engine & Internal UI Alignment

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** IMPLEMENTATION PLAN — AWAITING EXPLICIT AUTHORIZATION TO MODIFY CODEBASE  
**Baselines:** Gate 001 (`AF-EXT-PROVIDERS-001_TEAM_MEMO.md`) & Gate 002 (`AF-EXT-PROVIDERS-002_CONSOLIDATED_REPORT.md`, `canonical_event.schema.json`)

---

## 1. Architecture & Component Boundaries

1. **Canonical Event Validator:** Validates incoming payloads against `canonical_event.schema.json` (`2.0.0`) before persistence.
2. **Provider Registry & Licensing Gate:** Enforces per-dataset and per-use-case rights (`access`, `storage`, `analysis`, `display`, `redistribution`, `derivedSignalPublication`, `modelTraining`). `BLOCKED_UNVERIFIED`, `UNKNOWN`, `PENDING`, and `PROHIBITED` hard-block their respective use cases.
3. **Ingestion Gateway & Quarantine:**
   - Source-derived idempotency on `(providerId, sourceEventId)` when native ID exists.
   - `FALLBACK_FINGERPRINT` (`identityConfidence: "FALLBACK_UNCERTAIN"`) routes ambiguous events to an immutable **Quarantine Queue** rather than silently deduplicating or merging.
4. **Immutable Journal & Governance Engine:**
   - Append-only event store preserving `EXTERNAL_SIGNAL` revisions (`eventVersion`, `supersedesEventId`, `revisionType`) and `PLATFORM_GOVERNANCE_EVENT` records (`EXPIRED`, `CONFLICT_UNRESOLVED`, `INSUFFICIENT_EVIDENCE`).
   - Current signal state is derived from event history; publication approval is strictly separate from trading execution.
5. **Internal UI Alignment:**
   - `/external-signals`: **Provider & Governance Hub** (Registry, Licensing Gate, Quarantine Queue, Audit Trail, synthetic test harness).
   - `/signals`: **Approved Intelligence Terminal** (surfaces only `APPROVED_FOR_PUBLICATION` signals).

---

## 2. Repository Impact Assessment

- **New / Updated Backend Modules (`src/lib/`, `src/app/api/`):**
  - `src/lib/canonical-event-validator.ts` (schema validation against `canonical_event.schema.json`)
  - `src/lib/provider-registry.ts` (registry + per-dataset/per-use-case licensing gate)
  - `src/lib/external-signals-store.ts` (append-only journal, lineage, quarantine, governance events)
  - `src/app/api/frontend/external/...` & `src/app/api/webhooks/tradingview/route.ts` (aligned to canonical contracts)
- **Frontend (`src/app/(terminal)/external-signals/`, `src/components/external-signals/`, `src/app/(terminal)/signals/`):**
  - Align `/external-signals` with Provider Registry, Licensing Gate, and Quarantine Queue.
  - Filter `/signals` to `APPROVED_FOR_PUBLICATION` only.

---

## 3. Database & Event-Storage Design

- **Phase 1 Storage:** File-backed JSON/NDJSON append-only journal in `.data/` (no production DB migrations in Phase 1):
  - `journal_events`: Immutable `EXTERNAL_SIGNAL` and `PLATFORM_GOVERNANCE_EVENT` records.
  - `provider_registry`: Provider metadata, dataset-level rights, and provisional scorecard placeholders.
  - `quarantine_queue`: Ambiguous `FALLBACK_UNCERTAIN` and `CONFLICT_UNRESOLVED` events awaiting manual resolution.

---

## 4. API Contracts

- `POST /api/webhooks/tradingview` — Synthetic/test webhook ingestion, rate-limited (30 req/min AlphaForge policy), token-scoped, schema-validated.
- `GET /api/frontend/external/providers` — List Provider Registry & per-use-case licensing dispositions.
- `GET /api/frontend/external/quarantine` — List quarantined/ambiguous events.
- `POST /api/frontend/external/quarantine/[eventId]/resolve` — Record immutable manual resolution event.
- `GET /api/frontend/external/[userId]/signals` — Derived signal states from immutable journal.

---

## 5. Security & Permission Model

- Token-scoped webhook URLs & conditional HMAC-SHA256 verification.
- Per-use-case licensing gate enforced server-side before any signal reaches `APPROVED_FOR_PUBLICATION`.
- Zero execution authority: no order-routing or exchange credentials in Phase 1.

---

## 6. Migration & Rollback Strategy

- **Migration:** Additive only; existing `/external-signals` mock fixtures remain available as synthetic test payloads.
- **Rollback:** Revert `src/lib/` and `src/app/api/frontend/external/` changes; `.data/` is isolated and gitignored.

---

## 7. Test Strategy & Acceptance Criteria

- **Schema Validation:** Automated test verifying `canonical_event.schema.json` accepts valid `EXTERNAL_SIGNAL` / `PLATFORM_GOVERNANCE_EVENT` payloads and rejects malformed ones.
- **Licensing Gate Tests:** Verify `BLOCKED_UNVERIFIED`, `UNKNOWN`, `PENDING`, and `PROHIBITED` block publication.
- **Idempotency & Quarantine Tests:** Verify `(providerId, sourceEventId)` deduplication and `FALLBACK_UNCERTAIN` quarantine.
- **TypeScript:** `npx tsc --noEmit` passes with 0 errors in all modified/new files.

---

## 8. Dependencies & Unresolved Decisions

- Quant & Risk ratification of provisional thresholds (`Operational >= 95%`, `Integrity >= 80%`, `>= 100` signals, `5s` freshness).
- Legal dataset-level clearance for P0/P1 providers (deferred to Phase 2).

---

## 9. Explicit Out-of-Scope Items

- Live external provider connections (Binance, Kraken, FRED, CFTC, OANDA, etc.).
- Paid vendor subscriptions or API credential provisioning.
- Production database migrations.
- Public signal publication, external redistribution, or automated trading execution.
