# AF-SUBSCRIBER-UX-002 — Technical Evidence Closure Report

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001  
**Investigation mode:** Read-only source inspection  
**Inspected branch / HEAD:** `feature/af-ai-initiative` / `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Source state:** Dirty worktree; material inspected files are modified or untracked.  
**Execution boundary:** No tests, builds, endpoint calls, live services, databases, deployments, or external services were run.

## Status labels

- **VERIFIED IN SOURCE** — directly visible in the inspected worktree source/configuration.
- **NOT PRESENT IN SOURCE** — searched relevant implementation surfaces and found no such control/capability there; this does not prove it cannot exist outside the repository.
- **CONFIGURATION-DEPENDENT** — outcome depends on runtime or deployment configuration not established from source alone.
- **NOT VERIFIED** — evidence is insufficient to establish the behavior.
- **PROPOSED / RECOMMENDED** — a product/technical decision for a later stage, not an existing behavior or approved change.

## 1. Executive findings

1. **[VERIFIED IN SOURCE]** `backend/routes/subscriber_routes.py` registers **19** endpoints under `/v1/subscriber`. None of the handlers or the router declares a Firebase dependency, caller UID, role check, ownership check, or database query. The endpoints read and mutate module-global sample lists/dictionaries.
2. **[VERIFIED IN SOURCE]** The new subscriber API client calls `/v1/subscriber` directly and does not attach a Firebase ID token. The frontend’s general API client does attach a token, but the plural marketplace subscription endpoint it calls has no token dependency and expects `user_id` as a query parameter, while the client supplies it in the JSON body.
3. **[VERIFIED IN SOURCE]** Path A and Path B are materially different. Path A’s current request does not match the backend signature and appears to be rejected by FastAPI request validation before the handler executes; this was established by source contract only, not runtime probing. If called with the required query, Path A attempts a durable `strategy_subscriptions` insert with percentage allocation and no capital ledger mutation. Path B validates only a sample account and numeric allocation, mutates process-local sample balances, appends a process-local transaction, and returns an `ACTIVE` subscription.
4. **[VERIFIED IN SOURCE]** Path B’s success screen states “Subscription Provisioned,” “Capital Allocation Committed,” and “Strategy Execution Activated.” Its handler implements none of payment/settlement, provisioning, or execution activation; it only changes in-memory sample state.
5. **[VERIFIED IN SOURCE]** Subscriber financial screens mix module-global sample API data, frontend mock constants, hard-coded values, and operational monitoring metrics. Durable subscriber account equity, pool NAV, positions, fills, fees/funding, a financial ledger, statements, and subscriber TWR/MWR calculations were not identified in the new subscriber API.
6. **[VERIFIED IN SOURCE]** Frontend role labels are derived from email prefixes when the Next session is created. The middleware checks only whether a signed session is valid; it does not gate routes by role. Backend administrator APIs use a Firebase UID allowlist, while the `user_roles` and `reviewer_assignments` schemas were not found to be consulted by the inspected route code.
7. **[CONFIGURATION-DEPENDENT]** Repository Kubernetes manifests describe internet-facing ingress routing API host paths to the backend and do not show authentication annotations. The active deployment, DNS, gateway policy, and any external authentication layer are **NOT VERIFIED**.
8. **[VERIFIED IN SOURCE]** The worktree is substantially dirty. The subscriber router/client/pages and role-related route files include untracked files; relevant existing files are modified. The recorded HEAD is not a clean, self-contained representation of the inspected subscriber implementation. No designated clean revision for the next review was identified.

This report corrects AF-SUBSCRIBER-UX-001 where it could be read as if the plural marketplace route used by the current UI were the authenticated singular route. The route actually called by the listing UI is `/api/strategies/{strategy_id}/subscribe`; the separately registered `/api/strategy/subscribe` route is not that caller’s URL.

## 2. Complete subscriber endpoint inventory

### Shared endpoint behavior

- **[VERIFIED IN SOURCE]** Router declaration: `backend/routes/subscriber_routes.py:6`; mounted by `backend/main.py:684`. Effective paths below combine prefix `/v1/subscriber` with each route.
- **[VERIFIED IN SOURCE]** The router has no `dependencies=...`; each listed handler has no `Depends(...)` parameter. `main.py` mounts it without router-level dependencies. The global middleware shown in `backend/main.py:709-722` adds security headers; CORS, trusted-host, rate-limit, and performance middleware are not caller authentication.
- **[VERIFIED IN SOURCE]** The route module declares `_ACCOUNTS`, `_SUBSCRIPTIONS`, `_POSITIONS`, `_EXECUTIONS`, `_INCIDENTS`, `_TRANSACTIONS`, `_PROFILE`, and `_PREFERENCES` as module-level state (`subscriber_routes.py:9-230`). It imports no database/service/auth dependency. Mutations last only in the current Python process and are not durable across restart; multiple worker processes/replicas can diverge.
- **[VERIFIED IN SOURCE]** Request schemas are at `subscriber_routes.py:232-253`. `CreateSubscriptionRequest` requires `strategyId`, `strategyName`, `accountId`, and `allocatedCapital`; `provider` defaults to `"AlphaForge Provider"`. Intent request requires `intent`; profile requires `fullName` and `email`; preferences require `displayCurrency`, `timezone`, `reducedMotion`, and `emailAlerts`. FastAPI/Pydantic request-shape/type failures use framework validation (normally HTTP 422). No explicit business validation is present for profile/preference values.
- **[VERIFIED IN SOURCE]** Unless explicitly noted, successful handlers return the object/list directly with HTTP 200; no response models are declared. Unexpected exceptions are not caught in these handlers and are handled by the framework as server errors.
- **[VERIFIED IN SOURCE]** “Identity/authorization” is the same for every row: no Firebase token verification, caller UID, role, owner, or account-to-caller binding. A client-supplied ID selects an item in shared process state, not a row scoped to an authenticated subscriber.

| HTTP method and effective path | Handler and inputs | Response / explicit errors | Data, mutation, and persistence | Frontend caller |
|---|---|---|---|---|
| `GET /v1/subscriber/accounts` | `list_accounts()`; no path/query/body inputs. `subscriber_routes.py:256-258` | List of account objects; 200. | Reads `_ACCOUNTS`; read-only; module memory. | `subscriberApi.getAccounts()` via `src/components/subscriber/subscriber-context.tsx:29`; client method `src/lib/subscriber/api.ts:28`. |
| `GET /v1/subscriber/subscriptions` | `list_subscriptions()`; no inputs. `:261-263` | List of subscription objects; 200. | Reads `_SUBSCRIPTIONS`; read-only; module memory. | Client method exists at `src/lib/subscriber/api.ts:29`; no current page caller found. |
| `GET /v1/subscriber/subscriptions/{subscription_id}` | `get_subscription(subscription_id: str)`; path ID only. `:266-272` | Matching object; 404 `"Subscription not found"` when absent. | Reads `_SUBSCRIPTIONS`; module memory. | Strategy workspace page calls `getSubscription` at `src/app/(terminal)/strategies/[subscriptionId]/page.tsx:19-23`; client `api.ts:30`. |
| `POST /v1/subscriber/subscriptions` | `create_subscription(payload)`; JSON fields listed above. `:274-319` | Created object with `lifecycle: ACTIVE`; 201. 404 account absent; 400 when amount `<= 0` or exceeds sample available capital; malformed body 422. | Mutates account available/allocated amounts; appends subscription and an `ALLOCATION` transaction. No strategy lookup, currency validation, payment, settlement, provisioning, audit, or durable ledger. Module memory. | Subscription review calls `subscriberApi.createSubscription` at `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:21-34`; client `api.ts:31-40`. |
| `PATCH /v1/subscriber/subscriptions/{subscription_id}` | `update_subscription_intent(subscription_id, payload)`; path ID and JSON `intent`. `:321-334` | Updated object; 400 invalid intent (only `ENABLED` / `PAUSED_BY_SUBSCRIBER` accepted); 404 absent ID. | Mutates intent, entry permission, and last-activity timestamp in `_SUBSCRIPTIONS`. Module memory. | Workspace toggle at `src/app/(terminal)/strategies/[subscriptionId]/page.tsx:40-44`; client `api.ts:42-45`. |
| `POST /v1/subscriber/subscriptions/{subscription_id}/terminate` | `terminate_subscription(subscription_id)`; path ID, no body. `:336-345` | Updated object; 404 absent ID. | Sets lifecycle to `TERMINATION_REQUESTED`, blocks entry, updates timestamp; no close, release, settlement, or finalization. Module memory. | Workspace at `src/app/(terminal)/strategies/[subscriptionId]/page.tsx:46-49`; client `api.ts:47-50`. |
| `GET /v1/subscriber/positions` | `list_positions()`; no inputs. `:347-349` | List of positions; 200. | Reads `_POSITIONS`; module memory. | Client `api.ts:51`; no current page caller found. Positions list page instead maps `MOCK_POSITIONS`. |
| `GET /v1/subscriber/positions/{position_id}` | `get_position(position_id)`; path ID only. `:352-358` | Position object; 404 absent ID. | Reads `_POSITIONS`; module memory. | Position details page at `src/app/(terminal)/portfolio/positions/[id]/page.tsx:16-23`; client `api.ts:52`. |
| `POST /v1/subscriber/positions/{position_id}/close` | `close_position(position_id)`; path ID, no body. `:360-370` | Updated position; 403 if matching position is Model B; 404 if absent or no eligible matching object. | Model A status becomes `CLOSING`; no order submission, fill, exchange call, or final closure. Module memory. | Detail page at `src/app/(terminal)/portfolio/positions/[id]/page.tsx:36-39`; client `api.ts:53-56`. |
| `GET /v1/subscriber/executions` | `list_executions()`; no inputs. `:372-374` | List of execution objects; 200. | Reads `_EXECUTIONS`; module memory. | Client `api.ts:57`; no current page caller found; execution page uses `MOCK_EXECUTIONS`. |
| `GET /v1/subscriber/incidents` | `list_incidents()`; no inputs. `:377-379` | List of incidents; 200. | Reads `_INCIDENTS`; module memory. | Client `api.ts:58`; no current page caller found; incident page uses sample data. |
| `PATCH /v1/subscriber/incidents/{incident_id}/acknowledge` | `acknowledge_incident(incident_id)`; path ID, no body. `:382-389` | Updated incident; 404 absent ID. | Sets status to `ACKNOWLEDGED`; no audit/event record. Module memory. | Client `api.ts:59-61`; no current UI caller found. |
| `GET /v1/subscriber/transactions` | `list_transactions()`; no inputs. `:391-393` | List of transaction objects; 200. | Reads `_TRANSACTIONS`; module memory. | Client `api.ts:63`; no current page caller found; transaction page maps `MOCK_TRANSACTIONS`. |
| `POST /v1/subscriber/exchanges/{account_id}/revoke` | `revoke_exchange(account_id)`; path ID, no body. `:396-403` | Updated account; 404 if ID is absent or not Model A. | Changes sample `connectionStatus` to `DISCONNECTED`; no exchange provider or credential revocation call. Module memory. | `src/app/(terminal)/account/exchanges/page.tsx:8-12`; client `api.ts:64-66`. |
| `GET /v1/subscriber/statements/{statement_id}/download` | `download_statement(statement_id)`; path ID only. `:405-418` | Generated `text/plain` attachment; 200. No statement lookup or missing-ID response. | Builds response from fixed sample text and current generation time; no database, stored report, or ledger query. | Statement page builds fixed URL and download link at `src/app/(terminal)/statements/page.tsx:6-7, 23-28`; client `api.ts:68`. |
| `GET /v1/subscriber/profile` | `get_profile()`; no inputs. `:420-422` | Shared profile object; 200. | Reads `_PROFILE`; module memory. | `src/app/(terminal)/account/profile/page.tsx:10-15`; client `api.ts:70-76`. |
| `PUT /v1/subscriber/profile` | `update_profile(payload)`; JSON `fullName`, `email`. `:425-430` | Updated profile object; 200; malformed/missing fields 422. | Updates shared `_PROFILE`; no email verification or persistence. | Profile form at `src/app/(terminal)/account/profile/page.tsx:17-19`; client `api.ts:78-87`. |
| `GET /v1/subscriber/preferences` | `get_preferences()`; no inputs. `:432-434` | Shared preferences object; 200. | Reads `_PREFERENCES`; module memory. | `src/app/(terminal)/account/preferences/page.tsx:12-19`; client `api.ts:89-94`. |
| `PUT /v1/subscriber/preferences` | `update_preferences(payload)`; JSON `displayCurrency`, `timezone`, `reducedMotion`, `emailAlerts`. `:437-440` | Updated preferences; 200; malformed/missing fields 422. | Updates shared `_PREFERENCES`; no persistence or value validation beyond Pydantic types. | Preferences form at `src/app/(terminal)/account/preferences/page.tsx:22-25`; client `api.ts:96-108`. |

### Frontend/API mapping caveat

**[VERIFIED IN SOURCE]** Methods for subscriptions, positions, executions, incidents, transactions, acknowledgements, and statements exist in `src/lib/subscriber/api.ts`; several are not used by current listing pages. An API-client function is not evidence that a corresponding page uses it or that a durable backend capability exists. In particular, `/portfolio/positions` uses `MOCK_POSITIONS`, `/executions` uses `MOCK_EXECUTIONS`, `/transactions` uses `MOCK_TRANSACTIONS`, and the statement page exposes a fixed statement ID.

## 3. Authentication and ownership evidence

| Question | Finding |
|---|---|
| 1. Router- or endpoint-level caller authentication? | **NOT PRESENT IN SOURCE.** Subscriber router and all 19 handlers have no `Depends`, auth middleware, or identity parameter (`subscriber_routes.py:1-6, 256-440`; registration in `main.py:684`). |
| 2. Firebase ID token received and verified? | **NOT PRESENT IN SOURCE** for `/v1/subscriber`. `src/lib/subscriber/api.ts:8-24` sends JSON headers only; it does not set `Authorization`. Backend Firebase helpers exist in `backend/firebase_config.py:77-104, 119-164`, but the subscriber router does not use them. |
| 3. Caller UID established in handler? | **NOT PRESENT IN SOURCE.** No UID parameter or dependency appears in any handler. |
| 4. Requested account/subscription/position/exchange/incident/statement checked against that UID? | **NOT PRESENT IN SOURCE.** No UID exists to compare. Handlers perform global list/dictionary lookup by supplied object ID. |
| 5. Can a client-supplied ID select another subscriber’s private record? | **VERIFIED IN SOURCE:** IDs select shared module-level objects without an owner predicate, and all records in this API are process-global sample records, not subscriber-keyed database rows. **NOT VERIFIED:** whether production data or another protection layer is placed in front of this router. No cross-account request was made. Do not treat the sample fixture as evidence of actual subscriber records. |
| 6. Role check? | **NOT PRESENT IN SOURCE** in `/v1/subscriber`; no role claim/table lookup. |
| 7. SQL `user_roles`, Firebase claims, admin allowlist, other role source? | **NOT PRESENT IN SOURCE** in subscriber routes. `user_roles` is defined in `backend/database/migrations/001_strategies_architecture.sql:3-10` and seeded in `backend/scripts/seed_roles_and_strategies.py:88`, but the inspected application route code does not query it. Administrator APIs use the Firebase UID allowlist in `backend/firebase_config.py:109-116, 168-187`. |
| 8. Profile/preferences keyed by subscriber identity? | **NOT PRESENT IN SOURCE.** `_PROFILE` and `_PREFERENCES` are shared module-level dictionaries (`subscriber_routes.py:222-230`); handler signatures take no identity. |
| 9. External gateway/reverse-proxy auth required? | **CONFIGURATION-DEPENDENT / NOT VERIFIED.** Checked repository manifests show routing, TLS, and rate-limit configuration but no visible authentication annotations for these API paths (see §7). Active ingress/gateway policies cannot be established from the repo. |

The older authenticated helper `require_self_or_admin` is implemented at `backend/firebase_config.py:189-218`; it is not invoked by the subscriber router. Its presence elsewhere does not create an ownership boundary for these routes.

## 4. Subscription Path A versus Path B

### Path A — Marketplace listing

1. **Frontend caller — [VERIFIED IN SOURCE]:** `src/app/(terminal)/marketplace/page.tsx:90-97` calls `api.strategies.subscribe(selectedStrategy.id, user?.uid || 'mock-user-001')`.
2. **Client request — [VERIFIED IN SOURCE]:** `src/lib/api.ts:75-92` obtains a Firebase token and adds `Authorization: Bearer ...` when available. The subscribe method at `src/lib/api.ts:227-232` POSTs to `/api/strategies/${strategyId}/subscribe` with JSON body `{ user_id: userId }`. It supplies no `user_id` query parameter and no allocation percentage.
3. **Registered handler — [VERIFIED IN SOURCE]:** `backend/main.py:4750-4768` registers the plural path `/api/strategies/{strategy_id}/subscribe` with required `user_id: str = Query(...)` and `allocation_pct: float = Query(10.0)`. It declares no Firebase dependency and does not read the Authorization token.
4. **Contract outcome — [VERIFIED IN SOURCE; runtime NOT VERIFIED]:** The current request omits required query `user_id`; FastAPI request validation therefore appears to reject it with 422 before handler execution. No request was sent.
5. **If invoked with required query values — [VERIFIED IN SOURCE]:** Handler calls `creator_marketplace.subscribe_to_strategy(user_id, strategy_id, allocation_pct)`. `backend/services/creator_marketplace.py:237-280` looks up `creator_strategies`, rejects missing strategies or stages other than `stage_4_verified`, then inserts into `strategy_subscriptions` with `user_id`, `strategy_id`, `allocation_percentage`, lowercase status `"active"`, and `subscribed_at`.
6. **Limitations — [VERIFIED IN SOURCE]:** No account ownership check, no allocation range/currency validation, no capital reserve/debit, no payment or settlement, no provisioning/execution call, no idempotency key, no audit/ledger entry. The endpoint returns the service result through HTTP 200 even when the service returns `{success: false, error: ...}`; only a thrown exception is translated to HTTP 500. Service persistence depends on configured database mode/client; no live configuration was inspected.
7. A distinct singular route, `POST /api/strategy/subscribe`, is registered at `backend/main.py:2560-2583`. It requires `verify_firebase_token` and calls `require_self_or_admin`, then delegates to `strategy_service.subscribe_to_strategy` (`backend/services/strategy_service.py:153-184`). It is **not** the URL used by the marketplace listing client. It checks strategy existence and attempts a Supabase `strategy_subscriptions` insert with uppercase `"ACTIVE"` and `allocation_pct`; it does not implement a payment or capital ledger.

### Path B — Strategy review

1. **Frontend caller — [VERIFIED IN SOURCE]:** `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:11-35` uses the route ID, a hard-coded strategy name, active account from subscriber context, and numeric allocation. It calls `subscriberApi.createSubscription()`.
2. **Client request — [VERIFIED IN SOURCE]:** `src/lib/subscriber/api.ts:31-40` POSTs JSON to `/v1/subscriber/subscriptions` without Firebase authorization.
3. **Handler — [VERIFIED IN SOURCE]:** `backend/routes/subscriber_routes.py:274-319` checks that the supplied `accountId` exists in `_ACCOUNTS` and that the amount is positive and no greater than the sample `availableCapital`. It does not look up the strategy or verify listing eligibility, user/account ownership, currency, or user identity.
4. **Mutation/result — [VERIFIED IN SOURCE]:** It reduces sample available capital, increases sample allocated capital, appends an `ACTIVE` subscription and an `ALLOCATION` transaction, and returns the subscription with HTTP 201. All changes remain in process memory.
5. **Downstream handling — [VERIFIED IN SOURCE]:** No payment, settlement, durable provisioning, strategy execution, or exchange order call occurs. No database or financial ledger entry is made. The handler uses sequential `len(...)`-based IDs and has no idempotency/deduplication protection.
6. **UI outcome — [VERIFIED IN SOURCE]:** On 201, the page displays “Subscription Provisioned,” “Capital Allocation Committed,” and “Strategy Execution Activated” (`subscribe/page.tsx:78-98`). Those latter operational claims are not performed by this handler. It refreshes accounts only.

### Direct comparison

| Capability | Path A — plural marketplace listing | Path B — strategy review |
|---|---|---|
| Authenticated identity | Client attempts to attach Firebase token; backend handler does not verify/use it. Client sends caller ID in body, not required query. | No token sent; handler establishes no identity. |
| Owner validation | None in plural handler/service. Caller-supplied query `user_id` is trusted. | None; supplied account ID selects global sample account. |
| Strategy/listing validation | If handler runs, checks strategy exists and stage is `stage_4_verified`. Current client contract appears to fail before this check. | No strategy lookup or eligibility validation; trusts strategy ID/name in request. |
| Durable persistence | Attempts insert to `strategy_subscriptions`; actual durability depends on DB configuration. | None; process-global in-memory mutation only. |
| Capital handling | Stores percentage only; no subscriber account/capital movement. | Changes sample available/allocated balances and adds sample transaction. |
| Payment/settlement | None found. | None found. |
| Provisioning/execution | None found. | None found despite success copy. |
| Idempotency | None found. | None found. |
| Audit/ledger | No audit or financial ledger write found. | In-memory `_TRANSACTIONS` append only; no durable ledger/audit. |
| Activation status | Inserted DB status `"active"`; response does not return status. | Returns lifecycle `"ACTIVE"` in sample object. |

**Conclusion — [VERIFIED IN SOURCE]:** The paths are **partially overlapping in intent but materially contradictory in behavior**, not functionally equivalent. Path A is currently contract-incompatible and, if corrected at the request level, creates a database subscription record with percentage semantics. Path B creates a volatile active record and sample capital movement. This report does not select a canonical business flow.

## 5. Financial/trading source-of-truth matrix

| Value or concept | UI display | API/service/source | Classification and freshness |
|---|---|---|---|
| Account equity, available, allocated, reserved capital | Overview, portfolio, capital accounts | `subscriberApi.getAccounts()` → `/v1/subscriber/accounts` → `_ACCOUNTS`; `src/components/subscriber/subscriber-context.tsx:29`; account data in `subscriber_routes.py:9-39`; e.g. `src/app/(terminal)/capital/page.tsx` reads context. | **MOCKED / PLACEHOLDER.** Fixed module data with `lastUpdated` / `freshness` fields; no provider/query feeds them. Path B only mutates available and allocated. |
| Pool units and NAV | Portfolio and `/capital/pools/[id]` | `_ACCOUNTS` contains sample pool values (`subscriber_routes.py:22-39`); pool detail page renders literals (`src/app/(terminal)/capital/pools/[id]/page.tsx`). | **MOCKED / PLACEHOLDER.** No pool table/provider/API found for this subscriber flow. Pool detail page literals have no timestamp/source. |
| Strategy subscription allocation and return | Overview, strategy workspace, capital allocations | Overview/allocations read `MOCK_SUBSCRIPTIONS`; workspace reads `/v1/subscriber/subscriptions/{id}` → `_SUBSCRIPTIONS`. Path A stores only `allocation_percentage` in `strategy_subscriptions`. | **MOCKED / PLACEHOLDER** for subscriber display; Path A’s percentage record is a separate DB operation, not a reconciliation source. Workspace sample includes last-activity field but no live freshness mechanism. |
| Positions, realized/unrealized P&L, protection, fees/funding | Portfolio, position list/detail | List screens use `MOCK_POSITIONS`; detail calls `/v1/subscriber/positions/{id}` → `_POSITIONS` (`subscriber_routes.py:104-143, 352-358`). | **MOCKED / PLACEHOLDER.** The API returns fixed fields; no market/exchange source, database table, valuation timestamp source, or calculation was found. |
| Executions and fills | Overview / executions | Pages map `MOCK_EXECUTIONS`; unused subscriber endpoint returns `_EXECUTIONS` (`subscriber_routes.py:145-178, 372-374`). | **MOCKED / PLACEHOLDER.** No order/fill service or trading provider connected by this route. |
| Fees and funding | Position detail, transactions, performance | Sample position/transaction values in `subscriber_routes.py` and `src/lib/subscriber/mock-data.ts`; performance page uses fixed fee/funding total. | **MOCKED / PLACEHOLDER.** No durable fee/funding ledger source found. |
| Transactions and ledger | `/transactions` | UI reads `MOCK_TRANSACTIONS`; corresponding `/v1/subscriber/transactions` returns `_TRANSACTIONS`. Path B adds to that in-memory list. | **MOCKED / PLACEHOLDER.** UI describes an immutable ledger, but neither visible source is an immutable/durable ledger. No financial transaction table/query is used here. |
| Statements | `/statements` | UI uses fixed statement ID and fixed valuation label; endpoint generates text with hard-coded sample balances and current generation time (`subscriber_routes.py:405-418`). | **MOCKED / PLACEHOLDER.** No stored statement lookup, export job, ledger reconciliation, or provenance. |
| TWR / MWR / XIRR | `/performance` | `src/app/(terminal)/performance/page.tsx:4-23` contains fixed TWR, MWR/XIRR, and fee/funding numbers. | **MOCKED / PLACEHOLDER.** No calculation service, database, external provider, reporting period input, or freshness indicator. |
| Analytics “win rate,” “profit factor,” “drawdown,” “signal accuracy,” equity curve | `/analytics` | `src/app/(terminal)/analytics/page.tsx:41-68` derives “winRateTrend” from endpoint call counts, “profitFactor” from calls/average response time, “drawdown” from API error rate, “signalAccuracy” from error rate, and falls back to a fixed equity value when performance points are absent. | **MOCKED / PLACEHOLDER / OPERATIONAL METRICS RE-LABELED.** These are not subscriber trading-performance calculations. |
| Marketplace strategy/backtest evidence | Marketplace detail/compare surfaces | Marketplace listing uses `/api/strategies/marketplace`; creator service queries `creator_profiles` / strategy-related DB data (`backend/services/creator_marketplace.py:96-120`). The separate `/v1/strategies/compare` endpoint supplies hard-coded sample profiles when request strategies are omitted (`backend/routes/strategy_routes.py:71-...`). | **PARTIALLY IMPLEMENTED / MOCKED.** The listing can query configured database-backed profiles, but the comparison route’s default evidence is sample. No subscriber realized-performance linkage was found. |

**Source-of-truth summary**

- **[NOT PRESENT IN SOURCE]** No new subscriber route reads the SQL `positions`, `executions`, `transactions`, accounts, pools, fees, or statement tables; indeed the subscriber route contains no DB access.
- **[NOT PRESENT IN SOURCE]** No TWR/MWR/XIRR computation or subscriber performance query was identified.
- **[VERIFIED IN SOURCE]** UI files using financial/trading terminology despite sample/operational data include Overview, Portfolio, Capital, Capital Allocations, Pool Details, Positions, Executions, Transactions & Ledger, Statements & Reports, Performance Analytics, Analytics, and the strategy workspace. Sample lists originate at `src/lib/subscriber/mock-data.ts` and `backend/routes/subscriber_routes.py`.
- **[NOT PRESENT IN SOURCE]** Apart from static sample timestamps and the statement’s generation timestamp, no common source/freshness indicator or reconciliation status is produced by these subscriber data sources.

## 6. Role authority and route/API permission matrix

### Authority evidence

- **Frontend role — VERIFIED IN SOURCE:** `src/app/api/auth/session/route.ts:90-104` sets `administrator` for email starting `admin@`, `marketplace_reviewer` for `reviewer@`, `creator` for `creator`, otherwise `subscriber`, then places `{uid, role, exp}` in an HMAC-signed `__session` cookie (`:104-114`). This is email-prefix inference, not a `user_roles` query or Firebase custom claim.
- **Frontend route protection — VERIFIED IN SOURCE:** `src/middleware.ts:49-116` allows public routes, validates the session for other routes, and otherwise redirects to login. It does not inspect the role claim. The middleware bypasses `/api` paths at `:52-59`. The terminal layout’s inspected role handling does not add a server-side role guard.
- **Backend identity — VERIFIED IN SOURCE:** `backend/firebase_config.py:77-104,119-164` verifies Firebase ID tokens and returns UID when a route explicitly depends on it. The subscriber router has no such dependency.
- **Admin authority — VERIFIED IN SOURCE:** `verify_admin_token` checks the verified UID against `ADMIN_UIDS` (`firebase_config.py:168-187`), separate from frontend email-prefix classification.
- **Database roles — VERIFIED IN SOURCE:** `user_roles` and `role_audit_events` are defined in `backend/database/migrations/001_strategies_architecture.sql:3-17`; `reviewer_assignments` is defined in `002_route_hardening_rls.sql:22-27`. **NOT PRESENT IN SOURCE:** no inspected subscriber/strategy route query uses these structures.
- **Reviewer endpoint — VERIFIED IN SOURCE:** `POST /v1/strategies/marketplace/{strategy_id}/verify` requires `verify_firebase_token`, checks only against self-review when strategy data is available, then calls verification service (`backend/routes/strategy_routes.py:329-342`). It does not establish a Marketplace Reviewer role or assignment check.
- **Creator/strategy endpoints — VERIFIED IN SOURCE:** Several `/v1/strategies` operations require a Firebase UID and pass it to strategy-manager ownership logic; this is UID authentication/ownership, not the SQL role system (`strategy_routes.py:218-310`). Role membership is not independently checked there.

### Concise route/API authorization matrix

| Surface | Subscriber | Creator | Marketplace Reviewer | Administrator |
|---|---|---|---|---|
| Terminal pages covered by `src/middleware.ts` | Any valid signed session passes the generic route gate; role not checked. | Same. | Same. | Same. |
| `/v1/subscriber/*` | No API authentication/role check. | Same. | Same. | Same; no special admin handling. |
| Plural `/api/strategies/{id}/subscribe` (Path A) | No backend auth/role/owner check. | Same. | Same. | Same. |
| `/v1/strategies` identity-protected operations | Requires valid Firebase UID; not role-gated. Resource-level owner behavior varies by endpoint/service. | Same token requirement; owner behavior applies. | Same token requirement; no general reviewer role gate. | Same Firebase-token requirement; no `verify_admin_token` on these routes. |
| `/v1/strategies/marketplace/{id}/verify` | Any valid Firebase UID may reach the check unless creator-self-review guard blocks. | Creator self-review blocked when the service returns creator ID equal to caller UID. | No reviewer role/assignment check found. | No admin override dependency found. |
| Backend admin-only routes using `verify_admin_token` | Blocked unless UID is on `ADMIN_UIDS`. | Same. | Same. | Allowed only when verified Firebase UID is in `ADMIN_UIDS`; frontend `admin@` role alone is insufficient. |

**Answers**

1. **Authoritative role source:** **NOT VERIFIED / split authority.** Frontend session role comes from email prefixes; backend admin decisions use Firebase UID allowlist; SQL role schemas exist but are not consumed by inspected routes.
2. **Role derivation:** **VERIFIED IN SOURCE:** email-prefix inference for the frontend session. **NOT PRESENT IN SOURCE:** role lookup in the subscriber API. Admin allowlist is a separate backend authority.
3. **Can frontend and backend role differ?** **VERIFIED IN SOURCE:** yes, they use different sources; the repository does not establish a synchronization invariant.
4. **Server-protected role routes:** **NOT PRESENT IN SOURCE** among inspected frontend route gates. Middleware checks session validity, not role.
5. **Independent API checks:** Admin endpoints check Firebase token + `ADMIN_UIDS`; some strategy APIs check Firebase UID and ownership; subscriber routes do neither. Reviewer verification checks authentication and self-review only.
6. **Creator/Reviewer routes protected from Subscriber?** **NOT VERIFIED as role isolation;** subscriber can satisfy generic session or Firebase-token gates. Reviewer queue page is protected only by generic session middleware; reviewer API role checks are absent in the inspected route.
7. **Administrator source same as frontend?** **NOT PRESENT IN SOURCE.** Frontend `admin@` inference and backend `ADMIN_UIDS` allowlist are separate.

## 7. Deployment and API exposure assumptions

- **Router mount — VERIFIED IN SOURCE:** `app.include_router(subscriber_routes.router)` in `backend/main.py:684`; effective prefix `/v1/subscriber`.
- **Frontend general API base — VERIFIED IN SOURCE:** `src/lib/api.ts:19-31` uses `NEXT_PUBLIC_API_URL` when set, an empty same-origin base in browser otherwise, and a local backend default during server-side rendering. `next.config.ts:13-29` rewrites `/api/:path*` to `BACKEND_INTERNAL_URL` or localhost; it does not define a `/v1/*` rewrite.
- **Subscriber API base — VERIFIED IN SOURCE:** `src/lib/subscriber/api.ts:8` uses `NEXT_PUBLIC_API_URL || 'http://localhost:8000'` and directly calls `/v1/subscriber/*` (`:12-24`). It does not use the `/api` rewrite or add Firebase credentials.
- **CORS — VERIFIED IN SOURCE:** `backend/main.py:588-656` loads `CORS_ALLOW_ORIGINS`; in production an empty list or wildcard causes startup failure, and credentials are allowed only for explicitly enumerated origins. Development permits listed local/LAN origins via regex. CORS is a browser-origin policy, not caller authentication.
- **Ingress configuration — VERIFIED IN SOURCE:** `k8s/base/ingress.yaml:8-40` declares internet-facing ALB configuration and routes all paths on `api.alphaforge.app` to `alphaforge-backend`. `infrastructure/kubernetes/frontend-deployment.yaml:171-205` similarly routes the API host’s `/` path to backend and includes rate-limit/TLS/body-size annotations. No authentication annotation or proxy-auth rule is visible in these excerpts. Backend network policy in `infrastructure/kubernetes/backend-deployment.yaml:279-300` restricts network source namespace but is not user authentication.
- **Actual deployment — CONFIGURATION-DEPENDENT / NOT VERIFIED:** The manifests may be inactive, superseded, or supplemented by external infrastructure. No deployed cluster, proxy, DNS, environment value, or external gateway was inspected. **Do not infer external auth exists or does not exist in production from repository configuration alone.**

## 8. State-transition matrix

| Transition | Starting/action/result | Persistence and authorization | Side effects, failures, and UI communication |
|---|---|---|---|
| Subscription creation (Path B) | No existing-subscription check; POST accepted after sample account and amount checks; creates lifecycle `ACTIVE`, intent `ENABLED`. | `_ACCOUNTS`, `_SUBSCRIPTIONS`, `_TRANSACTIONS`; process memory only. No auth/owner check. | No rollback/idempotency. UI reports provisioning, capital commitment, and execution activation although only sample balances/list are changed (`subscribe/page.tsx:78-98`). |
| Pause/resume | Any found subscription accepts `PAUSED_BY_SUBSCRIBER` or `ENABLED`; intent changes and entry permission is recalculated from restriction. | `_SUBSCRIPTIONS`; process memory. No auth/owner check. | No strategy/execution service call, signal handling, or retry contract. Workspace shows the returned intent/permission (`strategies/[subscriptionId]/page.tsx:40-44`). |
| Termination request | Any found subscription becomes `TERMINATION_REQUESTED`; entries blocked. No lifecycle precondition. | `_SUBSCRIPTIONS`; process memory. No auth/owner check. | No position close, capital release, final closure, or ledger event. UI calls it “Request Termination” and disables repeat only after returned lifecycle (`:46-49, 64-77`). |
| Position close request | Only Model A is accepted; status changes to `CLOSING`. | `_POSITIONS`; process memory. No auth/owner check. | No exchange order, fill, or final `CLOSED` state. UI wording “Request Risk-Reducing Close” and `Closing...` matches a request/pending state, not confirmed closure (`portfolio/positions/[id]/page.tsx:36-40, 42-66`). |
| Exchange revocation | Model A account status changes to `DISCONNECTED`; Model B/unknown IDs return 404. | `_ACCOUNTS`; process memory. No auth/owner check. | No exchange API key revoke/delete action. UI refreshes account list and reflects sample state (`account/exchanges/page.tsx:8-12`). |
| Incident acknowledgement | Found incident status changes to `ACKNOWLEDGED`. | `_INCIDENTS`; process memory. No auth/owner check. | No audit/event notification; no current UI caller found. |
| Profile update | Typed full name/email overwrite shared profile. | `_PROFILE`; process memory. No auth/owner check. | No format/business validation or email-verification flow. UI shows “Profile updated” on successful HTTP response; initial load failure is silently swallowed (`account/profile/page.tsx:10-21`). |
| Preferences update | Required typed fields overwrite shared preferences. | `_PREFERENCES`; process memory. No auth/owner check. | No persistence or further preference application demonstrated. UI shows “Preferences saved” on successful HTTP response; initial load failure is silently swallowed (`account/preferences/page.tsx:12-26`). |

Across these transitions, API-client failures reject as errors (`src/lib/subscriber/api.ts:12-24`), but several mutation pages do not catch/display failures for pause, termination, close, or revoke. No retry, durable audit, idempotency, or operational reconciliation is implemented in this router.

## 9. Test coverage evidence

- **[VERIFIED IN SOURCE]** A targeted source search of `backend/tests` and `tests` found no test mentioning `/v1/subscriber`, `subscriber_routes`, subscriber identity, cross-user isolation, subscriber capital mutation, or these subscriber state transitions.
- **[VERIFIED IN SOURCE]** `backend/tests/test_firebase_authorization.py` and `backend/tests/test_strategy_manager_authorization.py` cover older Firebase/helper or strategy-manager authorization behavior; they do not establish auth/ownership for the new subscriber router.
- **[VERIFIED IN SOURCE]** `backend/tests/test_fullsuite_e2e.py` contains a `strategy_subscriptions`-labelled check, but this is not a test of the new `/v1/subscriber` endpoint or its account/capital mutations.
- **[NOT VERIFIED]** No claim is made about tests outside the inspected repository/worktree or CI jobs not present in the inspected source.
- Tests were inspected/search-only and **not run**, per the read-only request.

## 10. Unresolved technical questions

1. **PROPOSED / RECOMMENDED — Product owner:** Which subscription path and allocation model is intended to be canonical: percentage-based strategy enrollment or account/currency-denominated capital allocation?
2. **PROPOSED / RECOMMENDED — Product owner/engineering:** What is the intended subscription lifecycle, and which actions constitute acceptance, capital reservation, payment/settlement, provisioning, activation, termination, and final closure?
3. **NOT VERIFIED — Deployment owner:** Which ingress manifests are deployed, and is there an external gateway/authentication layer protecting `/v1/subscriber` and `/api/strategies/*`?
4. **PROPOSED / RECOMMENDED — Identity owner:** Which source should be authoritative for roles (Firebase claims, SQL `user_roles`, or another policy), and how should frontend role labels synchronize with backend permissions?
5. **NOT VERIFIED — Database owner:** Which Supabase project/credential mode is active for Path A, and do its row-level policies apply to the server client used by `creator_marketplace`?
6. **PROPOSED / RECOMMENDED — Finance/trading product owner:** What ledger, custody, pool NAV, valuation, fees/funding, and performance calculation systems are authoritative, and what freshness/provenance must be shown?
7. **NOT VERIFIED — Exchange operations:** Does “Revoke Connection” represent only a UI state or should it revoke/delete provider credentials and terminate active trading connectivity?
8. **PROPOSED / RECOMMENDED — Product owner:** What UI should communicate when only a request has been accepted (e.g. termination requested or position closing) versus when an action is confirmed?
9. **NOT VERIFIED — Release owner:** Which exact clean commit/tag should be treated as the baseline for the next design review? The current inspected source cannot be reconstructed from HEAD alone due untracked and modified files.
10. **NOT VERIFIED — AF-001 follow-up:** AF-001 should be read alongside this correction for the plural-versus-singular marketplace subscription endpoint distinction; no change was made to the earlier artifact.

## 11. Exact repository evidence and source locations

Principal evidence locations:

- Subscriber router, sample state, request models, 19 handlers: `backend/routes/subscriber_routes.py:1-440`.
- Router registration and global middleware: `backend/main.py:588-722`; mount at `:684`.
- Path A plural handler: `backend/main.py:4750-4768`.
- Distinct singular authenticated endpoint: `backend/main.py:2560-2583`.
- Path A persisted subscription service: `backend/services/creator_marketplace.py:237-280`.
- Other singular strategy service: `backend/services/strategy_service.py:153-184`.
- New subscriber API client: `src/lib/subscriber/api.ts:8-108`.
- General API token behavior and Path A client: `src/lib/api.ts:19-31, 75-92, 227-232`.
- Marketplace callers: `src/app/(terminal)/marketplace/page.tsx:90-97`; `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:11-98`.
- Frontend session role inference: `src/app/api/auth/session/route.ts:90-114`.
- Frontend generic session gate: `src/middleware.ts:49-116`.
- Firebase token, admin UID allowlist, and ownership helper: `backend/firebase_config.py:77-104, 109-116, 119-218`.
- User role and reviewer assignment schemas: `backend/database/migrations/001_strategies_architecture.sql:3-17`; `backend/database/migrations/002_route_hardening_rls.sql:22-27`.
- Strategy route auth/reviewer verification: `backend/routes/strategy_routes.py:218-342`.
- Direct API base and rewrite: `src/lib/subscriber/api.ts:8-24`; `src/lib/api.ts:19-31`; `next.config.ts:13-29`.
- CORS and ingress evidence: `backend/main.py:588-656`; `k8s/base/ingress.yaml:8-40`; `infrastructure/kubernetes/frontend-deployment.yaml:171-205`.
- Financial sample sources: `src/lib/subscriber/mock-data.ts:10-...`; `src/app/(terminal)/analytics/page.tsx:41-68`; `src/app/(terminal)/performance/page.tsx:4-23`; `backend/routes/subscriber_routes.py:9-230, 405-418`.
- Test searches: `backend/tests/test_firebase_authorization.py`, `backend/tests/test_strategy_manager_authorization.py`, `backend/tests/test_fullsuite_e2e.py`.

## 12. Explicit limitations of the investigation

- This was source/configuration inspection only. No cross-account requests, live endpoint probing, tests, builds, database queries, deployment inspection, or external network access occurred.
- Lack of an auth check in repository source does not establish whether an external gateway, WAF, service mesh, or other operational boundary is active.
- Path A’s apparent 422 is derived from the FastAPI signature and current request shape; it was not confirmed by executing a request.
- Path A’s persistence depends on actual database configuration and policy; credentials/configuration values were not inspected.
- The report describes the current worktree, not only the recorded Git commit. Relevant sources are modified/untracked, and the repository is not clean. Findings should be revalidated against a designated clean revision before implementation or product decisions.
- Fixed values and example identifiers in source were not reproduced in this report where unnecessary; no secrets or subscriber records were disclosed.
- No remediation or UX redesign is proposed as an approved action. Items marked **PROPOSED / RECOMMENDED** are open decisions only.
