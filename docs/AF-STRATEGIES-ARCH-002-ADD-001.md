# AF-STRATEGIES-ARCH-002-ADD-001 — Final Architecture Integrity Clarifications

**Status:** Final Addendum for Architectural Sign-Off  
**Execution Boundary:** READ-ONLY ARCHITECTURAL SPECIFICATION (No source, schema, config, or deployment changes)  
**Parent Specification:** [AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md)

---

## 1. Authorization Authority

- **Proposed Decision:**
  - Use a Supabase `user_roles` table as the authoritative RBAC store (Firebase ID token provides `uid` only).
  - Restrict role grants/revocations to `Administrator` via an audited endpoint; never allow self-escalation.
  - Authenticate `Monitoring Worker` via a dedicated service-account / signed-JWT identity (`actor_role = 'monitoring_worker'`).
- **Technical Rationale:** Firebase Custom Claims have propagation delays and token-refresh lag; a DB-backed `user_roles` table provides immediate revocation and transactional auditability.
- **Data-Model Implications:** Add `user_roles(user_id, role, granted_by, granted_at)` with `UNIQUE(user_id, role)`.
- **Failure Scenarios:** Stale Firebase claim after revocation → mitigated by querying `user_roles` per privileged request.
- **Acceptance Criteria:** Revoking a reviewer/admin role takes effect on the next API call; service-worker tokens cannot invoke user-facing creator/admin endpoints.
- **Dependencies:** `ADR-001`.

---

## 2. Database Integrity

- **Proposed Decision:**
  - Enforce `UNIQUE(strategy_id, version_number)` and `UNIQUE(strategy_id, config_hash)` on `STRATEGY_CONFIG_VERSIONS`.
  - Enforce `UNIQUE(config_version_id, evaluation_window_end)` on `PERFORMANCE_SNAPSHOTS`.
  - Wrap all lifecycle transitions + `STRATEGY_AUDIT_EVENTS` writes in a single DB transaction (`BEGIN ... COMMIT`) with `SELECT ... FOR UPDATE` on `STRATEGIES` / `MARKETPLACE_LISTINGS`.
  - Block `UPDATE`/`DELETE` on `STRATEGY_CONFIG_VERSIONS`, `BACKTEST_RUNS`, `PERFORMANCE_SNAPSHOTS`, and `STRATEGY_AUDIT_EVENTS` (append-only).
- **Technical Rationale:** Prevents race-condition double transitions, duplicate evaluation snapshots, and post-hoc tampering with provenance records.
- **Data-Model Implications:** Foreign keys with `ON DELETE RESTRICT` on all provenance tables.
- **Failure Scenarios:** Concurrent worker + creator mutation → `FOR UPDATE` serializes access; second caller receives `409 Conflict` if state changed.
- **Acceptance Criteria:** Duplicate evaluation inserts fail idempotently without creating duplicate audit events; `UPDATE` on immutable tables is rejected.
- **Dependencies:** `ADR-002`, `ADR-006`, `ADR-008`.

---

## 3. Cross-State Invariants

- **Proposed Decision:**
  - Enforce the following valid state combinations:
    - `listing_status = LISTED` **requires** `verification_status = VERIFIED` AND `operational_status IN ('active', 'paused')`.
    - `operational_status = archived` **requires** `listing_status IN ('UNLISTED', 'DELISTED')`.
  - **Subscriber Behavior:**
    - When `operational_status = paused` or `listing_status = SUSPENDED`: block **new** subscriptions; existing subscribers receive no new entry signals, while open positions remain under existing risk/exit controls.
    - When `listing_status = DELISTED`: terminate active subscriptions cleanly and notify subscribers.
- **Technical Rationale:** Prevents unlisted/unverified strategies from accepting subscribers and protects existing subscribers from orphaned positions.
- **Data-Model Implications:** DB `CHECK` constraints or transactional domain guards validating `(operational_status, verification_status, listing_status)` tuples.
- **Failure Scenarios:** Creator archives a `LISTED` strategy → rejected with `400` until delisted/unlisted.
- **Acceptance Criteria:** Invalid cross-state combinations are rejected; `SUSPENDED` blocks new `subscribe` calls with `409`.
- **Dependencies:** `ADR-003`, `ADR-005`.

---

## 4. Quantitative Methodology

- **Proposed Decision:**
  - **Evaluation Window:** Rolling 30-day window (`[T - 30d, T]`) evaluated daily at `00:00 UTC` (`evaluation_window_end = T`).
  - **Data Sufficiency:** Require `sample_size >= 30` closed trades AND `observation_window >= 14 days`; otherwise record `INSUFFICIENT_DATA`.
  - **Sharpe Annualization:** Compute daily return series from closed-trade PnL; annualize via `mean(r) / std(r) * sqrt(252)` (equities) or `sqrt(365)` (crypto), matching `asset_class`.
  - **Consecutive-Breach & Recovery:** `SUSPENDED` requires 2 consecutive `WARNING` windows. A single `HEALTHY` evaluation resets the consecutive-breach counter to `0`.
- **Technical Rationale:** Standardizes Sharpe across asset classes and prevents transient volatility from triggering premature suspension.
- **Data-Model Implications:** Store `consecutive_breach_count` and `asset_class` on `MARKETPLACE_LISTINGS` / `STRATEGIES`.
- **Failure Scenarios:** Zero-volatility window (`std(r) == 0`) → return `sharpe_ratio = 0.0` with `INSUFFICIENT_DATA` / warning flag rather than `NaN`/`ZeroDivisionError`.
- **Acceptance Criteria:** Zero-std windows do not crash; 1 breach → `WARNING`, 1 healthy → reset, 2 consecutive breaches → `SUSPENDED`.
- **Dependencies:** `ADR-004`, `ADR-006`.

---

## 5. Financial Integrity

- **Proposed Decision:**
  - **Revenue Basis:** Net settled subscription revenue (`gross_amount - payment_processor_fees - refunds - chargebacks`).
  - **Ledger:** Append-only `REVENUE_LEDGER_ENTRIES` (`id, listing_id, config_version_id, period_key, entry_type, gross_amount, fee_amount, net_amount, platform_share, creator_share, idempotency_key`).
  - **Refunds & Chargebacks:** Recorded as negative adjustment entries against the creator's unsettled balance (or carried forward as `creator_liability` if already paid out).
  - **Idempotent Settlement:** `UNIQUE(idempotency_key)` per `(listing_id, period_key, entry_type)`.
- **Technical Rationale:** Prevents double-payouts and ensures chargebacks do not leave the platform absorbing creator overpayments.
- **Data-Model Implications:** `REVENUE_LEDGER_ENTRIES` + `CREATOR_BALANCES` view/table.
- **Failure Scenarios:** Settlement job retries after timeout → `UNIQUE(idempotency_key)` prevents duplicate ledger rows.
- **Acceptance Criteria:** Re-running settlement for the same `period_key` produces zero duplicate entries; refunds reduce creator payable balance.
- **Dependencies:** `ADR-005`.

---

## 6. Execution Provenance (ADR-008 Extension)

- **Proposed Decision:**
  - Extend `BACKTEST_RUNS` and `PAPER_TRADING_SESSIONS` to record an immutable `execution_context` JSONB / columns:
    - `market_data_version` (dataset/provider ID + snapshot timestamp)
    - `execution_engine_version` (git SHA or semver)
    - `timeframe` (e.g., `1h`, `1d`)
    - `instrument_universe` (list of symbols/exchanges)
    - `fee_bps`, `slippage_bps`, `evaluation_start`, `evaluation_end`
- **Technical Rationale:** Identical `config_hash` parameters produce different results across data revisions, timeframes, or cost assumptions.
- **Data-Model Implications:** Add `execution_context` (non-null) to `BACKTEST_RUNS` and `PAPER_TRADING_SESSIONS`.
- **Failure Scenarios:** Missing `market_data_version` or `fee_bps` → reject backtest/paper-trade persistence with `400`.
- **Acceptance Criteria:** Every `BACKTEST_RUNS` and `PAPER_TRADING_SESSIONS` row is reproducible from `config_version_id` + `execution_context`.
- **Dependencies:** `ADR-008`.

---

## 7. Audit Integrity & Outbox

- **Proposed Decision:**
  - Write `STRATEGY_AUDIT_EVENTS` and `OUTBOX_EVENTS(id, aggregate_id, event_type, payload, status, retry_count, next_retry_at)` in the **same** DB transaction as the state mutation.
  - A separate outbox relay publishes pending events to downstream consumers (notifications, analytics) with exponential backoff and dead-lettering after max retries.
- **Technical Rationale:** Guarantees at-least-once downstream delivery without dual-write inconsistency between DB state and event publication.
- **Data-Model Implications:** Add `OUTBOX_EVENTS` table with index on `(status, next_retry_at)`.
- **Failure Scenarios:** Notification service down during delisting → DB transaction still commits; outbox relay retries until delivered.
- **Acceptance Criteria:** No state transition occurs without a matching `STRATEGY_AUDIT_EVENTS` + `OUTBOX_EVENTS` row in the same transaction.
- **Dependencies:** `ADR-002`, `ADR-003`, `ADR-006`.
