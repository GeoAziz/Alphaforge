# AF-SUBSCRIBER-UX-001 — Subscriber Experience Discovery Report

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Review mode:** Read-only repository discovery  
**Source snapshot:** `50ca7561281430ac4df9ed58e509d80a2c244998` (`feature/af-ai-initiative`)  
**Snapshot condition:** Worktree was substantially dirty. Relevant route/layout/API files include both modified and untracked worktree content; this report describes the inspected worktree, not a clean commit.  
**Date:** 2026-11-27  
**Scope:** Subscriber-facing routes, workflows, UI architecture, backend capabilities and authorization boundaries.  
**Execution:** Source inspection only. No application, test suite, deployment, external endpoint, database, or browser session was run or changed. No browser page was shared for visual capture.

## Status vocabulary

- **VERIFIED EXISTING** — route or behavior is present in the inspected source. This does not imply production verification.
- **PARTIALLY IMPLEMENTED** — a screen or API path exists, but the end-to-end behavior, persistence, error handling, or ownership controls are incomplete.
- **MOCKED / PLACEHOLDER** — hard-coded data, local-only state, or an inert control is presented.
- **NOT IMPLEMENTED** — no corresponding route or behavior was found in the inspected source.
- **PROPOSED / RECOMMENDED** — discovery observation only; no redesign or implementation is included.

## 1. Executive summary

The repository contains a substantial Subscriber-labelled terminal and many of the requested routes. The experience is not yet a coherent production subscriber product: the routes are a mixture of older authenticated terminal screens and a newer Model A / Model B subscriber prototype.

The newer prototype describes useful concepts—custody models, lifecycle, intent, entry permission, protection state, freshness, executions, and ledger activity—but most dashboard and financial screens render local sample data. Some detail pages and profile/account controls call a new FastAPI `/v1/subscriber` router. That router is backed by module-level in-memory lists and dictionaries, has no Firebase dependency, user identity, owner check, database access, or role check. Its sample state is shared by the process rather than scoped to a subscriber. These routes therefore do not establish private per-subscriber financial or trading records.

There are two distinct subscription paths:

1. `/marketplace` uses the older `api.strategies.subscribe(...)` operation, which attaches a Firebase token through the shared API client.
2. `/marketplace/[id]/subscribe` uses `subscriberApi.createSubscription(...)`, which calls the unauthenticated in-memory subscriber router, deducts sample available capital, creates an `ACTIVE` subscription, and adds a sample allocation transaction immediately.

The second flow does not integrate a payment provider, durable financial ledger, settlement/confirmation stage, idempotency key, or persistent activation workflow. Its success panel claims capital commitment and execution activation, while the implementation only mutates process-local sample data.

Authentication is generally a signed-session gate for terminal pages, not Subscriber role authorization. The terminal layout and middleware do not constrain routes by role. Role is inferred from email prefixes when establishing the session; creator/reviewer pages are also reachable by a signed-in Subscriber. The UI and APIs do not consistently use the same auth path.

**Important source-level safety limitation:** The Subscriber API exposes ID-addressed financial/trading operations without binding the ID to an authenticated owner. Static code establishes the missing source-level boundary. The deployed backend origin, network exposure, reverse-proxy controls and runtime behavior were not inspected, so deployment-level reachability is **NOT VERIFIED**. The report does not claim that the sample data represents real subscriber records.

## 2. Complete subscriber route inventory

### 2.1 Access rule applying to routes

`src/middleware.ts` treats `/login`, `/register`, `/forgot-password`, and selected marketing routes as public, bypasses `/api` routes, and otherwise only requires a valid signed `__session` cookie. It does not check the session role. `src/app/(terminal)/layout.tsx` wraps terminal content in a provider and shared shell but performs no role check. Several pages add a client-side `useUser()` presence check; this is not a backend authorization boundary.

Consequently, a valid session for any of the four roles can navigate directly to any protected terminal route in the inspected frontend, including creator and reviewer pages. Public marketing routes remain accessible without a Subscriber session. Exact server-side page reachability in deployment is not independently verified.

### 2.2 Requested routes

The source files below exist in the inspected worktree. “Terminal shell” means the desktop sidebar/topbar and mobile bottom navigation from `src/components/layout/layout-shell.tsx`; `/onboarding` is explicitly rendered without that shell. Each file path is repository-relative.

| Route | File / existence | Subscriber access and UI | Dependencies / state / status |
|---|---|---|---|
| `/onboarding` | `src/app/(auth)/onboarding/page.tsx` — exists | Public route-group screen; seven-step account, exchange, risk, notification, walkthrough, paper gate, and regulatory sequence. Continue/back; final initialize action. | `api.user.register`; attempts `acceptAllDisclaimers` only for authenticated Firebase users. Profile-load is hard-coded off; risk/notification choices are local state; disclaimer persistence errors only log. **PARTIALLY IMPLEMENTED**. |
| `/participation/setup` | `src/app/(auth)/participation/setup/page.tsx` — exists | No terminal shell. Select Model A or B, acknowledge custody disclosure, continue to exchange screen or fixed pool ID. No explicit user/role check within page. | Local state/navigation only; no setup persistence or API call. **MOCKED / PLACEHOLDER**. |
| `/overview` | `src/app/(terminal)/overview/page.tsx` — exists | Subscriber control-centre design, account context selector, incident banner, account metrics, strategy/position cards and execution table. | Account provider calls `/v1/subscriber/accounts`, but subscription/position/incident/execution content is imported from `MOCK_*`. No visible loading/error state for those values. **MOCKED / PLACEHOLDER**. |
| `/marketplace` | `src/app/(terminal)/marketplace/page.tsx` — exists | Signed-in client check; provider cards, text search, risk/pricing filters, strategy grid, subscribe disclaimer dialog/sheet. Retry and dismiss errors. | `GET /api/frontend/strategies/marketplace`, then old `POST /api/strategies/{id}/subscribe` via shared API client. Loading, error/retry and subscribe-error states exist. Provider ranking/sample values are hard-coded; no navigation to the new detail/review path is evident from this page. **PARTIALLY IMPLEMENTED**. |
| `/marketplace/[id]` | `src/app/(terminal)/marketplace/[id]/page.tsx` — exists | Terminal shell; dynamic ID displayed, but strategy name, metrics, providers, status, custody support and risk disclosure are fixed. Add to Compare / Subscribe links. | No data/API call; no loading, missing-ID or error state. **MOCKED / PLACEHOLDER**. |
| `/marketplace/compare` | `src/app/(terminal)/marketplace/compare/page.tsx` — exists | Fixed two-strategy comparison table; back link. | No query/selection state or API; hard-coded metrics. No empty/error/loading states. **MOCKED / PLACEHOLDER**. |
| `/marketplace/[id]/subscribe` | `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx` — exists | Allocation input, active account/context, risk checkbox, confirm; success view links to strategy workspace. | `POST /v1/subscriber/subscriptions`, then account refresh. Error state; submitting and created states. Client does not validate amount beyond number conversion; backend validates positive and against sample availability. Backend immediately returns `ACTIVE`; no payment or explicit settlement stage. **PARTIALLY IMPLEMENTED**. |
| `/strategies` | `src/app/(terminal)/strategies/page.tsx` — exists | Client-auth gate, strategy grid, selectable detail panel, retry. | `GET /api/frontend/strategies/user/{uid}` (shared API client with Firebase token). Detail panel’s `onSubscribe` callback only dismisses the selection. **PARTIALLY IMPLEMENTED**. |
| `/strategies/[subscriptionId]` | `src/app/(terminal)/strategies/[subscriptionId]/page.tsx` — exists | Subscriber subscription workspace: status/lifecycle, intent, entry permission, restriction/protection badges, subscriber/reference return and allocation. Pause/resume; request termination. | `GET/PATCH/POST /v1/subscriber/subscriptions/{id}`. Loading and generic not-found state; mutations have no visible pending/error/confirmation state. Route ID is not owner-scoped in backend. **PARTIALLY IMPLEMENTED**. |
| `/portfolio` | `src/app/(terminal)/portfolio/page.tsx` — exists | Account context selector, equity/allocated/available cards, Model A position links or Model B units/NAV. | Account context may load from `/v1/subscriber/accounts`; positions are `MOCK_POSITIONS`. No explicit loading/error/empty message for Model A positions. **PARTIALLY IMPLEMENTED**. |
| `/portfolio/positions` | `src/app/(terminal)/portfolio/positions/page.tsx` — exists | Position table: instrument, strategy, side, quantity, entry/mark, P&L, protection, status; position links. | `MOCK_POSITIONS`; no filter/account scoping, loading, error or empty state. **MOCKED / PLACEHOLDER**. |
| `/portfolio/positions/[id]` | `src/app/(terminal)/portfolio/positions/[id]/page.tsx` — exists | Position detail with quantities, prices, P&L, stop/take profit; Model A close request. | `GET/POST /v1/subscriber/positions/{id}`. Loading and not-found states; close operation has no visible error/pending feedback beyond status. Model B close hidden; backend checks Model A only. **PARTIALLY IMPLEMENTED**. |
| `/signals` | `src/app/(terminal)/signals/page.tsx` — exists | Command Center, Discovery, Supervision, History, Journal tabs; audience selector; search, direction/decision filters, sortable columns, resync/retry, inspection drawer. | `useSignalsStream` loads REST via `api.signals.getLiveSignals(uid)` and `/ws/signals`; telemetry fetches `/api/frontend/signals/telemetry`. Loading skeleton, transport/freshness, stale banner, error/retry and empty/reset states. Auth page gate is only in production client rendering. **PARTIALLY IMPLEMENTED**. |
| `/signals/evaluate` | `src/app/(terminal)/signals/evaluate/page.tsx` — exists | Manual instrument/price/RSI/MACD/funding/headline input; evaluate; displays direction, rationale, sentiment, latency, entry/stop/target and risk budget. | `POST /api/signals/evaluate`; errors and no-result state. Page labels output “RESEARCH ONLY · $0.00 LIVE CAPITAL”; not a subscriber execution or subscription action. **PARTIALLY IMPLEMENTED**. |
| `/external-signals` | `src/app/(terminal)/external-signals/page.tsx` — exists | Provider registry, governance/quarantine and shadow scorecards, TradingView setup, ingestion rules, feed/history tabs; simulate test webhook. | `api.external` user-scoped frontend APIs when signed in; local `mockExternalSignals` fallback on missing user or API failure. Simulation appends browser-local sample events, including source-IP-shaped sample telemetry. Error/retry and loading available. **PARTIALLY IMPLEMENTED / MOCKED fallback**. |
| `/executions` | `src/app/(terminal)/executions/page.tsx` — exists | Correlation/signal/strategy/order/fill/fee/status history table. | `MOCK_EXECUTIONS`; no filtering, loading, error, empty or API request. **MOCKED / PLACEHOLDER**. |
| `/capital` | `src/app/(terminal)/capital/page.tsx` — exists | Model A/B capital-account cards with equity/entitlement, availability, allocation/reserve; links to allocations and pool. | `useSubscriberContext` account API with mock initial state/fallback. No deposit/withdraw/transfer action. No explicit loading/error/empty UI. **PARTIALLY IMPLEMENTED**. |
| `/capital/allocations` | `src/app/(terminal)/capital/allocations/page.tsx` — exists | Strategy, custody, allocation, subscriber P&L and lifecycle table. | `MOCK_SUBSCRIPTIONS`; no actions, query, filters, loading/error/empty state. **MOCKED / PLACEHOLDER**. |
| `/capital/pools/[id]` | `src/app/(terminal)/capital/pools/[id]/page.tsx` — exists | Fixed pool title, supplied ID, fixed owned units/NAV/entitlement; back link. | No backend read, account ownership check, or pool-specific loading/error state. **MOCKED / PLACEHOLDER**. |
| `/performance` | `src/app/(terminal)/performance/page.tsx` — exists | Fixed TWR, MWR/XIRR and fees/funding metrics; no chart or period controls. | No data/API dependency; no loading/error/empty state. **MOCKED / PLACEHOLDER**. |
| `/analytics` | `src/app/(terminal)/analytics/page.tsx` — exists | Client-auth gate; timeframe selector, monitoring metric cards, equity curve and performance charts. | Monitoring stats, model performance and user portfolio points fetched via `api.system`/`api.portfolio`. Chart series are derived from endpoint-call/error/latency statistics and relabelled as win-rate/profit-factor/accuracy; empty equity data falls back to fixed 100,000. Loading/error/retry and ErrorBoundary exist. This is system analytics, not clearly subscriber-only performance. **PARTIALLY IMPLEMENTED**. |
| `/transactions` | `src/app/(terminal)/transactions/page.tsx` — exists | Fixed ledger table with reference, time, type, custody, entity, amount and status. | `MOCK_TRANSACTIONS`; no API, filters, loading/error/empty state or transaction detail. **MOCKED / PLACEHOLDER**. |
| `/statements` | `src/app/(terminal)/statements/page.tsx` — exists | One fixed monthly statement card with download link. | Link calls `/v1/subscriber/statements/{id}/download`; endpoint returns generated plain text from fixed account totals. No statement list, report options, generation/error state or ownership binding. **PARTIALLY IMPLEMENTED / sample output**. |
| `/incidents` | `src/app/(terminal)/incidents/page.tsx` — exists | Incidents/notifications tabs; incident severity/status/recommendation and fixed notification. | `MOCK_INCIDENTS`; no acknowledgement action despite API helper; no loading/error/empty state. **MOCKED / PLACEHOLDER**. |
| `/account/exchanges` | `src/app/(terminal)/account/exchanges/page.tsx` — exists | Model A account list with masked key/status and revoke button. | Context accounts plus `POST /v1/subscriber/exchanges/{accountId}/revoke`; refreshes account data. No connect flow, error/pending feedback, or ownership binding. **PARTIALLY IMPLEMENTED**. |
| `/account/profile` | `src/app/(terminal)/account/profile/page.tsx` — exists | Name/email form; Save Profile. | `GET/PUT /v1/subscriber/profile`; errors on initial read are silently discarded; save has no catch/error state; success message. No loading state or validation beyond browser defaults. Backend returns singleton sample profile. **PARTIALLY IMPLEMENTED**. |
| `/account/security` | `src/app/(terminal)/account/security/page.tsx` — exists | Static MFA/session/secrets statement. | No API or actions for MFA, password, sessions, API rotation or access history. **MOCKED / PLACEHOLDER**. |
| `/account/preferences` | `src/app/(terminal)/account/preferences/page.tsx` — exists | Currency, timezone state (no visible timezone control), reduced-motion and email alerts; Save. | `GET/PUT /v1/subscriber/preferences`; initial errors are silently swallowed; save has no catch/error state. `timezone` is state but no UI selector is rendered. Backend is singleton sample state. **PARTIALLY IMPLEMENTED**. |
| `/settings` | `src/app/(terminal)/settings/page.tsx` — exists | Client-auth gate; tabbed Exchanges, Risk, Alerts, Security, Audit, Privacy, Compliance. | Multiple child panels. Several use local sample state; risk/exchange calls use old shared API. Some success buttons are local-only. **PARTIALLY IMPLEMENTED / substantial placeholders**. |
| `/settings/verification` | `src/app/(terminal)/settings/verification/page.tsx` — exists | KYC status/documents/rejection actions and creator verification pipeline. Subscriber is not separated from creator content. | `api.user.getKYC(uid)` and `api.creator.getVerificationPipeline(uid)`. Buttons for resubmit, appeal, apply, details have no attached action here; no catch in Promise flow or error state; no file upload control. **PARTIALLY IMPLEMENTED / creator UI mixed in**. |

### 2.3 Additional routes a Subscriber session can reach

These are not all part of the Subscriber product brief, but the current no-role route gate makes them reachable by any valid session unless a page’s client-side UI happens to hide content. Page existence is based on the `src/app` route scan.

| Route(s) | File(s) | Subscriber relevance / status |
|---|---|---|
| `/dashboard` | `src/app/(terminal)/dashboard/page.tsx` | Older terminal dashboard; loads a user portfolio summary and market/signal widgets. No role-specific path guard. **PARTIALLY IMPLEMENTED**. |
| `/market-intelligence` | `src/app/(terminal)/market-intelligence/page.tsx` | Large research/market dashboard outside the Subscriber route brief; terminal auth-only. **VERIFIED EXISTING**, detailed feature inventory out of scope. |
| `/backtesting` | `src/app/(terminal)/backtesting/page.tsx` | Client-auth gate; submit backtest, view metrics/equity curve; warns if synthetic demo data. Subscriber is not role-restricted. **PARTIALLY IMPLEMENTED**. |
| `/community`, `/academy`, `/tournaments` | `src/app/(terminal)/community/page.tsx`, `academy/page.tsx`, `tournaments/page.tsx` | Authenticated community, learning and competition surfaces; not Subscriber financial workflows. **VERIFIED EXISTING**, not fully inspected. |
| `/creator/verification` | `src/app/(terminal)/creator/verification/page.tsx` | Creator dashboard/pipeline; page only tests whether a Firebase user exists, not role. Several controls are inert. **PARTIALLY IMPLEMENTED; role boundary absent in frontend route**. |
| `/reviewer/queue` | `src/app/(terminal)/reviewer/queue/page.tsx` | Static empty reviewer queue; no role check or API call on page. **MOCKED / PLACEHOLDER; role boundary absent in frontend route**. |
| Public routes `/`, `/proofs`, `/proofs/[id]`, `/chart`, `/screener`, `/heatmap`, `/heatmap/stock`, `/heatmap/crypto`, `/heatmap/etf`, `/portfolios`, `/calendar`, `/economic-calendar`, `/earnings-calendar`, `/dividend-calendar`, `/ipo-calendar` | Files under `src/app/(marketing)/`, `src/app/`, `src/app/heatmap/`, and the corresponding public route directories | Public marketing, proof and market-data pages; no Subscriber account ownership or billing semantics implied. **VERIFIED EXISTING** as routes. |
| `/forgot-password` | No `page.tsx` found; referenced by login and treated as public by middleware | **NOT IMPLEMENTED** in the inspected route tree; login’s Forgot link points here. |

API route handlers are not page routes. The scanned handlers include auth session, signal evaluation, external-signal/user routes, screener and TradingView webhook endpoints under `src/app/api/`.

## 3. Route-by-route UI and interaction breakdown

The matrix in §2 is the route-level inventory. The following cross-cutting details clarify actual actions and states:

- **Account context:** `AccountContextSelector` switches account IDs and stores the selection in browser local storage. It is not a backend ownership control. The selected ID filters some hard-coded overview/portfolio data, but many screens display all mock rows regardless of context.
- **Subscription workflow divergence:** Marketplace listing has a legacy disclaimer dialog/sheet and an old API subscription call. The dynamic review route has its own capital amount and acknowledgment form, and uses the newer sample-state API. The detail page links to the latter but uses a hard-coded product record.
- **State vocabulary:** `src/lib/subscriber/types.ts` contains lifecycle values `PENDING`, `PROVISIONING`, `ACTIVE`, `TERMINATION_REQUESTED`, `CLOSED`, `FAILED`; participation intent `ENABLED`/`PAUSED_BY_SUBSCRIBER`; platform restrictions; entry permission; protection states; freshness; and detailed order states. Source pages do not implement user-facing handling for every defined state. In-memory seeded subscriptions are active; no representative pending/failed/provisioning lifecycle is exposed.
- **UI interaction patterns:** Marketplace subscription disclaimer uses Radix-based `Dialog` on desktop and `Sheet` on mobile. Main tabbed content uses Radix Tabs; topbar and mobile overflow use dropdown menus. Position/strategy close, pause and terminate are immediate one-click actions with no confirmation modal in the inspected pages.
- **Toast/alert pattern:** Sonner/Radix toaster is mounted at the root, but newer subscriber pages generally render inline text instead of toast feedback. Several forms silently swallow load errors.

## 4. Existing navigation and layout architecture

### Root and route groups

- `src/app/layout.tsx` establishes dark HTML, global CSS, Inter and JetBrains Mono web fonts, Firebase client provider, PostHog, Sentry and the toaster. The imported layout components are not applied here.
- `src/app/(auth)/layout.tsx` is a minimal full-screen auth wrapper.
- `src/app/(terminal)/layout.tsx` wraps terminal pages in `SubscriberProvider` and `LayoutShell`; it does not check user role.
- `LayoutShell` renders a plain onboarding canvas for `/onboarding`; all other terminal routes get Sidebar, Topbar, mobile navigation, command palette, chat panel, and scroll progress.

### Sidebar and account menu

- `src/components/layout/sidebar.tsx` has links for Overview, Marketplace, My Strategies, Portfolio, Positions, Signals, Executions, Capital, Allocations, one fixed “Pool Details” link, Performance, Transactions, Statements, Incidents, Exchanges, Profile, Security, Preferences, and Settings.
- “Proof Center” and “Creator Portal” appear in a secondary “Verification Node” group, without role-conditioned rendering.
- It does not include some existing routes such as Analytics, Evaluations, Incidents subviews, or `/settings/verification`. Active-state matching for the main links is exact path matching, so nested route highlighting can be absent.
- Sidebar is hidden below `lg`; at widths 1024–1279 it is programmatically collapsed. At >=1280 it opens.
- `src/components/layout/topbar.tsx` provides generated page title, a “Traverse Nodes” command-key trigger, fixed sample notifications, and a Firebase account dropdown. “Profile Settings” and “API Management” menu items have no navigation action. Logout signs out Firebase, attempts to delete the session cookie, logs failures, and redirects to login.
- The signed-in identity is labelled “Verified Node” in the UI without reading actual verification status.

### Mobile navigation

`src/components/layout/mobile-nav.tsx` is fixed at the bottom below `lg`, with Home (`/`), Alpha (`/signals`), Intel (`/market-intelligence`), Assets (`/portfolio`) plus a More menu exposing Analytics and Strategies. It does not expose Marketplace, capital, account, executions or statements directly. Active matching is exact path, so nested pages do not necessarily highlight. Safe-area padding and 44px touch-target utility are present.

### Reusable visuals and design system

- Tailwind CSS, Radix UI/shadcn-style primitives, `lucide-react`, Framer Motion, Recharts and Lightweight Charts are dependencies/patterns in use.
- Global tokens in `src/app/globals.css`: near-black/navy background and surfaces; cyan/blue primary; purple accent; muted slate text; semantic green/red/amber. It includes a three-level text system, fluid type clamps, tabular numeric utility, glass treatment, noise overlay, skeleton and page animations, safe-area helpers, and a `prefers-reduced-motion` override.
- Subscriber-focused reusable components include `AccountContextSelector`, participation/protection/restriction/freshness badges, subscriber types and sample data. Older terminal features use `SpotlightCard`, marketplace/strategy grids, analytics charts, form panels and shared shadcn primitives.
- Data tables generally use horizontal overflow wrappers, but not every narrow-table route has a tailored compact/card presentation.
- No captured screenshots or live visual verification are included; no browser page was shared and target execution was intentionally not performed.

## 5. Subscriber end-to-end journeys

### A. Account lifecycle

1. **Register:** `/register` creates a Firebase email/password account, updates Firebase display name, registers a backend user through `api.user.register`, obtains an ID token, and creates the signed `__session` cookie through `/api/auth/session`. The default redirect is `/onboarding`; redirects are constrained to internal paths.
2. **Login:** `/login` signs in with Firebase, creates the same session cookie and uses the supplied safe redirect or role-derived default. There is a Forgot link but no matching route page.
3. **Role assignment:** `src/app/api/auth/session/route.ts` assigns role based on email prefix (`admin@`, `reviewer@`, `creator...`), otherwise Subscriber. It does not read the `user_roles` table. This is separate from backend Firebase token auth and any database role data.
4. **Onboarding:** seven local-state steps; final action calls user registration again and asks the backend to accept all disclaimers. The selected risk and notification values are not visibly persisted. GDPR/CCPA/disclaimer booleans only gate the button; `acceptAllDisclaimers` is called as a bulk action rather than passing the checked values. Success navigates to `/`, which is public, not `/overview`.
5. **Participation:** `/participation/setup` is a separate, local-only choice between exchange-owned Model A and managed-pool Model B. It is not linked into the onboarding completion state.
6. **Profile and verification:** profile/preferences use the unauthenticated singleton subscriber API. KYC page uses older authenticated APIs but combines subscriber KYC and creator-audit content. Pending/suspended/disabled/active account lifecycle is not consistently surfaced. The new API has no account status.

**Account state coverage:** subscription types describe pending/provisioning/failed and platform restriction states, but user lifecycle states (incomplete/pending/suspended/active) do not have a unified route-level state machine. Several screens label demo content as active/verified.

### B. Marketplace

1. Marketplace route loads a strategy catalog from the older frontend API and filters by name/creator, risk and pricing.
2. Detail route does not use the requested strategy’s data; it renders a fixed strategy and evidence figures.
3. Compare route renders two fixed strategies and metrics; no UI selects or removes strategies.
4. Subscription from the listing opens a risk/pricing disclosure with five required checks and calls the legacy subscription endpoint. No payment UI is present.
5. Detail route’s Subscribe button opens the separate review route. That screen accepts a fixed strategy name, account and numeric allocation, then creates a subscriber subscription using the sample API.
6. The new API immediately marks it active and records an in-memory allocation transaction. The confirmation labels “Capital Allocation Committed” and “Strategy Execution Activated,” but there is no payment processor, durable ledger, execution dispatch or activation transaction in this route.
7. No subscriber-facing cancellation settlement, fee/payment history, refund, chargeback, capital release or subscription close workflow is implemented. Termination only sets `TERMINATION_REQUESTED` in sample state.

### C. Strategy management

- `/strategies` lists the older user strategy endpoint, rather than `subscriberApi.getSubscriptions`; the subscriber API does define a subscription-list call, but this page does not use it.
- Detail workspace supports pause/resume intent and termination request through the subscriber API. No confirmation for termination, mutation error handling, audit message, pending-state feedback, or capital-release semantics are visible.
- The model includes restrictions, entry permissions and protection states, but the workspace does not explain the reason/time/authority behind a restriction.
- Associated signals are not connected from the subscription detail page. `/signals` shows a general signal stream.
- Provider versus subscriber performance figures are fixed/seeded in sample subscriptions; subscriber-level historical charting is absent.

### D. Portfolio and execution

- Portfolio overview switches Model A account equity versus Model B pool unit/NAV wording, but its positions are hard-coded. Positions table uses the complete mock array and does not filter to the selected account.
- Position detail loads a record by ID and offers a Model A “Request Risk-Reducing Close” action; backend only changes sample status to `CLOSING`. No order confirmation, reconciliation, fill, cancellation, or error state is shown.
- Executions route and overview execution table use `MOCK_EXECUTIONS`, not the defined `getExecutions()` API.
- Position risk/exposure values are limited to quantity/prices/P&L/stop/take profit. There is no portfolio-level exposure aggregation, margin/risk limit drilldown, reconciliation history, or freshness warning on position and execution pages.

### E. Capital management

- Capital accounts show per-context equity, available, allocated and reserved amounts. Pool details are fixed, not loaded by pool ID.
- Allocations are fixed subscriptions with no reallocation, deallocation, deposit, withdrawal, transfer, redemption or pool subscription control.
- The `/v1/subscriber` `CreateSubscriptionRequest` performs a process-local available-to-allocated arithmetic update and creates a sample transaction, but there is no durable ledger, transaction isolation, idempotency, settlement, currency/risk check, or audit trail.
- `LedgerTransaction` type lists deposit, withdrawal, allocation/deallocation, fees/funding, pool contribution/redemption and adjustment; only a couple sample records are rendered. No matching operational endpoints for deposits, withdrawals, transfers, or redemption were found in this router.

### F. Performance and reporting

- `/performance` displays fixed TWR/MWR/fee numbers, with no dates, filters, strategy-versus-portfolio selector or chart.
- `/analytics` fetches system monitoring, model performance and portfolio points, but combines system endpoint telemetry into financial-looking visual series. It is not a validated subscriber performance report.
- Statements has one fixed statement card and a download link to a dynamic response made from fixed totals. No statement archive, export format choices, reconciliation status or account-specific data query.
- No verified path from financial ledger records to performance metrics or statements was found.

### G. Account and security

- New `/account/exchanges` shows sample Model A connections and permits revoke via the sample backend. It does not connect an exchange or show credential entry.
- Older Settings → Exchanges supports add/disconnect UI and sends API key/secret to the old API, but the displayed existing connections are local sample values. Backend integration and credential storage were not traced end-to-end for this feature.
- `/account/security` is static. Settings → Security has local 2FA toggles, fake sessions/IP addresses, and password form controls that do not submit. No actual password change, MFA enrollment/removal or session termination request is connected there.
- Preferences can call the subscriber API for currency/timezone/reduced motion/email alerts, but initial API failures disappear and the timezone state has no visible input.
- Notifications in Topbar and Settings are hard-coded/local. Save controls do not persist routing channels or categories.
- Audit/permission history panel is fixed sample activity, not the backend audit endpoint.

## 6. Button and interaction inventory

| Surface | User-visible interactions | Actual effect in source |
|---|---|---|
| Login/register | Sign in, register, Forgot, switch auth page | Firebase auth; session POST; registration API. Forgot route missing. |
| Onboarding | Continue, back, select/update fields, accept legal checks, initialize | Local state; user register; bulk disclaimer API; no saved risk or notification preferences. |
| Participation setup | Select Model A/B, acknowledge, Continue | Local state and navigation only. |
| Marketplace | Search, risk/pricing filter, subscribe, toggle disclosure checks, finalize, abort, retry/dismiss | Catalog API; legacy subscription endpoint; static provider summaries; no payment. |
| Strategy detail/compare | Back, Add to Compare, Subscribe | Static compare/detail pages; compare adds no strategy state. |
| Subscription review | Allocation input, acknowledge, confirm, open workspace | Creates immediate active subscription in process-local backend state. |
| Strategy workspace | Pause/resume, Request Termination | Subscriber API mutations; no confirmation, visible mutation error or capital-release process. |
| Portfolio/positions | Account context select, open position, close request | Local-storage context; detail API; process-local close-state update for Model A. |
| Signals | Tabs, audience mode, search, filters, sort, inspect row/drawer, resync/retry/reset filters, evaluate link | Signal REST/WebSocket stream; client-side filtering; no trade action on main page. |
| Signal evaluator | Edit market/narrative inputs; Evaluate Signal | POST evaluation endpoint; research-only result. |
| External signals | Simulate webhook, edit rules/provider controls in child panels, switch feed/history | Simulation is local state; other panels combine existing API calls and local fallback. |
| Accounts/capital | Open allocations/pool, revoke exchange | Account GET/revoke APIs for sample singleton state. |
| Profile/preferences | Edit/save | PUT profile/preferences; errors are not surfaced robustly. |
| Security/settings | Switch tabs, connect/disconnect exchange, adjust risk, save, toggle channels/MFA, show password form, audit/export/delete controls | Mix of old API calls and local component state; many actions are inert/placeholders. |
| Incidents/statements/transactions/performance | Switch incident/notification tab; download statement; table display | Tab is local; statement download endpoint returns sample text; other figures are static. |
| Reviewer/creator pages | Empty queue, expand pipeline, apply/submit/appeal/export buttons | Mostly static or inert; no role gate in page source. |

## 7. Data/backend capability matrix

| Feature | Frontend dependency | Backend/storage evidence | Operation and maturity |
|---|---|---|---|
| Authentication | Firebase JS SDK; `/api/auth/session` | HMAC-signed cookie; Firebase account lookup; role inferred from email prefix | Auth is partially implemented; page-level authorization is role-agnostic. |
| Onboarding/profile | Old `api.user.register`, `api.compliance.acceptAllDisclaimers` | Existing user/KYC/compliance routes and relational schema | Registration uses Firebase bearer token; subscriber onboarding preference fields are not saved here. |
| Marketplace catalog | `/api/frontend/strategies/marketplace` | Existing strategy/marketplace backend and schema; separate older authenticated APIs | Catalog path exists; requested detail/compare are hard-coded. |
| Legacy subscription | `/api/strategies/{id}/subscribe` via `src/lib/api.ts` | Older FastAPI route uses Firebase auth and ownership helper patterns | Different from new subscriber review flow; no single canonical activation path established in source. |
| Subscriber accounts/subscriptions/positions/executions/incidents/transactions | `src/lib/subscriber/api.ts` → `/v1/subscriber/...` | `backend/routes/subscriber_routes.py`, registered in `backend/main.py`; module-level `_ACCOUNTS`, `_SUBSCRIPTIONS`, `_POSITIONS`, `_EXECUTIONS`, `_INCIDENTS`, `_TRANSACTIONS` | Unauthenticated, process-local mutable sample data. GET/mutations are not per-user. Not durable or production financial records. |
| Subscriber subscription creation | POST subscriber API; client supplies strategy/name/account/allocated capital | Checks account ID, positive amount, and available balance; mutates in-memory balances; inserts active subscription and transaction | State-changing, no owner, payment, concurrency-safe ledger, idempotency, strategy verification validation, or persistent store. |
| Position close / exchange revoke / incident ack | Subscriber POST/PATCH APIs | ID search in in-memory arrays; close checks only Model A; revoke checks Model A; acknowledge changes status | State-changing but not user-scoped, durable, or auditable. |
| Profile/preferences | GET/PUT subscriber endpoints | Singleton module dictionaries | State-changing, shared singleton, no caller identity or validation beyond Pydantic field types. |
| Statements | Direct subscriber download URL | Returns generated `text/plain` with fixed sample Model A and Model B values; any statement ID is interpolated in name/content | Read-only response, no statement storage, account ownership, authorization or reconciliation. |
| Signals | Old shared API with Firebase token, WebSocket; evaluator Next route | Existing signal API and WebSocket services; evaluation route is separate from subscriber API | Live/partial signals feature. User scope depends on old backend checks; no Subscriber-specific association is wired in these pages. |
| External signals | Old shared `api.external` routes with Firebase bearer | Frontend API handlers/backend paths exist; user ownership helpers appear in old backend implementation | Partial; UI has mock fallback/simulation, and panel-specific actions need separate verification. |
| Analytics/performance | Monitoring/model-performance/user portfolio calls | Existing monitoring, portfolio endpoints and sample chart transformations | System endpoints and user data are mixed; dedicated subscriber TWR/MWR calculation not evidenced. |
| Exchange credentials/settings | Old `api.exchange`, `api.settings` | Old authenticated APIs; component has sample account records and sends key/secret to connect API | UI integration partial; no complete subscriber credential lifecycle evidenced. |
| Relational storage | SQL migrations and schemas | `users`, `positions`, `paper_trades`, `strategy_subscriptions` in `supabase_phase1_init.sql`; `strategies`, listings, versioning, reviewer assignments, revenue ledger in `migrations/001_strategies_architecture.sql` | These schemas demonstrate other product data capabilities, not storage used by `subscriber_routes.py`. No dedicated subscriber capital-account/positions/financial-ledger tables were found tied to that router. |
| Firestore ownership | `firestore.rules` | User documents/subcollections under `/users/{userId}` have UID equality rules; marketplace read requires sign-in | Does not automatically protect the standalone FastAPI `/v1/subscriber` router or direct external API origin. |

### Financial/trading integrity observations

- The subscriber data path is illustrative, not an actual ledger. Mutations are in-memory and may be lost on process restart; concurrent operations across workers/processes are not coordinated.
- Create subscription has a basic amount ceiling against the current sample `availableCapital`, but no account ownership, currency precision, decimal currency rules, minimums/maximums, strategy-listing eligibility, risk checks, pricing calculation, payment, idempotency, rollback, event/outbox, or audit write.
- A success-shaped `ACTIVE` response is returned synchronously; UI labels it provisioned and execution-activated. There is no observable transition or confirmation from an exchange or pool.
- No deposit, withdrawal, transfer, pool redemption, fee collection, refund or reconciliation operations are implemented in the subscriber router.
- `GET /v1/subscriber/statements/{statement_id}/download` is not looking up a statement record or enforcing access. It returns static values and uses the provided ID in the response.
- Credentials are not displayed in the new account screen, but the older settings component has API key/secret form controls and submits both to the old API client. Its security/persistence behavior was not verified end-to-end.

## 8. Role permissions and ownership boundaries

### Four-role model in source

| Role | Source evidence / intended area | Actual Subscriber boundary |
|---|---|---|
| Subscriber | Default session role; Subscriber route labels and APIs | No role-specific route enforcement in middleware, terminal layout or `/v1/subscriber` API. |
| Creator | Email-prefix session role; Creator Portal and verification page; SQL `user_roles` schema | Creator page checks only that a client Firebase user exists. Sidebar link is visible without role filtering. |
| Marketplace Reviewer | Email-prefix session role; Reviewer Queue route; reviewer assignment schema | Queue page is static; no page-level role gate/API. Sidebar does not role-filter. |
| Administrator | Email-prefix session role for frontend redirect; older FastAPI has `verify_admin_token`/`ADMIN_UIDS` for admin actions | Frontend session role is not the same as the Firebase UID allowlist. No global terminal administrator route policy. |

### Verified source-level controls

- `src/app/api/auth/session/route.ts` verifies a Firebase ID token with Firebase lookup and sets an HTTP-only HMAC session cookie; it classifies the role from email prefix and selects a role home.
- `src/middleware.ts` verifies the HMAC and expiry but not role. It excludes `/api` from middleware protection.
- `backend/firebase_config.py` provides Firebase token verification, `require_self_or_admin`, and an admin UID allowlist; the older API uses these on multiple user-scoped endpoints.
- `firestore.rules` uses Firebase UID equality for `/users/{userId}` and subcollections.
- SQL migrations define a four-role `user_roles` table, reviewer assignments, and other strategy tables. The Subscriber route module does not query these tables.

### Unmet ownership invariant in Subscriber endpoints

`backend/routes/subscriber_routes.py` defines endpoints without `Depends(verify_firebase_token)`, `require_self_or_admin`, role checks, or a caller/user ID. The `subscriberApi` client does not attach a Firebase bearer token. ID-addressed subscription, position, exchange, incident and statement operations iterate shared in-memory data. Thus:

- The backend does not establish that the caller owns the account/subscription/position/statement ID.
- Fixed sample records and mutable profile/preferences are shared module state, not partitioned by a subscriber identity.
- The account context ID is a UI selection/local-storage value, not an authorization claim.
- Existing owner checks in older APIs and Firestore rules do not provide evidence that these newer endpoints are protected.

This is a **verified source-level authorization design gap** relative to the requested invariant, not a claim that real customer data is currently present or that a deployed endpoint is externally reachable. Proxy/network configuration, deployment routing, and live authorization behavior were not reviewed.

## 9. Responsive design assessment

**VERIFIED EXISTING**

- Shared desktop sidebar is hidden below `lg`; a bottom mobile bar and More dropdown replace it.
- Sidebar collapse behavior is width-based; pages use Tailwind one-, two-, three-column breakpoints.
- Core page content often uses `p-6 md:p-8`, and table containers commonly use `overflow-x-auto`.
- Marketplace uses a bottom Sheet on mobile for disclosure acceptance, Dialog on desktop.
- Onboarding, exchange/revoke cards, position details, and dashboards use column-to-row breakpoint changes.
- CSS includes safe-area helpers, 44px touch utility, reduced-motion media query, fluid typography and responsive grids.

**Limitations visible from source**

- Mobile navigation leaves most key Subscriber destinations behind indirect links or the sidebar-hidden state.
- Large data tables rely on horizontal scrolling; there are no dedicated mobile row summaries for positions, executions, allocations or ledger.
- Long titles and dense terminal-label typography are used; accessibility/contrast and actual-device behavior were not measured.
- Some highly specific controls and multi-column rows may be crowded at smaller widths; no browser/device test was run.
- No screenshot or responsive visual evidence is available in this report.

## 10. Missing, incomplete or mocked functionality

1. **Tenant identity for subscriber API:** no authenticated owner binding, no tenant-scoped state, no role authorization.
2. **Durable financial data:** sample data lives in Python module globals; subscriber financial/ledger mutations are not persisted to database tables.
3. **Billing and activation:** no payment/confirmation/settlement/renewal/refund/chargeback lifecycle; new subscribe route activates synchronously.
4. **Capital operations:** deposits, withdrawals, transfers, pool contribution/redemption and allocations management controls are absent.
5. **Subscription coverage:** no user-facing pending/provisioning/failed/closed state workflows; pause/terminate operations lack confirmation and capital disposition.
6. **Strategy discovery evidence:** detail and compare screens are fixed mock records; no actual backtest evidence is linked from detail.
7. **Portfolio/execution data:** positions, executions and incidents pages use sample data; overview/portfolio combine account API with mock records.
8. **Performance/reporting:** performance screen is fixed; analytics derives financial chart labels from operational telemetry; statement is static.
9. **Account lifecycle:** no unified onboarding completion or account-state gate, and no consistent pending/suspended/disabled UX.
10. **Profile/preferences:** singleton backend values, silently ignored initial read failures, incomplete timezone UI and no clear mutation-error UX.
11. **Security:** MFA, password change, session management and access history are mock/inert controls; “verified” labels are not tied to status.
12. **Verification:** no actual document upload or subscriber eligibility flow in the page; creator audit content is mixed into subscriber verification.
13. **Alerts/notifications:** sample notifications and local switches; no delivered notification preference persistence on those components.
14. **Unimplemented route:** `/forgot-password` is linked/whitelisted but no page file was found.
15. **Role segregation:** reviewer and creator pages are accessible through the same auth-only route policy; UI links are not role-filtered.

## 11. UX friction points and usability risks

- **Conflicting flows:** marketplace list subscription and detail-page review use separate backend paths and different data/confirmation semantics.
- **False confidence in financial states:** hard-coded “current” freshness, “protection confirmed,” “verified,” pool holdings and execution status can look live; no consistent source/freshness label distinguishes real from sample data.
- **Misleading action success:** subscription success copy implies capital commitment and strategy execution activation beyond the implemented in-memory update.
- **No recovery on key actions:** profile/preferences load errors are swallowed; strategy/position mutations lack catch and visible failure; exchange revoke has no local error/pending notice.
- **Weak lifecycle feedback:** pause/terminate/close controls can be clicked without confirmation or explanatory effects on open positions, reserved funds, or future entries.
- **Context mismatch:** account selector can affect some views but not tables that still show all sample rows; selected context is stored locally and does not scope backend authorization.
- **Inconsistent navigation:** terminal home `/` is public; onboarding completion routes to `/`; sign-in defaults to `/overview`; mobile Home routes `/`; dashboard route is separate. This can make the post-login path unclear.
- **Role confusion:** Subscriber can see or deep-link Creator Portal and Reviewer Queue; settings verification explicitly presents a creator audit pipeline.
- **Incomplete state coverage:** typed states exceed rendered examples; no clear UX for stale account balances, protection unknown/unavailable, failed/unknown execution, suspended account or unavailable pool.
- **Data presentation risk:** financial performance is not reproducibly sourced, and analytics labels transformed monitoring telemetry as trading metrics.
- **Mobile information density:** transaction/position/execution tables are scroll-bound and not reorganized into task-first views.

## 12. Technical dependencies and constraints

- **Framework:** Next.js App Router 15.5, React 19, TypeScript 5.
- **Auth and identity:** Firebase client SDK; server HMAC session; FastAPI Firebase bearer verification in older API; role classification from email prefix in frontend session route.
- **Backend:** FastAPI and multiple route modules; subscriber router is a separate in-memory prototype.
- **Data:** Supabase/Postgres migrations, Firestore rules, mock data and legacy mock services coexist. A schema’s presence does not prove that the Subscriber router uses it.
- **UI:** Tailwind CSS, Radix primitives/shadcn patterns, lucide icons, Framer Motion; Recharts/Lightweight Charts for charting.
- **Realtime:** WebSocket hook for signal and market streams; freshness/transport indicators on Signals.
- **Telemetry:** PostHog and Sentry providers at root; system monitoring API used by analytics.
- **Deployment-specific facts:** API base URL, proxy, CORS, provider controls, database configuration, actual Firebase roles, and production session policies were not inspected beyond source configuration. No environment file values or credentials were read or included.
- **Worktree constraint:** numerous relevant files are modified/untracked, including subscriber routes, route pages, auth/session, middleware, API clients and tests. The findings cannot be attributed to the commit alone; re-run against a clean designated revision before design sign-off.

## 13. Repository evidence and exact file references

### Routes and shell

- `src/app/(auth)/onboarding/page.tsx`
- `src/app/(auth)/participation/setup/page.tsx`
- `src/app/(auth)/login/page.tsx`
- `src/app/(auth)/register/page.tsx`
- `src/app/(terminal)/layout.tsx`
- `src/app/(terminal)/overview/page.tsx`
- `src/app/(terminal)/marketplace/page.tsx`
- `src/app/(terminal)/marketplace/[id]/page.tsx`
- `src/app/(terminal)/marketplace/compare/page.tsx`
- `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx`
- `src/app/(terminal)/strategies/page.tsx`
- `src/app/(terminal)/strategies/[subscriptionId]/page.tsx`
- `src/app/(terminal)/portfolio/page.tsx`
- `src/app/(terminal)/portfolio/positions/page.tsx`
- `src/app/(terminal)/portfolio/positions/[id]/page.tsx`
- `src/app/(terminal)/signals/page.tsx`
- `src/app/(terminal)/signals/evaluate/page.tsx`
- `src/app/(terminal)/external-signals/page.tsx`
- `src/app/(terminal)/executions/page.tsx`
- `src/app/(terminal)/capital/page.tsx`
- `src/app/(terminal)/capital/allocations/page.tsx`
- `src/app/(terminal)/capital/pools/[id]/page.tsx`
- `src/app/(terminal)/performance/page.tsx`
- `src/app/(terminal)/analytics/page.tsx`
- `src/app/(terminal)/transactions/page.tsx`
- `src/app/(terminal)/statements/page.tsx`
- `src/app/(terminal)/incidents/page.tsx`
- `src/app/(terminal)/account/exchanges/page.tsx`
- `src/app/(terminal)/account/profile/page.tsx`
- `src/app/(terminal)/account/security/page.tsx`
- `src/app/(terminal)/account/preferences/page.tsx`
- `src/app/(terminal)/settings/page.tsx`
- `src/app/(terminal)/settings/verification/page.tsx`
- Additional routes enumerated in §2.3.

### Layout, reusable subscriber UI and API

- `src/app/layout.tsx`, `src/app/(auth)/layout.tsx`
- `src/components/layout/layout-shell.tsx`
- `src/components/layout/sidebar.tsx`
- `src/components/layout/topbar.tsx`
- `src/components/layout/mobile-nav.tsx`
- `src/components/subscriber/subscriber-context.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/components/subscriber/status-badges.tsx`
- `src/lib/subscriber/api.ts`
- `src/lib/subscriber/types.ts`
- `src/lib/subscriber/mock-data.ts`
- `src/lib/api.ts`
- `src/app/globals.css`, `tailwind.config.ts`, `package.json`

### Backend and authorization

- `backend/routes/subscriber_routes.py`
- `backend/main.py` (subscriber router registration)
- `backend/firebase_config.py`
- `src/middleware.ts`
- `src/app/api/auth/session/route.ts`
- `src/lib/auth/session.ts`
- `firestore.rules`
- `backend/database/supabase_phase1_init.sql`
- `backend/database/migrations/001_strategies_architecture.sql`
- `backend/database/migrations/002_route_hardening_rls.sql`
- `backend/tests/test_firebase_authorization.py`
- `backend/tests/test_strategy_manager_authorization.py`

## 14. Open questions requiring product-owner decisions

1. Is Model B managed-pool participation an intended current product, a future concept, or sample-only? What legal/custody model governs it?
2. Which of the two marketplace subscription paths is canonical? Is subscription free, recurring, profit-share, or capital-allocating? What event makes it active?
3. What constitutes a valid activation: payment captured, terms accepted, account connected, KYC approved, strategy eligible, or capital reserved?
4. Should a Subscriber have one or multiple capital accounts, pools, and custody models? What selection should persist and how should a context change affect all screens?
5. Define lifecycle transitions and resulting capital treatment for pause, termination, failure, strategy suspension, unknown execution and open positions.
6. Can a Subscriber close a position directly? Under what constraints, confirmation, audit and reconciliation semantics? Are Model B redemptions available?
7. Which data is authoritative for account equity, pool NAV, allocations, fees, funding, TWR/MWR and statements? What freshness threshold and source labels must be shown?
8. What user-level permissions are intended for Subscriber, Creator, Marketplace Reviewer and Administrator, and are roles single-valued or composable?
9. Should subscriber access be gated by KYC/verification or account status? What do incomplete, pending, suspended and disabled states permit?
10. Which markets, currencies, exchanges, payment rails, statement periods/export formats, tax reports, and notifications are in launch scope?
11. Which portions of existing Settings should belong to Subscriber, and which are platform/operator controls?
12. Should the existing dark terminal styling and market/quant dashboard serve as the design baseline, or is a separate subscriber information architecture expected?
13. Can product provide a clean, designated source revision and clarify whether the worktree prototype files are approved scope? This snapshot includes many dirty and untracked files.

## Discovery conclusion

The repository is sufficiently inspectable to map the current route surface and identify the intended subscriber concepts, but the current source does **not** support a claim that the full Subscriber financial/trading experience is live, tenant-isolated, or operationally complete. The most significant product-design constraint is the mismatch between subscriber UI promises, sample data and unscoped in-memory backend behavior. Any high-fidelity design should use this report as a description of the current prototype, not as evidence of production capability or settled product policy.

No redesign, implementation change, schema/configuration update, database mutation, deployment action, or live verification was performed.
