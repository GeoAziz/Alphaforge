# AF-SUBSCRIBER-UX-003 — Subscriber UI Surface & Journey Evidence Report

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 and AF-SUBSCRIBER-UX-002  
**Status:** READ-ONLY SOURCE DISCOVERY  
**Implementation authority:** Not granted  
**Inspected revision:** `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Branch:** `feature/af-ai-initiative`  
**Inspection date:** 2026-11-27

## Evidence labels

- **VERIFIED EXISTING** — the route or behavior is present in the inspected source.
- **PARTIALLY IMPLEMENTED** — some UI/API behavior exists, but an end-to-end subscriber capability is not established.
- **MOCKED / PLACEHOLDER** — static, local, illustrative, sample, or fallback content/state.
- **NOT IMPLEMENTED** — no corresponding route or behavior was found in the inspected source.
- **NOT VERIFIED** — source inspection cannot establish runtime, deployment, provider, or actual visual behavior.
- **PROPOSED / RECOMMENDED** — a product/engineering decision for a later stage, not current functionality.

Claims below describe this dirty working tree, not the inspected commit alone. Evidence is source inspection only; no tests, builds, endpoint calls, browser sessions, screenshots, deployments, or external services were run.

## 1. Executive summary

The repository contains a substantial, dark-themed terminal UI and many routes that appear useful to a subscriber. That visual breadth does **not** amount to a complete or consistently connected Subscriber product:

1. **Route visibility is not role authorization.** `src/middleware.ts` checks for a valid session but does not partition terminal routes by Subscriber, Creator, Reviewer, or Administrator. The terminal layout also has no role gate. A valid session can reach Creator and Reviewer pages at the frontend route level; page-specific client checks are inconsistent.
2. **There are multiple, inconsistent subscription experiences.** Marketplace cards start the legacy `/api/strategies/{id}/subscribe` path. Strategy detail/review pages use `subscriberApi.createSubscription()` and `/v1/subscriber/subscriptions`. AF-002 found the former request and backend handler do not agree on the expected request contract; the latter mutates process-local sample data and does not establish financial settlement or provisioning. The screen can therefore present a more complete activation story than the underlying evidence supports.
3. **Financial/trading terminology is used across data with mixed provenance.** The new subscriber context seeds from `MOCK_ACCOUNTS`; multiple pages use static fixtures; analytics/market-intelligence combine API data with illustrative samples; and some UI labels imply freshness or production-grade results without showing a source or timestamp. Execution, allocation, performance, and transaction history should not be treated as authoritative evidence of subscriber financial state.
4. **Several actions are local-only, inert, or report success without a confirmed save.** Examples include participation setup, many account/security preferences, creator verification actions, and the external-signal ingestion-rule fallback. Some pages have useful loading/retry states; others silently retain sample state or have no visible failure path.
5. **The responsive shell is deliberately adapted for small screens, but navigation coverage is uneven.** Desktop has a wide sidebar and topbar; mobile has a small bottom-nav subset and a “More” menu. Some pages use horizontal scrolling. Static CSS includes reduced-motion and safe-area utilities, but no runtime visual or assistive-technology validation was performed.
6. **The route set exceeds the initial inventory.** In addition to the 30 requested paths, eight terminal routes exist, including `/dashboard`, `/market-intelligence`, `/backtesting`, `/community`, `/academy`, `/tournaments`, `/creator/verification`, and `/reviewer/queue`. Their presence should not be read as subscriber entitlement or a complete workflow.

**Overall status:** Subscriber UI is **PARTIALLY IMPLEMENTED**, with notable **MOCKED / PLACEHOLDER** financial/trading presentation and incomplete end-to-end state transitions. Authentication, role authority, and data provenance need to be resolved before high-fidelity design treats the current labels and flows as product truth.

## 2. Route inventory and access boundary

All paths in the `(terminal)` route group are behind the generic session gate in `src/middleware.ts`. The auth route-group name does not make every auth-group page public: `/onboarding` and `/participation/setup` are also session-gated by the middleware’s public-path rules. Neither middleware nor the terminal layout provides a Subscriber role check. API-level ownership/authentication findings are detailed in AF-002; this report does not repeat the endpoint inventory.

| Route | Actual page path | Subscriber access in source | Current status / caveat |
|---|---|---|---|
| `/onboarding` | `src/app/(auth)/onboarding/page.tsx` | Session-gated; no role gate | **PARTIALLY IMPLEMENTED** local multi-step wizard; completion redirects to `/`, not `/overview`. |
| `/participation/setup` | `src/app/(auth)/participation/setup/page.tsx` | Session-gated; no role gate | **MOCKED / PLACEHOLDER** local navigation and selection state. |
| `/overview` | `src/app/(terminal)/overview/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED**; subscriber context and sample-backed metrics. |
| `/marketplace` | `src/app/(terminal)/marketplace/page.tsx` | Any valid session reaches route; page also checks client user state | **PARTIALLY IMPLEMENTED**; legacy listing/subscribe path; card does not provide a detail link. |
| `/marketplace/[id]` | `src/app/(terminal)/marketplace/[id]/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** strategy information and backtest evidence. |
| `/marketplace/compare` | `src/app/(terminal)/marketplace/compare/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** static comparison, not based on selected listings. |
| `/marketplace/[id]/subscribe` | `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** review form calls the new subscriber subscription API; financial activation is not established. |
| `/strategies` | `src/app/(terminal)/strategies/page.tsx` | Any valid session reaches route; page has client-side user handling | **PARTIALLY IMPLEMENTED** legacy strategy catalogue; not demonstrably the subscriber’s active-subscription index. |
| `/strategies/[subscriptionId]` | `src/app/(terminal)/strategies/[subscriptionId]/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** reads/updates sample subscriber subscription state; incomplete feedback on failures. |
| `/portfolio` | `src/app/(terminal)/portfolio/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** account context plus sample position/portfolio data. |
| `/portfolio/positions` | `src/app/(terminal)/portfolio/positions/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** position list. |
| `/portfolio/positions/[id]` | `src/app/(terminal)/portfolio/positions/[id]/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** detail lookup/action uses subscriber API/sample state; close flow does not establish a real exchange close. |
| `/signals` | `src/app/(terminal)/signals/page.tsx` | Any valid session reaches route; page depends on user ID for initial fetch | **PARTIALLY IMPLEMENTED** REST load plus WebSocket merge; mixed legacy/native provenance. |
| `/signals/evaluate` | `src/app/(terminal)/signals/evaluate/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** research-only evaluation form/API; not a trade action. |
| `/external-signals` | `src/app/(terminal)/external-signals/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** API and mock fallback; local simulation and misleading save/error paths exist. |
| `/executions` | `src/app/(terminal)/executions/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** history table. |
| `/capital` | `src/app/(terminal)/capital/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** account summary, substantially sample-backed; no demonstrated deposit/withdraw workflow. |
| `/capital/allocations` | `src/app/(terminal)/capital/allocations/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** allocations; no demonstrated edit/transfer action. |
| `/capital/pools/[id]` | `src/app/(terminal)/capital/pools/[id]/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** pool and NAV presentation; no demonstrated unit transaction. |
| `/performance` | `src/app/(terminal)/performance/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** static performance metrics/chart. |
| `/analytics` | `src/app/(terminal)/analytics/page.tsx` | Any valid session reaches route; client checks user | **PARTIALLY IMPLEMENTED** operational/API metrics and timeframe UI; not established as subscriber portfolio return analytics. |
| `/transactions` | `src/app/(terminal)/transactions/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** transaction table. |
| `/statements` | `src/app/(terminal)/statements/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** statement presentation/download affordance; source and generated artifact are not established as authoritative. |
| `/incidents` | `src/app/(terminal)/incidents/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** incident data; no visible acknowledgement control. |
| `/account/exchanges` | `src/app/(terminal)/account/exchanges/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** exchange list/revocation API path; credential handling and backend enforcement are covered in AF-002. |
| `/account/profile` | `src/app/(terminal)/account/profile/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** profile fetch/update path; not all error/loading outcomes are communicated. |
| `/account/security` | `src/app/(terminal)/account/security/page.tsx` | Any valid session reaches route; no role gate | **MOCKED / PLACEHOLDER** security information; no demonstrated password/session-management actions. |
| `/account/preferences` | `src/app/(terminal)/account/preferences/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** local/API preference affordances; persistence is not consistently established. |
| `/settings` | `src/app/(terminal)/settings/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** tabbed settings hub; children differ in persistence and error handling. |
| `/settings/verification` | `src/app/(terminal)/settings/verification/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** combines subscriber/creator verification surface; some action controls are inert. |
| `/dashboard` | `src/app/(terminal)/dashboard/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** additional dashboard; overlaps with `/overview`, and not clearly designated as subscriber home. |
| `/market-intelligence` | `src/app/(terminal)/market-intelligence/page.tsx` | Any valid session reaches route; page uses Firebase user | **PARTIALLY IMPLEMENTED** feed aggregation, sample trend/social indicators, and generated AI insights. |
| `/backtesting` | `src/app/(terminal)/backtesting/page.tsx` | Any valid session reaches route; page has client user handling | **PARTIALLY IMPLEMENTED** simulation UI; form fields exceed the configuration passed by its submit handler. |
| `/community` | `src/app/(terminal)/community/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** leaderboard/profile data; profile edit affordance is not wired. |
| `/academy` | `src/app/(terminal)/academy/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** learning content/progress surface; no subscriber-specific authorization boundary. |
| `/tournaments` | `src/app/(terminal)/tournaments/page.tsx` | Any valid session reaches route; no role gate | **PARTIALLY IMPLEMENTED** join/list/leaderboard UI; data and financial meaning are not validated here. |
| `/creator/verification` | `src/app/(terminal)/creator/verification/page.tsx` | Any valid session reaches route; **no Creator role gate** | **PARTIALLY IMPLEMENTED** creator-oriented route is reachable at frontend route level by other authenticated roles. |
| `/reviewer/queue` | `src/app/(terminal)/reviewer/queue/page.tsx` | Any valid session reaches route; **no Reviewer role gate** | **MOCKED / PLACEHOLDER** reviewer-labelled route; no route-level Reviewer restriction. |
| `/forgot-password` | No `page.tsx` found | Middleware treats path as public, but route page is absent | **NOT IMPLEMENTED** in the inspected page tree; referenced by auth UI. |

Public marketing/auth routes such as `/`, `/login`, and `/register` are outside the authenticated terminal experience. Public route-group membership and middleware behavior are separate facts: `/onboarding` and `/participation/setup` are under `(auth)` but are not on the middleware’s public allowlist.

## 3. Subscriber access, role framing, and route implications

### Verified source behavior

- `src/middleware.ts` implements a generic session-presence check. It does not derive or compare a role when admitting terminal routes.
- `src/app/(terminal)/layout.tsx` wraps the terminal pages in shared shell/context providers but does not enforce a Subscriber role.
- `src/app/layout.tsx` mounts Firebase, analytics/telemetry providers, and a global toaster around the app.
- `src/app/(auth)/layout.tsx` is a minimal auth shell. It does not itself provide the terminal sidebar.
- Creator and Reviewer route paths exist in the terminal group. In the inspected source there is no corresponding route-level role gate; this is a route-access observation, not a live authorization test.
- Some pages perform client-side checks or use the Firebase user for data requests. Client checks do not substitute for API authorization.

### Practical subscriber impact

The visible menu can suggest a Subscriber persona, but route access is not scoped by that persona. The current UI does not clearly distinguish:

- a Subscriber’s own active strategy subscriptions from a Creator’s strategy-management surface;
- a Subscriber’s profile verification from Creator verification/review operations;
- private subscriber financial data from global operational metrics;
- user-facing “research/simulation” data from production trading or ledger data.

AF-002 contains the source-level endpoint and identity/ownership evidence. In brief, the new `/v1/subscriber` handlers inspected there did not establish authenticated caller identity or record ownership checks; many operations used module-level in-memory sample data. This report treats that as an evidence baseline, not a new exploit test.

## 4. Existing navigation and layout architecture

### Shared application shell

`src/app/layout.tsx` provides global fonts, dark theme, Firebase provider, Sentry/PostHog providers, and `Toaster`. The terminal route group uses `src/app/(terminal)/layout.tsx` and `src/components/layout/layout-shell.tsx`.

The terminal shell composes:

- `src/components/layout/sidebar.tsx` — desktop navigation, account/context display, settings footer, Proof Center/Creator Portal destinations, and a chat-panel toggle.
- `src/components/layout/topbar.tsx` — page title/context, command-palette trigger, notification control, and account menu/logout.
- `src/components/layout/mobile-nav.tsx` — compact bottom navigation and a “More” surface.
- `src/components/shared/command-palette.tsx` — `Ctrl/Cmd+K` route search/navigation.
- `src/components/chat/chat-panel.tsx` — AlphaAI chat drawer.
- scroll-progress and global toaster components.
- `src/components/subscriber/subscriber-context.tsx` — selected account state and data-loading context.

### Navigation structure and mismatches

- Desktop sidebar contains about 18 primary destinations, plus Proof Center and Creator Portal; Settings is in the footer. Some existing pages have no direct sidebar entry.
- Mobile bottom navigation exposes Home (`/`), Signals, Market Intelligence, and Portfolio; Analytics and Strategies are in “More”. Other subscriber routes require desktop navigation, command palette, or in-page links.
- Command palette provides a second navigation index, but its Dashboard item routes to `/`, not `/overview`; other entries include Signals, External Signals, Market Intel, Portfolio, Strategies, Backtesting, Marketplace, Analytics, and Settings.
- `/overview` and `/dashboard` coexist, with no explicit product-level distinction in the route names.
- `/marketplace` listing cards expose “Establish Sync” but no obvious detail link; `/marketplace/[id]` is reachable directly or through other links.
- The route-specific `LayoutShell` onboarding condition appears unnecessary for `/onboarding`, because that page is in `(auth)` and uses the auth layout, not the terminal layout.

### Header/account interactions

- Topbar notification content is fixed sample data; selecting it does not establish a persisted read/acknowledged state.
- “Profile Settings” and “API Management” menu affordances do not have a complete visible action path in the inspected source.
- Logout calls Firebase sign-out, attempts server-session deletion, and redirects to login.
- Account-context selection is stored in localStorage. The provider starts from `MOCK_ACCOUNTS` and may label its data “live” when a nonempty response arrives; response provenance is not independently verified. Failures silently leave sample context, and the page does not clearly distinguish fallback from live state.
- AlphaAI panel offers send, clear, close, and message streaming controls; displayed compute quota is decorative rather than a verified usage meter.

## 5. Route-by-route UI and state breakdown

| Route | Main UI and information | Controls/actions and outcomes | Loading, empty, error, success evidence |
|---|---|---|---|
| `/onboarding` | Seven-step onboarding composition with identity, exchange, risk, notification, and regulatory-consent content. `StepExchange` shows four selectable-looking exchange cards, but they are display divs; it explicitly says simulation mode. | Back/continue/finish; name/identity entry; risk radio selection; notification checkboxes; GDPR/CCPA/disclaimer checkboxes. Consent checkbox remains disabled until disclosure is scrolled. The flow calls user registration and bulk disclaimer acceptance, then redirects to `/`. Exchange cards are not connection actions. | Step-local validation and completion UI exist. No demonstrated persistence for exchange/risk/notification settings. Server/API failure handling is incomplete. |
| `/participation/setup` | Separate setup page with participation choices/terms and continuation links. | Select option/check acknowledgement and continue to related account/pool routes. | State is local; no API-backed enrollment or durable completion is established. |
| `/overview` | Subscriber context, overview metrics/cards, positions/activity/strategy summaries and navigation links. | Account-context selector and links into portfolio, strategies, capital/reporting. | Account data initializes from fixtures; provider catches errors and retains fallback. No consistent provenance/freshness indicator. |
| `/marketplace` | Searchable strategy-card grid; each card shows creator/reputation, risk, win-rate/drawdown/subscriber/Sharpe metrics, verification/paper-trade gates, ROI, pricing model, and monthly fee. | Search, risk/pricing filters, open disclosure dialog/sheet, acknowledge five terms, cancel/dismiss, “Establish Sync” subscribe action, retry where listing load fails. The card action starts Path A; card itself does not navigate to the detail page. | Skeleton cards while loading; error/retry path; empty-filter state. Subscribe failure feedback exists in UI, but AF-002 found API request/handler contract mismatch. |
| `/marketplace/[id]` | Static strategy overview, charts/backtest evidence, creator/verification/risk/pricing details. | Navigate to comparison and separate subscribe-review route; add/compare affordance. | Data is hard-coded/sample rather than a verified listing fetch. No listing-not-found/loading behavior tied to API. |
| `/marketplace/compare` | Fixed side-by-side strategy comparison and metric rows. | Back/navigation to marketplace. No actual user-selected strategy set is persisted. | Static content; no loading/error/empty state. |
| `/marketplace/[id]/subscribe` | Review form with strategy, selected account, allocation amount, fee/pricing terms, and acknowledgement. | Edit allocation, choose account/acknowledge terms, confirm subscription, navigate back/review. Calls `subscriberApi.createSubscription()` for Path B. | Local validation and submission state are present; failure/status feedback is limited. API-side sample mutation is not payment, settlement, or provisioning (AF-002). |
| `/strategies` | Strategy cards/grid and a detail panel/workspace entry. | Retry; select a card; close panel; paper-trade result action; “Subscribe to Strategy” affordance. The latter closes the panel but does not establish a subscription. | Uses legacy strategy API and Firebase user identity; loading/error handling exists. Not proven to represent active subscriber subscriptions. |
| `/strategies/[subscriptionId]` | Subscription workspace with strategy status, allocation/performance/signal context. | Pause/resume and terminate controls; associated signal/workspace navigation. | Reads through subscriber API; mutation does not consistently expose pending/error/confirmation state. AF-002 found module-level sample-state transitions rather than durable account operations. |
| `/portfolio` | Portfolio summary and positions, with account context selector and links to positions/executions/capital. | Change selected account; open position list/details and related pages. | Financial values are sample-backed in current UI. No reliable source/freshness label. |
| `/portfolio/positions` | Position table/cards showing symbol, side, quantity/exposure and P&L-like fields. | Open position detail. | **MOCKED / PLACEHOLDER** list; no authoritative query or clear empty/error state. |
| `/portfolio/positions/[id]` | Position-specific detail, risk/exposure and P&L display. | Close-position request/control; navigate back. | New subscriber API lookup/mutation path is present. Close behavior advances sample state; no demonstrated exchange order or final fill. |
| `/signals` | Signal command center, status/audience tabs, sortable table, details drawer, provenance/telemetry fields. | Tabs, audience mode, search, direction/decision filters, sortable columns, retry/resync/reset, open/close inspection drawer, evaluate link. REST initial load plus `/ws/signals` updates. | Loading/error/retry and transport states; `UNKNOWN` telemetry fallback. WebSocket updates merge records; freshness is based on client receipt time. |
| `/signals/evaluate` | Form and results for a proposed signal; explicitly marked “RESEARCH ONLY”. | Enter/select evaluation inputs, run evaluation, retry/reset or return to signals. No live trading action. | API response and error states exist; research output must not be interpreted as executed strategy or account-level forecast. |
| `/external-signals` | Tabs/panels for external signal feed, webhook history, provider registry, quarantine, shadow scorecards, webhook setup, and ingestion rules. | Simulate/test webhook locally; refresh data; expand payload; approve/reject quarantined records; copy/rotate webhook credential; edit rule fields/toggles and save. | Several panels show skeleton/empty states. API calls may fall back to mock data. Shadow telemetry catches failures and shows empty values. Quarantine errors may be swallowed. Ingestion-rule save can report success despite failed persistence. Webhook setup has a demo fallback credential in source; its literal value is intentionally not reproduced here. |
| `/executions` | Execution/fill history table with price, side, quantity and fee-like fields. | Primarily table viewing; no verified cancel/modify action. | **MOCKED / PLACEHOLDER** records. No authoritative order/fill lifecycle demonstrated. |
| `/capital` | Capital account, available/allocated balance and links to allocations/pools/transactions. | Account context and navigation links. No demonstrated deposit, withdrawal, or transfer action. | Sample-backed account values. No balance provenance or server-side transaction workflow shown. |
| `/capital/allocations` | Strategy/allocation rows and allocation percentages/amounts. | Navigation to strategy/pool details; no demonstrated allocation edit action. | Static/sample content; no save or empty/error behavior. |
| `/capital/pools/[id]` | Pool detail, units/NAV/participant metrics. | Back/navigation links. No join/redeem/transfer workflow. | **MOCKED / PLACEHOLDER** values; no NAV timestamp/source or ledger operation. |
| `/performance` | Return, drawdown, Sharpe and historical chart cards. | Period or chart controls if shown; no demonstrated export/verified strategy-vs-portfolio selector. | Static/sample metrics; not tied to durable account history. |
| `/analytics` | Operational/product metrics and chart; timeframe selector. | Timeframe selector and retry, where error occurs. | API/user-dependent loading/error state exists. These analytics are not established as subscriber portfolio TWR/MWR. |
| `/transactions` | Transaction/ledger-like rows with type, amount and status. | Table viewing; no verified filters or financial action. | **MOCKED / PLACEHOLDER** transactions; no ledger source. |
| `/statements` | Statement/report list and period/status labels. | Download/export affordance and navigation. | The visible download path is not evidence that a reconciled statement is generated from a durable ledger. |
| `/incidents` | Incident list, status/severity and incident tabs. | Switch tabs/filter category; inspect listed items. No visible acknowledgement action. | Sample incidents; no reliable subscriber-owned incident feed or acknowledgement transition. |
| `/account/exchanges` | Connected-exchange cards and connection status. | Connect/revoke actions and navigation to settings. Revocation API method exists. | Backend errors/freshness are not consistently surfaced; no evidence here of a successful live exchange connection or credential lifecycle. |
| `/account/profile` | Identity/contact profile form. | Edit fields and save/update profile. | API get/update paths exist. Initial failures may be swallowed or leave defaults; persistence and validation feedback are incomplete. |
| `/account/security` | Static security status/information panel. | No demonstrated password update, MFA enrollment, active-session termination, or access-history action. | **MOCKED / PLACEHOLDER**; security state is not proven. |
| `/account/preferences` | Preference controls for display/notifications/appearance. | Currency and preference toggles/save affordance. Some state is local; timezone-related preference is not a complete workflow. | Persistence varies; no authoritative server confirmation for all settings. OS reduced-motion behavior is in CSS but is not shown as wired to the account preference. |
| `/settings` | Tabbed settings hub: Exchanges, Risk, Alerts, Security, Audit, Privacy, Compliance. | Switch tabs; exchange and risk controls call API methods; other panels mostly local/inert. | Child state varies. Audit feed is static; several controls do not persist or provide failure feedback. |
| `/settings/verification` | Verification/compliance status and evidence/action panels; mixes Subscriber and Creator concepts. | Status tabs/details, resubmit/appeal/upload/creator actions as displayed. Some buttons are inert or do not complete the represented action. | API calls exist, but loading/error paths are incomplete; `Promise.all` failures are not consistently handled. |

### Additional terminal routes discovered

- **`/dashboard`** — dashboard widgets/portfolio/market summaries; overlaps `/overview`. API/WebSocket-backed pieces coexist with sample widgets; loading/retry behavior varies.
- **`/market-intelligence`** — tickers, sentiment, funding, open interest, on-chain and liquidation visualizations. Refreshes on a 30-second interval when enabled, supports asset filtering and manual refresh, and generates AI insights. Source comments explicitly identify trend-strength and social-sentiment breakdown as illustrative mock data. Individual feed failures can be represented separately; the user-facing values are not all guaranteed to be live or synchronized.
- **`/backtesting`** — strategy selector, asset, resolution, initial capital, risk slider, date window, and “Execute Historical Simulation”. Submit currently passes only strategy ID and risk from the visible form; asset, capital, and dates are not included in the submitted config. Displayed results are simulation/research output, not account execution.
- **`/community`** — leaderboard metric tabs, profile tab, selectable leaderboard cards, and profile details. “Edit Profile” is displayed for the signed-in user but is not wired to a save flow.
- **`/academy`** — learning content/progress actions; not an account, trading, or financial ledger feature.
- **`/tournaments`** — tournament selection, join action, leaderboard sorting by P&L/Sharpe/win rate. API paths exist; no source evidence here validates entry/prize financial settlement.
- **`/creator/verification`** — creator-focused verification panel; it is not subscriber-specific and has no route-level Creator gate.
- **`/reviewer/queue`** — reviewer-labelled queue surface; current view is placeholder and has no route-level Reviewer gate.

## 6. Button, control, and interaction inventory

This inventory records the major controls visible in source. It does not claim that a control’s label corresponds to a completed backend operation.

| Surface | Visible control | Source-observed effect |
|---|---|---|
| Shared shell | Sidebar links; mobile bottom nav/More; command palette (`Ctrl/Cmd+K`) | Client-side route navigation; command palette index is a curated subset and routes Dashboard to `/`. |
| Shared shell | Notification bell/items | Opens sample notifications; no durable acknowledgement state established. |
| Shared shell | Account menu / logout | Menu navigation includes inert/incomplete items; logout invokes Firebase sign-out and attempts session deletion. |
| Shared shell | AlphaAI chat send, clear, close | Sends through chat hook, clears local conversation state, closes drawer. Quota meter is static. |
| Login/register | Submit, switch login/register, forgot-password link | Auth submit calls Firebase/client auth flow; forgot-password route page was not found. |
| Onboarding | Next/back, identity fields, risk radio, notification checkboxes | Local step state; registration/disclaimer API calls on completion. Exchange-choice cards are not actual buttons. |
| Onboarding | Regulatory scroll and three checkboxes | Local acknowledgements; final checkbox disabled until disclosure scroll reaches bottom. |
| Participation setup | Option/terms and continue buttons | Local state/navigation; no durable participation operation established. |
| Marketplace listing | Search input and risk/pricing filters | Client-side filtering. |
| Marketplace listing | Card “Establish Sync” | Opens disclosure/subscribe flow through Path A; submitting is subject to API contract mismatch described in AF-002. |
| Marketplace disclosure | Term checkboxes, cancel/close, confirm | Local acknowledgement state gates action. |
| Marketplace detail/compare | Compare and subscribe/navigation links | Navigation to static compare/review surfaces; comparison does not represent a persisted selection set. |
| Subscription review | Account selector, allocation field, acknowledgement, confirm | Calls Path B subscriber API; no evidence of charge, reservation, settlement, or provisioning. |
| Strategies | Retry, select card, close detail, paper-trade result, subscribe affordance | API read/retry; close panel; paper-trade action path; displayed subscribe CTA does not create a subscription. |
| Strategy workspace | Pause/resume, terminate | Calls subscriber API mutation methods; pending/failure/confirmation UX is insufficient to imply durable state. |
| Portfolio/positions | Account selector, table links, close-position | Selector changes client context; close request updates sample state rather than a verified exchange position. |
| Signals | Audience tabs, command tabs, search, direction/decision filters, sortable headers, row selection | Client-side filtering/sorting and drawer inspection; data refreshed through REST/WebSocket. |
| Signals | Retry/resync/reset and evaluate link | Re-fetches initial data, attempts transport sync/reset, or navigates to research evaluator. |
| Signal evaluation | Form fields and evaluate button | Calls evaluation API; page labels outcome research-only; no order is submitted. |
| External signals | Feed/history tabs and payload expand | Client-side view switching and payload rendering. |
| External signals | Provider registry/scorecard refresh | Provider registry content is static; scorecard refresh reads frontend API and may silently retain empty state. |
| External signals | Quarantine approve/reject | Calls API action; errors are not reliably presented. |
| External signals | Webhook copy/rotate/test | Copy/rotate calls API methods; test is local simulation and not proof of provider delivery. Fallback demo credential exists in source. |
| External signals | Ingestion-rule toggles/fields/save | Save call exists, but error path can still leave success-shaped “saved” UI. |
| Analytics/market intelligence | Timeframe, asset filter, auto-refresh, refresh, generate-insights | Local selectors, periodic/manual data loading, and AI flow call; some constituent feeds are illustrative. |
| Backtesting | Strategy/asset/resolution, capital, date inputs, risk slider, submit | Form presents all values; submit handler sends only strategy ID and risk. |
| Community | Leaderboard metric tabs, profile selection, profile tab, Edit Profile | Tab/filter/profile selection works; edit affordance is not wired. |
| Tournaments | Tournament selector, Join, leaderboard sort | Calls join/list/leaderboard API path; does not establish payment or prize settlement. |
| Account exchanges | Connect/revoke | API methods exist; success and error are not uniformly evidenced in UI. |
| Profile/preferences | Form fields, toggles, save | Some API-backed updates, some local state; persistence varies. |
| Settings | Seven settings tabs and child controls | Exchanges/Risk have API paths; Alerts/Security/Audit/Privacy/Compliance contain local or inert controls and incomplete feedback. |
| Verification | Resubmit/appeal/upload/creator controls | Some are navigation or presentation-only; not all have an implemented mutation path. |
| Statements | Download/export | Affordance is present; the downloadable file’s ledger-backed accuracy is not established. |
| Incidents | Incident category/status tabs | View filtering only; no visible acknowledgement action in this UI. |

## 7. Subscriber journey maps

### A. Account lifecycle

1. Visitor opens `/register` or `/login`.
2. Registration submits identity credentials through Firebase/client auth, then routes to `/onboarding`.
3. Onboarding collects local profile/risk/notification/disclaimer state and calls registration/disclaimer-related APIs.
4. Completion routes to `/`, not the Subscriber overview. `/participation/setup` is separate and is not shown as a required next step in this flow.
5. Profile and verification pages are available, but completion/pending/suspended/active account states do not form one consistent state machine in the UI.
6. Exchange and security claims are presented in onboarding/settings, but account security actions and a complete exchange credential lifecycle are not verified.

**Assessment:** **PARTIALLY IMPLEMENTED** account entry; onboarding preferences are not all demonstrably durable; route and state destinations are ambiguous. Login/register and role-authority mechanics are described in AF-002.

### B. Marketplace discovery and subscription

1. Subscriber visits `/marketplace`, searches or filters, and sees strategy metrics plus verification/paper-trade badges.
2. The listing’s direct CTA opens Path A (`/api/strategies/{id}/subscribe`) after its terms dialog.
3. A separate path is available through a strategy detail/review flow: `/marketplace/[id]` → `/marketplace/[id]/subscribe` → `subscriberApi.createSubscription()` → `/v1/subscriber/subscriptions`.
4. Detail and comparison pages are sample/static rather than a verified continuation of the current marketplace catalogue.
5. AF-002 found Path A request/handler mismatch and Path B sample-state mutation without payment, durable persistence, or execution provisioning evidence.
6. Cancellation/termination is exposed on the subscription workspace, not a complete purchase/confirmation lifecycle.

**Assessment:** **PARTIALLY IMPLEMENTED** two overlapping, non-equivalent flows; do not infer payment or activation from the CTA or returned sample status.

### C. Strategy management

1. `/strategies` uses a legacy strategy API and displays strategy cards.
2. It is not demonstrated to list the subscriber’s durable active subscriptions.
3. Subscription workspace routes use an identifier and subscriber API to read status and offer pause/resume/termination.
4. Signals and performance information are linked or shown, but source/ownership/freshness is not established consistently.
5. Pause/resume/termination feedback does not consistently show pending, accepted, failed, or final state.

**Assessment:** **PARTIALLY IMPLEMENTED** view and controls; no demonstrated reliable state machine or provisioning/termination workflow.

### D. Portfolio and execution

1. `/portfolio` shows account context and financial/trading summary.
2. Position list is sample-backed; detail page has subscriber API access and a close-position affordance.
3. Executions are shown in a separate sample table.
4. No source path establishes that a close request results in an exchange order, final fill, fee, or reconciled position.
5. Account balances, exposure and P&L lack a consistent source/freshness label.

**Assessment:** **MOCKED / PLACEHOLDER** operational history with **PARTIALLY IMPLEMENTED** API-shaped details. Not safe to interpret as real-time positions or financial exposure.

### E. Capital management

1. Capital account page links to allocation and pool pages.
2. Allocations and pool details are sample/static.
3. No subscriber deposit, withdrawal, transfer, pool unit subscription/redemption, or durable allocation edit journey was found.
4. Financial transaction history is a separate sample page.

**Assessment:** **NOT IMPLEMENTED** for demonstrated capital movement; summary pages are **MOCKED / PLACEHOLDER**.

### F. Performance and reporting

1. `/performance` presents static performance metrics and chart.
2. `/analytics` has an operational/timeframe interface but is not proven to calculate subscriber portfolio return.
3. `/transactions` uses sample ledger-like rows.
4. `/statements` presents a download/export affordance; an authoritative statement source is not shown.
5. TWR, MWR/XIRR, fee/funding reconciliation, and strategy-vs-portfolio definitions are not consistently specified in the UI.

**Assessment:** **PARTIALLY IMPLEMENTED** reporting surfaces; **NOT VERIFIED** as reconciled financial reports.

### G. Signals and external inputs

1. `/signals` loads REST data and incrementally merges WebSocket signals, with filters and a detail drawer.
2. `/signals/evaluate` presents a research-only evaluation.
3. `/external-signals` shows webhook/feed/history/quarantine/ingestion panels and local test controls.
4. Some data can be mocked or fallback-generated; user-visible source/age may not distinguish fallback from live.
5. Approve/reject and ingestion-rule actions have incomplete failure feedback.

**Assessment:** **PARTIALLY IMPLEMENTED** monitoring/research; not proof of authorized trading execution.

### H. Account, security, and preferences

1. Exchange list and profile pages expose API-shaped read/update paths.
2. Account security page is static; password, MFA, sessions, and access history are not shown as complete workflows.
3. Preferences and settings combine persisted and local/inert state.
4. Verification combines different role concepts; no clear subscriber lifecycle or evidence-upload completion is established.

**Assessment:** **PARTIALLY IMPLEMENTED** account surfaces; **MOCKED / PLACEHOLDER** security features and several settings actions.

## 8. Data trust and backend capability matrix

This table summarizes UI data provenance. AF-002 remains the precise source for each `/v1/subscriber` endpoint, handler and identity/ownership finding. “API-shaped” means a client method or route exists; it does not prove a durable backend capability.

| Displayed item | UI surface | Source path evidenced in UI | Provenance assessment | Timestamp/source/freshness |
|---|---|---|---|---|
| Account equity / available capital | Overview, Portfolio, Capital, account selector | `subscriberApi.getAccounts()` / `/v1/subscriber/accounts`, plus `src/lib/subscriber/mock-data.ts` | **MOCKED / PLACEHOLDER** or sample-backed; AF-002 found in-memory backend sample state. | No trustworthy upstream provider or valuation timestamp consistently shown. |
| Allocated/reserved capital | Capital, allocations, pools, subscription review | Sample data and subscriber API response | **MOCKED / PLACEHOLDER**; reservation/debit/ledger write not established. | No authoritative reservation record or freshness indicator. |
| Pool units and NAV | `/capital/pools/[id]` | Static page values | **MOCKED / PLACEHOLDER**; no durable pool accounting query. | No NAV calculation timestamp/source. |
| Subscription amount/status | Marketplace review and strategy workspace | Path A legacy endpoint; Path B `/v1/subscriber/subscriptions` | **PARTIALLY IMPLEMENTED**; Path B sample mutation, Path A contract mismatch per AF-002. | UI status is not evidence of payment or active execution. |
| Positions and P&L | Portfolio, positions list/detail | Sample list; subscriber API detail/actions | Mixed **MOCKED / PLACEHOLDER** and API-shaped sample values. | No consistent exchange/source timestamp. |
| Executions/fills/fees | `/executions` | Static mock rows | **MOCKED / PLACEHOLDER**; no proven exchange order/fill query or ledger reconciliation. | No verified exchange fill timestamp/source. |
| Realized/unrealized P&L | Portfolio, position detail, performance | Static/sample values and derived UI formatting | **MOCKED / PLACEHOLDER**; calculation basis is not established. | No calculation timestamp, price feed or methodology indicator. |
| Fees/funding | Execution, performance and transaction terminology | Static/sample fields | **MOCKED / PLACEHOLDER**; no evidenced durable fee/funding ledger source. | Not disclosed. |
| Transactions and statements | Transactions, Statements | Static records and download affordance | **MOCKED / PLACEHOLDER** or partial report UI; no verified ledger source. | No reconciliation/version/source timestamp. |
| TWR / MWR / XIRR | Performance and analytics concepts | UI metrics/charts | **NOT VERIFIED** as a calculation from account cash flows; no complete formula/input trail found. | No methodology or source timestamp. |
| Signals | `/signals` | `api.signals.getLiveSignals(userId)` plus `/ws/signals`; telemetry endpoint | **PARTIALLY IMPLEMENTED**; REST/WebSocket data, legacy/native adaptation; telemetry can stay `UNKNOWN`. | Client receipt timestamp is used as “last sync”; not necessarily source time. |
| Market data | `/market-intelligence` | Market API calls and `generateMarketInsights`; mock trend/social fixtures | Mixed API and **MOCKED / PLACEHOLDER** feeds. | Per-feed timestamps may be rendered; not every displayed item has source/freshness. |
| External signals/webhooks | `/external-signals` | `src/lib/api.ts` methods, `/api/frontend/external/...` handlers, fallback fixtures | **PARTIALLY IMPLEMENTED** with sample fallback and local simulation; a UI test does not prove an external webhook round trip. | Event timestamps exist for records, but fallback/live distinction is not consistently visible. |
| Profile/preferences | Account pages | API get/update methods and local state | **PARTIALLY IMPLEMENTED**; persistence differs by field/panel. | No uniform update timestamp or save confirmation. |
| Incidents | `/incidents` | Static/sample data | **MOCKED / PLACEHOLDER**; no demonstrated account-scoped incident feed. | No reliable event source/timestamp chain. |

### Screens using financial/trading terminology for non-authoritative data

- Marketplace cards show ROI, win rate, drawdown, Sharpe, subscriber count, fee, and pricing model; detail/compare content is static/sample.
- Overview, portfolio, positions and capital screens show balances, allocation, exposure, and P&L using fixtures or sample backend state.
- Execution history, transactions, performance and pool pages show trade/ledger/NAV terminology without source-backed authoritative records.
- Community and tournament pages show P&L, win rate, Sharpe, leaderboard rank, prizes and entries; these are not demonstrated as subscriber account records or settled financial results.
- Market intelligence has some real API-loading paths but also explicitly mock trend and social-sentiment details; values across feed panels may have different freshness.
- Backtesting uses historical simulation language; form fields not all reach the submitted configuration and output is not live account performance.

## 9. Responsive and accessibility assessment

### Responsive source evidence

- Desktop sidebar is hidden below the large-screen breakpoint; a mobile bottom navigation replaces it.
- Mobile nav uses a small subset of pages and a “More” menu; several pages remain indirect.
- Cards and grids use responsive Tailwind columns; marketplace cards shift layout at `sm`/`lg`.
- Some tables are wrapped in horizontal-overflow containers; detailed data can require horizontal scrolling.
- Command palette adapts from a desktop dialog to a mobile bottom-sheet-like presentation.
- Chat drawer becomes full width on small screens.
- Onboarding, regulatory disclosure, marketplace terms and payload panes use bounded-height scroll regions.
- `src/app/globals.css` defines safe-area padding utilities, touch-target utility, and a `prefers-reduced-motion` media rule.

### Accessibility source evidence and limitations

- The project uses Radix/shadcn-style controls for dialogs, tabs, checkboxes, radio groups and selects in many surfaces, providing semantic primitives when composed correctly.
- Signals rows are keyboard-selectable in the inspected UI; command palette supports keyboard navigation through `cmdk`.
- Onboarding disclosure requires scrolling before enabling a risk checkbox, but relies on scroll detection and should be tested for keyboard/screen-reader usability.
- Exchange selection cards in onboarding are clickable-looking `div`s rather than semantic buttons.
- Small all-caps labels, very small text sizes, low-opacity muted text, dense tables and color-coded statuses create readability/contrast risks that require measurement rather than source-only conclusions.
- Not every custom tab/button exposes an explicit accessible name, `aria-*` state, focus indication or semantic role in the inspected snippets.
- Account preference “reduced motion” is not shown as wired to the global CSS OS preference behavior.
- No accessibility audit, screen-reader run, keyboard-only runtime pass, contrast measurement, or mobile/tablet browser rendering was performed.

**Assessment:** Responsive intent is **VERIFIED EXISTING** in source; actual layout quality and accessibility conformance are **NOT VERIFIED**.

## 10. Reusable components and design system

| Component/system | Evidence and observed use |
|---|---|
| Design tokens and typography | `src/app/globals.css`: dark background/surface/elevated palette, semantic colors, fluid typography, Inter and JetBrains Mono; glass/noise treatments, animation utilities, reduced-motion CSS. |
| Shared shell | `LayoutShell`, `AppSidebar`, `Topbar`, `MobileNav`; shared route/navigation architecture. |
| Subscriber context | `SubscriberProvider`, `AccountContextSelector`, account/subscriber types and fixture data in `src/components/subscriber/` and `src/lib/subscriber/`. |
| Status/verification | `status-badges.tsx`, marketplace `VerificationBadge`, `PaperTradeGate`, `ReputationScore`; often present labels without verified data provenance. |
| Cards | `SpotlightCard`, `StatCard`, marketplace cards, signal/external-signal cards; primary surface pattern. |
| Tables and charting | Shared shadcn table primitives, Recharts charts; table implementations vary in filters, overflow, pagination and empty/error behavior. |
| Overlay patterns | Radix dialog, Sheet, drawer, dropdown and command palette; marketplace disclosures and signal details use overlays. |
| Loading/empty/error | Shared `EmptyState`, `ErrorState`, `SkeletonCard`; additional pages use custom skeletons/empty states and do not consistently reuse these components. |
| Notifications | Global toaster exists; many new subscriber controls use inline state or no feedback rather than a consistent toast pattern. |
| External signal panels | Feed, webhook history, provider registry, quarantine queue, webhook setup, ingestion rules, shadow scorecards; reusable but mixed API/mock/error semantics. |
| Settings panels | Separate settings components for exchanges, risk, alerts, security, audit, privacy, compliance; persistence and interaction quality differ by panel. |

The design system is visually coherent in its dark terminal aesthetic, but there is no single reusable financial-data table or data-provenance component that consistently communicates source, timestamp, sample/live status, calculation method, and account context.

## 11. Missing, incomplete, mocked, or unclear functionality

### Not implemented or not established

- `/forgot-password` page, despite a visible auth link.
- Durable subscriber capital deposit, withdrawal, transfer, pool subscribe/redeem, or allocation-edit workflow.
- End-to-end subscription payment/settlement, provisioning, durable activation, idempotency, ledger/audit record, or cancellation/refund policy.
- Exchange-backed order execution, fill reconciliation, position closure confirmation, fee/funding ledger, and resulting balance/position reconciliation.
- Authoritative Subscriber performance calculation with defined TWR/MWR/XIRR method and cash-flow treatment.
- Complete session management, MFA/password update and access-history flows on `/account/security`.
- Consistent role-based route rendering/navigation for Subscriber, Creator, Reviewer and Administrator.
- Uniform route-level empty/error/loading and mutation-success state handling.

### Partial or misleadingly complete

- Two marketplace subscribe paths have different contracts and state effects (AF-002).
- Subscriber account context can silently remain sample-backed after request errors and does not reliably distinguish sample from live.
- Ingestion rule save can present a success-shaped outcome after failure.
- Webhook “test” behavior is a local simulation; fallback data/credentials can look like configured external connectivity.
- Strategy workspace mutations do not consistently show confirmation, error, or final server state.
- Backtesting fields shown to the user are not all included in the submission config.
- Profile/preferences controls mix local state and API calls.
- Verification page mixes subscriber and creator concepts and has incomplete action handling.
- Statement download, strategy subscribe, close-position, tournament join, and payment-related labels exceed the evidence for durable side effects.

## 12. UX friction points and usability risks

1. **Ambiguous home destination:** `/overview`, `/dashboard`, and `/` all occupy “home/dashboard” semantics in UI/navigation.
2. **Split marketplace journey:** listing subscribe, detail, compare, and review do not compose into one clearly evidenced flow.
3. **No clear freshness language:** financial and market values can be sample, fallback, API, or WebSocket data with inconsistent provenance.
4. **Role mismatch:** route presence and navigation make non-subscriber workspaces discoverable without a role-aware boundary.
5. **False completion risk:** local controls and sample API mutations can look like a connection, save, pause, close, or activation succeeded.
6. **Sparse feedback:** several mutation flows lack disabled/pending/error/confirmation states; some errors are swallowed.
7. **Dense terminology:** institutional/HFT language and numerous acronyms (“node”, “handshake”, “regime”, “telemetry”) can obscure plain-language consequences and risk.
8. **Risk disclosure comprehension:** dense uppercase small text in scroll-gated panels is difficult to scan, and the user’s acknowledgement may not equal durable consent evidence.
9. **Navigation asymmetry:** mobile bottom nav reaches only a fraction of Subscriber surfaces; some page routes are not linked from the marketplace grid.
10. **Data-table burden:** narrow-screen users may need horizontal scrolling; no runtime validation of sticky headers, focus order, or row interaction was performed.
11. **Unclear model boundaries:** subscriber profile verification, creator verification, reviewer approval, operational telemetry and personal account data are intermingled in the same route family.
12. **No authoritative statement trust cues:** users cannot tell if a report is final, reconciled, generated, sample, or export-ready from source evidence.

## 13. Technical dependencies and constraints

- Next.js App Router with grouped `(auth)` and `(terminal)` route trees.
- Firebase client authentication and an application session endpoint; role/session source conflicts are detailed in AF-002.
- Two API families coexist: legacy frontend API methods/routes and the newer `/v1/subscriber` client/API.
- Signal monitoring uses REST plus WebSocket (`/ws/signals`); client merges adapted legacy/native records.
- External signals use frontend API handlers, local simulation, sample fallback, and external-provider concepts; actual deployment/provider connectivity is not established.
- Recharts and other visualization/UI dependencies drive chart/table rendering; source alone does not establish data quality.
- Subscriber account context is client-side with localStorage-selected account and sample fixture defaults.
- Several routes/controls depend on route identifiers, but current source evidence does not establish ownership checks for every identifier-driven request.
- Environment variables, gateway/proxy protections, deployed CORS behavior, live provider configuration and production API state were not inspected or inferred.
- No live endpoint, external service, database, credential, or production control plane was touched.

## 14. Product and engineering decision register

These are open questions, not recommendations already approved.

| Decision / question | Owner(s) to resolve | Why it blocks reliable design |
|---|---|---|
| Which marketplace subscription path is the intended product flow, and what is the lifecycle from request to active? | Product, Payments/Engineering | Current Path A and Path B differ in request shape and effect. |
| What does “active”, “pending”, “provisioning”, “paused”, “failed”, and “terminated” mean to a Subscriber? | Product, Operations | UI labels need a real state machine and transition guarantees. |
| When and how is capital allocated, reserved, charged, refunded, or released? | Product, Finance, Payments/Engineering | No capital or ledger workflow is established by current UI/API evidence. |
| Is Marketplace data live, historical, simulated, creator-submitted, or reviewed? Which source and timestamp must be visible? | Product, Marketplace Operations | Strategy metrics and verification badges currently look authoritative without consistent provenance. |
| What is the authoritative source and calculation definition for account equity, available capital, P&L, fees, funding, NAV, TWR and MWR/XIRR? | Finance, Data/Engineering | Needed to design portfolio and reporting without misleading users. |
| Which routes and actions are Subscriber-only, shared, Creator-only, Reviewer-only, or Administrator-only? | Product, Security/Engineering | Existing frontend route access is not role-segmented. |
| Which identity/role source is authoritative across Firebase, session, SQL roles, APIs, and administrator allowlists? | Security/Engineering | AF-002 documented source disagreement and missing API identity evidence. |
| Should `/overview` or `/dashboard` be the Subscriber landing route, and what is the intended completion destination after onboarding? | Product/UX | Duplicate home semantics and onboarding redirect to `/` create ambiguity. |
| Which security controls are in scope: MFA, password update, session list/revocation, login/access history, exchange credential rotation? | Product, Security | Account security route is static in source. |
| What is the expected exchange revocation outcome for active subscriptions/positions? | Product, Operations, Engineering | The UI offers revoke without defining trading/position side effects. |
| What level of proof is required for verification, appeals, regulatory consent and reviewer outcomes? | Product, Compliance, Security | Subscriber and Creator verification are mixed and some controls are inert. |
| Are community/tournament P&L and prize values real user-facing financial claims, and how are they sourced/settled? | Product, Legal/Compliance, Engineering | Current surfaces are not demonstrated as account or settlement data. |
| Which actions require confirmation, idempotency keys, audit trail, and user-visible retry behavior? | Product, Engineering, Operations | Pause, close, revoke, subscribe, and save semantics differ across surfaces. |
| Which responsive and accessibility standard/device matrix is acceptance criteria? | Product/Design, Accessibility | Source-level responsive intent exists; actual behavior has not been validated. |

## 15. Repository evidence and reproducibility

### Baseline

- Branch: `feature/af-ai-initiative`.
- HEAD: `50ca7561281430ac4df9ed58e509d80a2c244998`.
- Worktree was already dirty at inspection and remains dirty; numerous tracked modifications and untracked files include relevant route, component, API, auth and subscriber work.
- Relevant changed/untracked source includes (non-exhaustive): `src/app/(terminal)/...`, `src/app/(auth)/...`, `src/components/layout/...`, `src/components/subscriber/...`, `src/components/external-signals/...`, `src/lib/api.ts`, `src/lib/subscriber/...`, `src/middleware.ts`, `src/app/api/auth/session/route.ts`, and `backend/routes/subscriber_routes.py`.
- AF-002 records the more complete relevant file-state inventory for subscriber API and authorization evidence.
- No clean worktree snapshot, patch series, or source archive was created for this review. HEAD alone does **not** reproduce the inspected implementation because it includes uncommitted and untracked source.
- The report is stored outside the repository so it does not alter source state.

### Evidence references

Core route/layout/navigation:

- `src/app/layout.tsx`
- `src/app/(auth)/layout.tsx`
- `src/app/(terminal)/layout.tsx`
- `src/app/(terminal)/overview/page.tsx`
- `src/components/layout/layout-shell.tsx`
- `src/components/layout/sidebar.tsx`
- `src/components/layout/topbar.tsx`
- `src/components/layout/mobile-nav.tsx`
- `src/components/shared/command-palette.tsx`

Subscriber pages and data:

- `src/app/(auth)/onboarding/page.tsx`
- `src/app/(auth)/participation/setup/page.tsx`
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
- `src/components/subscriber/subscriber-context.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/lib/subscriber/mock-data.ts`
- `src/lib/subscriber/types.ts`
- `src/lib/subscriber/api.ts`

Additional surfaces, styling, and data integrations:

- `src/app/(terminal)/dashboard/page.tsx`
- `src/app/(terminal)/market-intelligence/page.tsx`
- `src/app/(terminal)/backtesting/page.tsx`
- `src/app/(terminal)/community/page.tsx`
- `src/app/(terminal)/academy/page.tsx`
- `src/app/(terminal)/tournaments/page.tsx`
- `src/app/(terminal)/creator/verification/page.tsx`
- `src/app/(terminal)/reviewer/queue/page.tsx`
- `src/components/onboarding/step-exchange.tsx`
- `src/components/onboarding/step-risk.tsx`
- `src/components/onboarding/step-notifications.tsx`
- `src/components/onboarding/step-regulatory-consent.tsx`
- `src/components/marketplace/marketplace-card.tsx`
- `src/components/marketplace/marketplace-disclaimer.tsx`
- `src/components/external-signals/ingestion-rules-panel.tsx`
- `src/components/external-signals/quarantine-queue-panel.tsx`
- `src/components/external-signals/tradingview-webhook-setup.tsx`
- `src/components/external-signals/webhook-history.tsx`
- `src/hooks/signals/use-signals-stream.ts`
- `src/lib/api.ts`
- `src/app/globals.css`

### Existing tests / validation

No tests or builds were run under the read-only instruction. Test files were not exhaustively audited for this UX report. AF-002 found no demonstrated test coverage for subscriber identity isolation, cross-user ownership, financial capital mutation, subscription activation, or the end-to-end transition claims documented there. Runtime appearance, accessibility and provider/deployment behavior remain **NOT VERIFIED**.

## 16. Explicit limitations

- Source inspection only; no UI runtime, browser/device view, screenshot, accessibility scanner, tests, builds, API calls, database reads, or live-system validation.
- This report describes the dirty working tree. Uncommitted/untracked files may differ from the stated HEAD revision or from another environment.
- Route existence and client controls do not prove successful backend operation, role authorization, ownership enforcement, persistence, financial settlement, or production deployment.
- AF-002 provides the detailed API/auth/ownership evidence baseline. This report uses it for cross-references and focuses on the Subscriber-facing surface and journey implications.
- Some UI state and sample data may be loaded from paths that could behave differently under configuration not visible in source.
- No secrets, credential values, private subscriber records, or literal fallback credential values are reproduced.
- All future decisions in Section 14 remain **PROPOSED / RECOMMENDED** for product-owner/engineering review only; no redesign or implementation is authorized by this report.

