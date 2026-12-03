# AF-STRATEGIES-ARCH-002-ADD-002 — Final Targeted Clarifications

**Status:** Final Closure Addendum for Architectural Sign-Off  
**Execution Boundary:** READ-ONLY ARCHITECTURAL SPECIFICATION (No source, schema, config, or deployment changes)  
**Parent Specifications:** [AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002_CLOSURE_SPEC.md), [AF-STRATEGIES-ARCH-002-ADD-001.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/AF-STRATEGIES-ARCH-002-ADD-001.md)

---

## 1. Authorization
- **First-Administrator Provisioning:** Bootstrapped once via an out-of-band, idempotent seed script/CLI using `BOOTSTRAP_ADMIN_UID` (or `service_role` migration) that inserts the initial `Administrator` row into `user_roles` and records a `ROLE_GRANTED` event in `ROLE_AUDIT_EVENTS`; disabled in runtime API endpoints.
- **Role Audit Records:** Every grant or revocation writes an append-only `ROLE_AUDIT_EVENTS(id, target_user_id, role, action, actor_id, reason, created_at)` row in the same DB transaction as `user_roles`.
- **Worker JWT Specification:**
  - `iss`: `alphaforge-internal-auth`
  - `aud`: `alphaforge-strategies-api`
  - `exp`: short-lived (`<= 15 minutes`), rotated automatically via JWKS / symmetric key-ID (`kid`) rotation with dual-key overlap window.
  - **Permitted Actions:** Read `active`/`LISTED` strategy metrics, write `PERFORMANCE_SNAPSHOTS`, and trigger `WARNING` / `SUSPENDED` escalations only.

---

## 2. Database Integrity
- **Identical `config_hash` Across Versions:** Allowed across *different* strategies or if a creator reverts to an earlier config (`version_number` increments monotonically; `UNIQUE(strategy_id, version_number)` is enforced, while `UNIQUE(strategy_id, config_hash)` is **dropped** in favor of deduplicating only consecutive identical saves at the application layer).
- **DB-Level Immutability:** Enforced via PostgreSQL `BEFORE UPDATE OR DELETE` trigger raising `insufficient_privilege` / `check_violation` on `STRATEGY_CONFIG_VERSIONS`, `BACKTEST_RUNS`, `PERFORMANCE_SNAPSHOTS`, `STRATEGY_AUDIT_EVENTS`, `ROLE_AUDIT_EVENTS`, and `REVENUE_LEDGER_ENTRIES`.
- **Outbox Separation:** `OUTBOX_EVENTS` stores immutable `event_id` and `payload` in `OUTBOX_EVENTS`, while mutable delivery state (`status`, `retry_count`, `next_retry_at`, `last_error`, `delivered_at`) lives in a separate `OUTBOX_DELIVERY_STATE(event_id PK/FK, ...)` table (or only delivery columns are updatable via a restricted trigger).

---

## 3. Lifecycle Invariants
- **Open-Position Treatment:**
  - On `paused`, `SUSPENDED`, or `DELISTED`: **no new entry signals** are emitted to subscribers; existing open positions remain managed by their attached stop-loss/take-profit/exit rules (or manual close by the subscriber).
  - Subscription termination (`UNSUBSCRIBED` or `DELISTED`) **never** force-liquidates or orphans active positions; positions transition to `EXIT_ONLY` management until closed.
- **Cross-Table Invariant Enforcement:** Enforced in the service-layer transaction using `SELECT ... FOR UPDATE` on `STRATEGIES` + `MARKETPLACE_LISTINGS` and a PostgreSQL `CONSTRAINT TRIGGER` (`DEFERRABLE INITIALLY DEFERRED`) verifying `(operational_status, verification_status, listing_status)` consistency at `COMMIT`.

---

## 4. Quantitative Methodology
- **Equity Denominator & Daily Return Series:** Daily mark-to-market return `r_t = (E_t - E_{t-1}) / E_{t-1}` using allocated strategy capital `E_0` as initial equity, marked at `00:00 UTC` daily.
- **Open Positions, No-Trade Days, Overlapping Trades & Costs:**
  - Open positions are marked-to-market daily at `00:00 UTC` (unrealized PnL included).
  - No-trade days with zero open exposure record `r_t = 0.0`.
  - Overlapping trades aggregate into the single daily portfolio equity curve `E_t`, net of `fee_bps` and `slippage_bps`.
- **Overlapping 30-Day Windows:** Consecutive-breach escalation (`2` breaches → `SUSPENDED`) evaluates **non-overlapping** 14-day evaluation periods (or requires `>= 14 days` between breach 1 and breach 2) to avoid correlated double-counting of the same drawdown event.
- **Undefined vs. Zero Sharpe:** `std(r) == 0` (e.g., all-flat window) records `sharpe_ratio = NULL` and `health_status = INSUFFICIENT_DATA` (not `0.0`). Genuine `mean(r) == 0` with `std(r) > 0` records `sharpe_ratio = 0.0`.

---

## 5. Financial Integrity
- **Currency, Settlement & Rounding:** All ledger amounts are denominated in `USD` (or `USDC`) stored as integer minor units (`cents` / `1e-6` fixed-point `NUMERIC(18, 6)`), rounded half-even at settlement. Settlement runs on a closed UTC calendar-month boundary (`period_key = YYYY-MM`).
- **Payouts, Negative Balances & Reconciliation:**
  - `PAYOUT_RECORDS(id, creator_id, period_key, amount, status, idempotency_key)` tracks actual disbursements.
  - Refunds/chargebacks post as negative `REVENUE_LEDGER_ENTRIES` attributed to the original `listing_id` and `source_payment_id`; if `CREATOR_BALANCES < 0`, payouts are held until net positive.
- **Double-Count Prevention:** `UNIQUE(source_payment_id, entry_type)` on `REVENUE_LEDGER_ENTRIES` guarantees a refund or chargeback for a given payment can only be posted once.

---

## 6. Execution Provenance
- **Immutable Market-Data References:** `execution_context.market_data_version` references an immutable snapshot URI/checksum (e.g., `dataset_id@sha256:...`) retained in object storage for the lifetime of any `VERIFIED` or `LISTED` strategy.
- **Execution Assumptions:** `execution_context` also records `bar_alignment`, `fill_assumption` (`close`, `next_open`, `vwap`), `margin_mode`, and `initial_capital`.
- **Refined Reproducibility Criterion:** Any `BACKTEST_RUNS` or `PAPER_TRADING_SESSIONS` row is reproducible within deterministic floating-point tolerance (`1e-6`) **provided** the referenced `market_data_version` snapshot and `execution_engine_version` container/SHA are retained.

---

## 7. Audit / Outbox
- **Stable Event IDs & Consumer Idempotency:** Every `OUTBOX_EVENTS` row carries a UUIDv4 `event_id`; downstream consumers must deduplicate on `event_id` (`PROCESSED_EVENTS(event_id PK)`).
- **Replay, Dead-Letter & Ordering:**
  - Failed deliveries retry with exponential backoff up to `MAX_RETRIES = 10`, then move to `DEAD_LETTER` for manual/CLI replay.
  - Per-strategy ordering is preserved by processing `OUTBOX_EVENTS` with the same `aggregate_id` (`strategy_id`) sequentially by `created_at` / `sequence_id`.
