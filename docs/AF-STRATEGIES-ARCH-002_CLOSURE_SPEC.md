# AF-STRATEGIES-ARCH-002 — Strategy Architecture & Governance Closure (Rev 2)

**Status:** Consolidated Revision for Final Architectural Sign-Off  
**Execution Boundary:** READ-ONLY ARCHITECTURAL SPECIFICATION (No source, schema, config, or deployment changes)  
**Prerequisite Reference:** [STRATEGY_SYSTEM_OVERVIEW.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/STRATEGY_SYSTEM_OVERVIEW.md)

---

## 1. Authentication, Authorization & Role Boundaries (ADR-001)

### Decision Rationale
Firebase ID token verification (`verify_firebase_token`) proves **identity**, not **authorization**. Treating authentication as sufficient authorization would allow any authenticated user to invoke reviewer, admin, or monitoring actions.

### Role & Permission Matrix
| Actor | Allowed Operations | Forbidden Operations |
| :--- | :--- | :--- |
| **Creator** | Create/read/update own strategies (`draft`/`paused`); submit to marketplace; view own paper/backtest provenance | Approve/reject own marketplace submission; delist; read other users' private drafts |
| **Subscriber** | Read `LISTED` marketplace strategies; subscribe/unsubscribe; view public performance snapshots | Mutate creator configs; view private/unlisted strategies |
| **Marketplace Reviewer** | Read submitted (`PENDING`/`UNDER_REVIEW`) strategies; approve/reject verification; request changes | Modify strategy trading parameters; access revenue payouts |
| **Administrator** | Override suspension/reinstatement; manage reviewer roles; view full audit logs | Bypass immutable provenance/audit logs |
| **Monitoring Worker** | Read active/listed metrics; record evaluation snapshots; trigger `WARNING` or `SUSPENDED` escalation | Modify strategy parameters; delete records; issue payouts |

### Unresolved Questions
- Are reviewer and administrator claims stored in Firebase Custom Claims or a `user_roles` table in Supabase?

### Acceptance Criteria
- Every endpoint enforces both `verify_firebase_token` (or service-account/worker token) and an explicit role/ownership guard.
- Cross-tenant reads/mutations and privilege-escalation attempts return `403 Forbidden` (or `404` for non-public resources).

---

## 2. Canonical Domain Model & Persistence Architecture (ADR-002)

### Decision Rationale
Simply moving `TradingStrategy` into one `creator_strategies` table conflates mutable metadata with immutable trading configurations, overwrites historical backtest/paper-trade attribution, and lacks an audit trail.

### Canonical Data Model
```mermaid
erDiagram
    STRATEGIES ||--o{ STRATEGY_CONFIG_VERSIONS : has
    STRATEGY_CONFIG_VERSIONS ||--o{ BACKTEST_RUNS : generates
    STRATEGY_CONFIG_VERSIONS ||--o{ PAPER_TRADING_SESSIONS : runs
    STRATEGY_CONFIG_VERSIONS ||--o{ PERFORMANCE_SNAPSHOTS : measured_by
    STRATEGIES ||--o{ MARKETPLACE_LISTINGS : published_as
    STRATEGIES ||--o{ STRATEGY_AUDIT_EVENTS : logs

    STRATEGIES {
        uuid id PK
        string owner_id
        string name
        string strategy_type
        string operational_status
        uuid active_config_version_id FK
        timestamp created_at
    }
    STRATEGY_CONFIG_VERSIONS {
        uuid id PK
        uuid strategy_id FK
        int version_number
        jsonb parameters
        jsonb risk_controls
        string config_hash
        timestamp created_at
    }
    BACKTEST_RUNS {
        uuid id PK
        uuid config_version_id FK
        jsonb metrics
        boolean passed
        timestamp executed_at
    }
    PAPER_TRADING_SESSIONS {
        uuid id PK
        uuid config_version_id FK
        string status
        timestamp started_at
        timestamp ended_at
    }
    PERFORMANCE_SNAPSHOTS {
        uuid id PK
        uuid config_version_id FK
        string source_type
        int sample_size
        jsonb metrics
        string health_status
        timestamp evaluated_at
    }
    MARKETPLACE_LISTINGS {
        uuid id PK
        uuid strategy_id FK
        uuid approved_config_version_id FK
        string verification_status
        string listing_status
        numeric commission_pct
    }
    STRATEGY_AUDIT_EVENTS {
        uuid id PK
        uuid strategy_id FK
        string actor_id
        string actor_role
        string event_type
        jsonb payload
        timestamp created_at
    }
```

### Unresolved Questions
- Retention policy for superseded `STRATEGY_CONFIG_VERSIONS` and `PERFORMANCE_SNAPSHOTS`.

### Acceptance Criteria
- Zero in-memory-only strategy state; all CRUD, provenance, and audit records persist in Supabase.

---

## 3. Lifecycle Governance: Operational vs. Marketplace Status (ADR-003)

### Decision Rationale
A creator pausing a strategy (`operational_status`) is distinct from a reviewer rejecting or an admin suspending a public listing (`listing_status` / `verification_status`).

### Dual State Machines
1. **Operational Status** (`STRATEGIES.operational_status`):
   - `draft` → `backtest_required` → `active` ↔ `paused` → `archived`
   - **Actors:** Creator (own strategy), Admin (override).
2. **Marketplace & Verification Status** (`MARKETPLACE_LISTINGS`):
   - `verification_status`: `PENDING` → `UNDER_REVIEW` → `VERIFIED` | `REJECTED` | `EXPIRED`
   - `listing_status`: `UNLISTED` → `PAPER_GATE` → `LISTED` ↔ `SUSPENDED` → `DELISTED`
   - **Actors:** Creator (`submit` / `unlist`), Reviewer (`verify` / `reject`), Monitoring Worker (`suspend` via escalation), Admin (`reinstate` / `delist`).

### Acceptance Criteria
- Invalid transitions return `400 Bad Request` with explicit state-transition error details.
- Every transition writes an immutable `STRATEGY_AUDIT_EVENTS` record.

---

## 4. Performance Calculation & Escalation Rules (ADR-004)

### Decision Rationale
Single-point threshold breaches on small sample sizes cause false-positive delistings.

### Methodology & Data Sufficiency
- **Minimum Sample & Window:** Evaluation requires `sample_size >= 30` closed trades AND `observation_window >= 14 days` (otherwise status = `INSUFFICIENT_DATA`, no escalation).
- **Metrics:** Annualized Sharpe ratio, maximum peak-to-trough drawdown %, and win rate computed from `paper_trades` attributed to `config_version_id`.
- **Escalation Ladder (No Instant Delisting):**
  1. **1st Breach:** `WARNING` (notify creator + log).
  2. **2 Consecutive Breaches** (across distinct evaluation windows): `SUSPENDED` (hide from new subscribers; notify creator & admin).
  3. **Admin/Reviewer Confirmation** (or unaddressed suspension > 14 days): `DELISTED`.

### Acceptance Criteria
- Strategies with `< 30` closed trades or `< 14` days of data never trigger `WARNING` or `SUSPENDED`.

---

## 5. Marketplace Submission, Verification & Revenue Accounting (ADR-005)

### Workflow
1. **Submit:** Creator submits an immutable `config_version_id` with backtest report (`PENDING`).
2. **Verify:** Reviewer (or automated verifier) checks backtest reproducibility within `VERIFICATION_TOLERANCE = 0.05` (`VERIFIED` or `REJECTED` with reason).
3. **Paper-Trade Gate:** `PAPER_TRADING_WEEKS = 4` minimum duration AND minimum `30` closed paper trades on the exact `approved_config_version_id`.
4. **Publish:** Transitions to `LISTED`.
5. **Financial Accounting:** Platform commission (`COMMISSION_PCT = 0.30`) and creator share (`0.70`) are recorded as immutable ledger entries per billing/settlement period, referencing `listing_id` and `config_version_id`.

### Acceptance Criteria
- Unverified or paper-gate-incomplete strategies cannot transition to `LISTED`.

---

## 6. Monitoring Reliability, Idempotency & Recovery (ADR-006)

### Reliability Guarantees
- **Idempotency Key:** `(config_version_id, evaluation_window_end)` prevents duplicate `PERFORMANCE_SNAPSHOTS` and duplicate escalation transitions.
- **Concurrency Protection:** Optimistic locking / advisory lock per `strategy_id` during evaluation and status transitions.
- **Retry & Fail-Closed:** Transient DB/network errors retry with exponential backoff; exhausted retries log an alert and **never** trigger `SUSPENDED` or `DELISTED`.

### Acceptance Criteria
- Re-running the same evaluation window produces no duplicate snapshots or duplicate audit events.

---

## 7. Frontend / Backend API Contract Consistency (ADR-007)

### Contract Rules
- **Auth:** Frontend attaches `Authorization: Bearer <firebase_id_token>` on all `/v1/strategies*` requests; no `user_id` query/body parameter.
- **Error Semantics:** Standardized JSON error envelope `{ "detail": "...", "code": "..." }` for `400` (validation/transition), `401` (unauthenticated), `403` (forbidden), `404` (not found), `409` (conflict/idempotency).
- **UI Scope:** Marketplace submission and monitoring controls are only enabled once `ADR-001` through `ADR-006` endpoints are live.

---

## 8. Strategy Configuration Versioning & Performance Provenance (ADR-008)

### Decision Rationale
Without immutable configuration versioning, editing a strategy's parameters invalidates historical backtests, paper-trading results, and marketplace verification claims.

### Specification
- Every parameter or risk-control change creates a new immutable `STRATEGY_CONFIG_VERSIONS` row with a deterministic `config_hash` (SHA-256 of canonical JSON).
- Every `BACKTEST_RUNS`, `PAPER_TRADING_SESSIONS`, `PERFORMANCE_SNAPSHOTS`, and `MARKETPLACE_LISTINGS` record references `config_version_id` (not just `strategy_id`).
- Modifying a `LISTED` strategy's parameters creates a new `draft` `config_version_id` without altering the live `approved_config_version_id` until re-verified.

### Acceptance Criteria
- Every performance metric and verification badge is traceable to an exact, immutable `config_version_id` and `config_hash`.

---

## Prioritized Implementation Dependencies

```mermaid
flowchart TD
    A1["1. ADR-001: Auth & RBAC"] --> A2["2. ADR-002 & ADR-008: Canonical Model + Versioning"]
    A2 --> A3["3. ADR-003: Dual Lifecycle State Machines"]
    A3 --> A4["4. ADR-004 & ADR-006: Monitoring, Escalation & Idempotency"]
    A3 --> A5["5. ADR-005: Marketplace & Ledger"]
    A1 --> A6["6. ADR-007: Frontend Contract Alignment"]
    A4 --> A6
    A5 --> A6
```
