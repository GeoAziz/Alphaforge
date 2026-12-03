# AlphaForge Strategies Subsystem — Engineering Overview

**Status:** Evidence-based audit & reference  
**Scope:** Frontend (`/strategies`), FastAPI routes (`backend/routes/strategy_routes.py`, `backend/main.py`), Strategy services (`backend/services/strategy_*.py`), and persistence.

---

## 1. Verified Architecture & Dependency Diagram

```mermaid
flowchart LR
    UI["Frontend: /strategies\n(src/app/strategies/page.tsx)"] -->|"GET/POST /v1/strategies\nPOST /v1/strategies/compare"| SR["FastAPI Router\n(backend/routes/strategy_routes.py)"]
    SR --> SM["StrategyManagementService\n(In-Memory CRUD & Ownership)"]
    SR --> SPM["StrategyPerformanceMonitor\n(Health & Delisting Thresholds)"]

    MAIN["FastAPI App\n(backend/main.py)"] -->|"User/Marketplace/Perf"| SS["StrategyService"]
    MAIN -->|"No-Code Rules/Templates"| SC["StrategyConfiguratorService"]
    MAIN -->|"Personality Badges"| SP["StrategyPersonalityService"]

    SS --> DB[(Supabase\ncreator_strategies, users, paper_trades)]
    SC --> DB
    SP --> DB

    SMS["StrategyMarketplaceService\n(Disconnected from HTTP routes)"] -.->|"Unwired"| DB
```

---

## 2. API Endpoint Inventory

### `backend/routes/strategy_routes.py` (`/v1/strategies`, included in `backend/main.py:681`)
| Method | Path | Handler | Backing Service | Status |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/v1/strategies/compare` | `compare_strategies` | Inline scoring logic (3 sample defaults if `strategies` omitted) | Implemented |
| `GET` | `/v1/strategies` | `list_strategies` | `StrategyManagementService.list_strategies` | Implemented |
| `POST` | `/v1/strategies` | `create_strategy` | `StrategyManagementService.create_strategy` | Implemented |
| `GET` | `/v1/strategies/{strategy_id}` | `get_strategy` | `StrategyManagementService.get_strategy` | Implemented |
| `PATCH` | `/v1/strategies/{strategy_id}/status` | `update_strategy_status` | Calls `_strategy_manager.update_strategy_status` | **Broken** (method missing on `StrategyManagementService`) |
| `DELETE` | `/v1/strategies/{strategy_id}` | `delete_strategy` | `StrategyManagementService.delete_strategy` | Implemented |
| `POST` | `/v1/strategies/{strategy_id}/evaluate` | `evaluate_strategy_health` | `StrategyPerformanceMonitor.evaluate_strategy` | Implemented |

### `backend/main.py` (Direct app routes)
- `StrategyService` (`backend/main.py:251`): `get_user_strategies`, `get_marketplace_strategies`, `get_strategy_performance`, `subscribe_to_strategy`, `get_user_subscriptions`, `start_paper_trade_strategy`.
- `StrategyConfiguratorService` (`backend/main.py:693`): `create_strategy`, `list_user_strategies`, `update_strategy`, `delete_strategy`, `activate_strategy`, `simulate_strategy`, `get_templates`.
- `StrategyPersonalityService` (`backend/main.py:348`): `get_personality` (`/api/...` at `main.py:5679`).

---

## 3. Service Responsibility Matrix

| Service | File | Responsibility | Persistence | Integration Status |
| :--- | :--- | :--- | :--- | :--- |
| `StrategyManagementService` | `backend/services/strategy_manager.py` | CRUD, parameter validation, owner-scoped access, history log | In-memory (`self.strategies`) | Wired to `/v1/strategies` |
| `StrategyPerformanceMonitor` | `backend/services/strategy_performance_monitor.py` | Evaluates Sharpe, drawdown, win rate for `HEALTHY` / `WARNING` / `DELIST_TRIGGERED` | Stateless | Wired to `POST /v1/strategies/{id}/evaluate` |
| `StrategyService` | `backend/services/strategy_service.py` | User strategies, approved marketplace listings, paper-trade performance | Supabase | Wired in `backend/main.py` |
| `StrategyConfiguratorService` | `backend/services/strategy_configurator.py` | No-code rule validation (`signal_filters`, `position_sizing`, `risk_controls`), templates | Supabase | Wired in `backend/main.py` |
| `StrategyPersonalityService` | `backend/services/strategy_personality.py` | Maps strategy traits to `PERSONALITY_PROFILES` badges/avatars | Supabase | Wired in `backend/main.py` |
| `StrategyMarketplaceService` | `backend/services/strategy_marketplace_service.py` | Submission, 5% backtest tolerance, 4-week paper gate, 30% commission | Supabase | **Disconnected** (imported at `main.py:76`, not instantiated/routed) |

---

## 4. Database Ownership & Persistence Map

- **Supabase (`creator_strategies`, `users`, `paper_trades`)**: Used by `StrategyService`, `StrategyConfiguratorService`, `StrategyPersonalityService`, and `StrategyMarketplaceService`.
- **In-Memory (`Dict[str, TradingStrategy]`)**: Used by `StrategyManagementService` (`/v1/strategies`). Data is lost on process restart and is **not** synchronized with Supabase.

---

## 5. Lifecycle & State-Transition Diagram

Defined in `StrategyStatus` (`backend/services/strategy_manager.py:16-22`):

```mermaid
stateDiagram-v2
    [*] --> draft: create_strategy()
    draft --> active: activate_strategy() [owner only]
    active --> paused: pause_strategy() [owner only]
    paused --> active: activate_strategy() [owner only]
    draft --> archived: delete_strategy() / archive
    active --> archived: delete_strategy() / archive
    paused --> archived: delete_strategy() / archive
```

- **Note:** `StrategyStatus.BACKTEST_REQUIRED` is defined in the enum but has no transition method enforcing it in `StrategyManagementService`.
- **Authorization:** `StrategyManagementService` enforces `strategy.created_by == user_id` on `get_strategy`, `list_strategies`, `update_strategy`, `activate_strategy`, `pause_strategy`, and `delete_strategy`.

---

## 6. Performance Monitoring & Marketplace Enforcement

- **Performance Monitor (`StrategyPerformanceMonitor`)**:
  - Default `MonitorThresholds`: `min_sharpe_ratio = 0.5`, `warning_sharpe_ratio = 1.0`, `max_drawdown_pct = 25.0`, `warning_drawdown_pct = 15.0`, `min_win_rate = 0.35`.
  - Returns `DELIST_TRIGGERED` (`SUSPEND_AND_REVIEW`) if Sharpe < 0.5 or drawdown > 25.0%; `WARNING` (`MONITOR_CLOSELY`) if Sharpe < 1.0, drawdown > 15.0%, or win rate < 35%.
  - **Limitation:** Evaluation is on-demand via `POST /v1/strategies/{id}/evaluate`; there is no automated background delisting job.
- **Marketplace Rules (`StrategyMarketplaceService`)**:
  - `VERIFICATION_TOLERANCE = 0.05`, `PAPER_TRADING_WEEKS = 4`, and `COMMISSION_PCT = 0.30` are implemented inside service methods (`verify_strategy_backtest`, `start_paper_trade_gate`, `calculate_revenue_share`), **but the service is not wired to any HTTP route**.

---

## 7. Implementation Maturity Register

| Capability | Maturity | Notes |
| :--- | :--- | :--- |
| Strategy Comparison (`/v1/strategies/compare`) | **Implemented** | Uses request payload or 3 hardcoded sample profiles. |
| In-Memory Strategy CRUD (`/v1/strategies`) | **Partially Implemented** | Works for list/create/get/delete; `PATCH .../status` is broken. |
| Frontend Strategy Hub (`/strategies`) | **Partially Implemented** | Calls `/v1/strategies` and `/v1/strategies/compare`; uses hardcoded `user_id=default-user`. |
| Performance Monitor (`StrategyPerformanceMonitor`) | **Implemented (On-Demand)** | Stateless evaluation; no automated scheduler/delisting hook. |
| Marketplace Verification & Revenue Share | **Disconnected** | Logic exists in `StrategyMarketplaceService` but has no active route. |

---

## 8. Known Defects, Integration Gaps & Technical Debt

1. **Defect (`backend/routes/strategy_routes.py`)**: `PATCH /v1/strategies/{strategy_id}/status` calls `_strategy_manager.update_strategy_status(...)`, which does not exist on `StrategyManagementService` (it has `activate_strategy` and `pause_strategy` instead).
2. **Persistence Split**: `/v1/strategies` uses in-memory `StrategyManagementService`, while `backend/main.py` routes use Supabase-backed `StrategyService`.
3. **Auth Boundary**: `/v1/strategies` routes accept `user_id` as a client-supplied query/body parameter (`default="default-user"`) instead of deriving it from an authenticated session/JWT.
4. **Disconnected Marketplace**: `StrategyMarketplaceService` is imported in `backend/main.py:76` but never instantiated or exposed.
5. **Test & Build Baseline**:
   - `backend/.venv/bin/pytest backend/tests/test_strategy_manager_authorization.py -q`: **1 passed** (6 deprecation warnings from `pytz`, `dateutil`, and `datetime.utcnow()`).
   - `npx tsc --noEmit`: **0 errors** in `src/app/strategies/page.tsx`; 23 pre-existing errors exist in unrelated files (`src/__tests__/components.test.tsx`, `src/app/(terminal)/community/page.tsx`, `src/app/(terminal)/portfolio/page.tsx`, `src/app/(terminal)/tournaments/page.tsx`, `src/components/dashboard/*`, `src/components/signals/*`).

---

## 9. Prioritized Engineering Milestones

1. **M1 — Fix `/v1/strategies/{id}/status` & Auth Context**
   - *Acceptance Criteria:* Route `ACTIVE`/`PAUSED` transitions to `activate_strategy`/`pause_strategy` (or add `update_strategy_status`), and derive `user_id` from auth middleware.
2. **M2 — Unify Persistence**
   - *Acceptance Criteria:* Back `StrategyManagementService` (or `/v1/strategies`) with Supabase `creator_strategies` so strategies survive restarts and align with `StrategyService`.
3. **M3 — Wire `StrategyMarketplaceService` & Automated Monitoring**
   - *Acceptance Criteria:* Expose submission/verification/revenue-share endpoints and schedule periodic `StrategyPerformanceMonitor` checks.
