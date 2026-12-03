# AF-STRATEGIES-ARCH-003 — Consolidated Final Architecture Review & Approval Package

**Status:** Final Consolidated Package for Architectural Sign-Off  
**Execution Boundary:** READ-ONLY ARCHITECTURAL REVIEW — NO IMPLEMENTATION AUTHORIZED  
**Supersedes:** [AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md), [AF-STRATEGIES-ARCH-002-ADD-001.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002-ADD-001.md), [AF-STRATEGIES-ARCH-002-ADD-002.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002-ADD-002.md)  
**Baseline Evidence:** [STRATEGY_SYSTEM_OVERVIEW.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/STRATEGY_SYSTEM_OVERVIEW.md)

---

## 1. Consolidated Architecture Assessment

The AlphaForge Strategies subsystem currently exhibits split-brain persistence (in-memory `StrategyManagementService` vs. Supabase `StrategyService`), client-supplied `user_id` parameters on `/v1/strategies`, a broken `PATCH /v1/strategies/{id}/status` route, disconnected `StrategyMarketplaceService`, and on-demand-only `StrategyPerformanceMonitor`.

This package establishes **one authoritative architecture** across `ADR-001` through `ADR-008`, resolving all integrity, governance, provenance, and contract gaps prior to implementation authorization.

---

## 2. Final ADR Decision Register

| ADR | Title | Authoritative Decision | Superseded / Removed |
| :--- | :--- | :--- | :--- |
| **ADR-001** | Auth & RBAC | Firebase ID token (`verify_firebase_token`) for identity + Supabase `user_roles` table for RBAC; out-of-band `BOOTSTRAP_ADMIN_UID` first-admin seed; `ROLE_AUDIT_EVENTS`; short-lived (`<= 15m`) worker JWTs (`iss: alphaforge-internal-auth`, `aud: alphaforge-strategies-api`, `kid` rotation). | Client-supplied `user_id` (`default="default-user"`); Firebase Custom Claims as sole RBAC store. |
| **ADR-002** | Canonical Persistence | Supabase `STRATEGIES` + `STRATEGY_CONFIG_VERSIONS` + provenance/audit tables as single source of truth. | In-memory `StrategyManagementService.strategies` dict. |
| **ADR-003** | Dual Lifecycle Governance | Separate `operational_status` (`draft` → `backtest_required` → `active` ↔ `paused` → `archived`) from `verification_status` and `listing_status`; `EXIT_ONLY` for open positions on pause/suspension/delisting; `FOR UPDATE` + `DEFERRABLE` constraint trigger. | Broken `update_strategy_status` call; single-status conflation. |
| **ADR-004** | Quantitative Monitoring | Rolling 30-day daily `00:00 UTC` mark-to-market equity returns; `>= 30` closed trades & `>= 14` days sufficiency gate; `sqrt(252)`/`sqrt(365)` Sharpe; `sharpe_ratio = NULL` when `std(r) == 0`; 2 non-overlapping 14-day breaches → `SUSPENDED`; 1 `HEALTHY` resets count. | Single-breach instant delisting; `0.0` Sharpe on zero-std windows. |
| **ADR-005** | Marketplace & Ledger | `submit` → `verify` (`0.05` tolerance) → `PAPER_GATE` (`4` weeks, `30` trades) → `LISTED`; `USD`/`USDC` `NUMERIC(18,6)` half-even rounding; monthly `YYYY-MM` settlement; `REVENUE_LEDGER_ENTRIES` (`0.30`/`0.70`) with `UNIQUE(source_payment_id, entry_type)` and negative-balance payout hold. | Disconnected `StrategyMarketplaceService` without ledger/refunds. |
| **ADR-006** | Monitoring Reliability | `UNIQUE(config_version_id, evaluation_window_end)` idempotency; `OUTBOX_EVENTS` (immutable) + `OUTBOX_DELIVERY_STATE` (mutable); `MAX_RETRIES = 10` → `DEAD_LETTER`; per-`strategy_id` sequential ordering; fail-closed on transient DB errors. | Unscheduled, non-idempotent evaluation. |
| **ADR-007** | Frontend / Backend Contract | `Authorization: Bearer <token>` on all `/v1/strategies*` calls; standardized `{ "detail", "code" }` error envelope (`400`/`401`/`403`/`404`/`409`); marketplace/monitoring UI gated on backend readiness. | Hardcoded `user_id=default-user` in `src/app/strategies/page.tsx`. |
| **ADR-008** | Config Versioning & Provenance | Immutable `STRATEGY_CONFIG_VERSIONS` (`UNIQUE(strategy_id, version_number)`, `config_hash` SHA-256); `BEFORE UPDATE OR DELETE` immutability triggers; `execution_context` (`market_data_version` snapshot URI/checksum, `execution_engine_version`, `timeframe`, `instrument_universe`, `fee_bps`, `slippage_bps`, `bar_alignment`, `fill_assumption`, `margin_mode`, `initial_capital`). | `UNIQUE(strategy_id, config_hash)` (dropped to allow config reverts); mutable parameter overwrites. |

---

## 3. Canonical Data & Lifecycle Model

- **Core Tables:** `STRATEGIES`, `STRATEGY_CONFIG_VERSIONS`, `BACKTEST_RUNS`, `PAPER_TRADING_SESSIONS`, `PERFORMANCE_SNAPSHOTS`, `MARKETPLACE_LISTINGS`, `REVENUE_LEDGER_ENTRIES`, `PAYOUT_RECORDS`, `USER_ROLES`, `ROLE_AUDIT_EVENTS`, `STRATEGY_AUDIT_EVENTS`, `OUTBOX_EVENTS`, `OUTBOX_DELIVERY_STATE`, `PROCESSED_EVENTS`.
- **Cross-State Invariants:**
  - `listing_status = LISTED` requires `verification_status = VERIFIED` AND `operational_status IN ('active', 'paused')`.
  - `operational_status = archived` requires `listing_status IN ('UNLISTED', 'DELISTED')`.

---

## 4. Outstanding Risks, Dependencies & Deferred Decisions

| Severity | Item | Classification | Notes |
| :--- | :--- | :--- | :--- |
| **Critical** | `PATCH /v1/strategies/{id}/status` `AttributeError` & client-supplied `user_id` | Pre-existing Defect | Must be resolved in Milestone 1 (`ADR-001`, `ADR-003`). |
| **Major** | Existing `creator_strategies` rows lack `STRATEGY_CONFIG_VERSIONS` | Migration Dependency | Requires backfill strategy during implementation phase. |
| **Major** | Market-data snapshot retention storage & cost | Cross-Subsystem | Object-storage retention policy needed for `ADR-008` reproducibility. |
| **Minor** | 23 pre-existing `tsc --noEmit` errors in unrelated frontend files | Unrelated Tech Debt | Does not block `/strategies` but should be tracked separately. |
| **Deferred** | Automated reviewer assignment & SLA escalation | Deferred | Manual reviewer queue sufficient for initial launch. |

---

## 5. Final Architectural Approval Checklist

- [ ] **ADR-001:** RBAC via `user_roles`, `BOOTSTRAP_ADMIN_UID`, and worker JWTs approved.
- [ ] **ADR-002 & ADR-008:** Canonical Supabase schema, immutability triggers, and `execution_context` approved.
- [ ] **ADR-003:** Dual state machines and `EXIT_ONLY` open-position protection approved.
- [ ] **ADR-004 & ADR-006:** Quantitative methodology, non-overlapping breach escalation, and outbox reliability approved.
- [ ] **ADR-005:** Marketplace verification, paper gate, and `REVENUE_LEDGER_ENTRIES` approved.
- [ ] **ADR-007:** Frontend bearer-token contract and error envelope approved.
