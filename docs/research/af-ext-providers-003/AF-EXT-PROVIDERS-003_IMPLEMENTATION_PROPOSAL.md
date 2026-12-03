# AF-EXT-PROVIDERS-003 — Implementation Proposal
## Supervised External Intelligence & Provider Governance Platform

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** PROPOSAL — AWAITING EXPLICIT IMPLEMENTATION AUTHORIZATION  
**Baseline:** Gate 002 (`AF-EXT-PROVIDERS-002_CONSOLIDATED_REPORT.md` & `canonical_event.schema.json`)

---

## 1. Objective & Authorization Scope

This proposal requests explicit authorization to implement the **core internal infrastructure** defined in Gate 002—without enabling unverified commercial redistribution or automated trading execution:

1. **Canonical Event Store & Immutable Journal** (`EXTERNAL_SIGNAL` + `PLATFORM_GOVERNANCE_EVENT` validated against `canonical_event.schema.json`).
2. **Provider Registry & Licensing Gate** (enforcing non-compensable per-use-case rights).
3. **Ingestion Gateway** (source-derived idempotency, `FALLBACK_FINGERPRINT` quarantine, and conditional HMAC-SHA256 / token-scoped webhook controls).
4. **UI Alignment** (`/external-signals` as the **Provider & Governance Hub**; `/signals` as the **Approved Intelligence Terminal**).

---

## 2. Phased Implementation Plan

### Phase 1 — Core Contracts, Registry & Governance Engine
- Implement schema-validated ingestion matching `canonical_event.schema.json` (`2.0.0`).
- Persist immutable signal lineages (`providerId`, `providerSignalId`, `eventVersion`, `supersedesEventId`) and `PLATFORM_GOVERNANCE_EVENT` expirations.
- Enforce the non-compensable licensing gate (`PROHIBITED` / `BLOCKED_UNVERIFIED` / `UNKNOWN` / `PENDING` block their respective use cases).
- Add quarantine queue for `FALLBACK_UNCERTAIN` and `CONFLICT_UNRESOLVED` / `INSUFFICIENT_EVIDENCE` dispositions.

### Phase 2 — Research-Only Connectors (Shadow Mode)
- Connect **P0/P1 research-cleared sources** (Binance/Kraken public market data, FRED, CFTC COT) in **internal research/shadow mode only**.
- Populate the three independent scorecards (**Operational Reliability**, **Provider Integrity**, **Predictive Performance**).

### Phase 3 — Frontend & Terminal Alignment
- **`/external-signals` (Provider & Governance Hub):** Display Provider Registry, licensing gate status, independent scorecards, quarantine/conflict queue, and TradingView/webhook diagnostics.
- **`/signals` (Approved Intelligence Terminal):** Surface only `APPROVED_FOR_PUBLICATION` signals with full provenance.

---

## 3. Hard Guardrails & Exclusions

- **No Automated Execution:** Publication approval remains strictly separate from execution.
- **No Unverified Commercial Use:** No external provider data is displayed publicly or used for model training until Legal clears the specific use case.
- **Provisional Thresholds:** `Operational >= 95%`, `Integrity >= 80%`, `>= 100` signals, and `5s` freshness remain configurable until Quant & Risk ratify final values.

---

**Decision Requested:** Authorize **Phase 1** implementation (`Core Contracts, Registry & Governance Engine`).
