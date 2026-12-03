# AF-SUBSCRIBER-UX-004 — Product Decision & UX Contract Closure Report

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UX-003  
**Status:** TARGETED PRODUCT/UX CONTRACT PROPOSAL — OWNER APPROVAL PENDING  
**Execution boundary:** Read-only source inspection  
**Inspected branch / HEAD:** `feature/af-ai-initiative` / `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Inspection date:** 2026-11-27

## Status and decision language

- **VERIFIED IN SOURCE** — directly visible in the dirty working tree.
- **NOT PRESENT IN SOURCE** — not found on the inspected implementation path; does not rule out an external control.
- **NOT VERIFIED** — cannot be established from source inspection alone.
- **PROPOSED / RECOMMENDED** — a product/technical contract proposal, not a current behavior or approved decision.
- **OPEN — DECISION REQUIRED** — the named owner(s) must accept or amend the proposal before it is treated as approved.

AF-UX-003 is accepted as the discovery baseline. This report does not repeat its route-by-route discovery and does not authorize implementation. Every proposed contract below is **pending** unless explicitly marked otherwise; no product owner approval was supplied in this request.

## 1. Executive decision summary

The source establishes several material gaps between the current screen language and the behavior of the handlers. The product needs a single account/role contract, one subscription lifecycle, and a source-of-truth contract before design can describe “active,” “allocated,” “closed,” or “statement” as trusted financial outcomes.

| Decision | Proposed direction | Approval |
|---|---|---|
| D-01 Landing | `/overview` as Subscriber home; `/` remains public marketing; authenticated post-login and onboarding go to `/overview`; `/dashboard` is redirected or repurposed only after a product owner chooses. | **OPEN — DECISION REQUIRED** |
| D-02 Role/navigation | Role-segment routes and actions; separate Subscriber, Creator, Reviewer, and Administrator navigation; APIs enforce role and ownership independently. | **OPEN — DECISION REQUIRED** |
| D-03 Subscription | One flow: marketplace discovery → detail/review → account and amount → versioned disclosures → one idempotent request → explicit payment/reservation/settlement/provisioning states → activation only after backend confirmation. | **OPEN — DECISION REQUIRED** |
| D-04 Lifecycle | Separate request/payment/provisioning/lifecycle/intent states; pause blocks new entries, termination has a defined position-close and capital-release policy. | **OPEN — DECISION REQUIRED** |
| D-05 Financial truth | Reconciled ledger/provider data only for authoritative values; valuation timestamps, methodology, rounding and stale/missing states are visible; sample values never resemble verified account values. | **OPEN — DECISION REQUIRED** |
| D-06 Exchange | Explicit connect/verify/degraded/revoke lifecycle and a written policy for subscriptions, pending orders and open positions on disconnect. | **OPEN — DECISION REQUIRED** |
| D-07 Security/verification | Subscriber account security and identity verification separated from Creator onboarding and Reviewer decisions. | **OPEN — DECISION REQUIRED** |
| D-08 Onboarding | Define mandatory profile/consent completion, optional setup, durable evidence, and return to `/overview`. | **OPEN — DECISION REQUIRED** |
| D-09 Accessibility/mobile | Adopt a device matrix and WCAG 2.2 AA acceptance criteria, then validate in-browser and with assistive technology. | **OPEN — DECISION REQUIRED** |

### Critical source corrections from targeted inspection

1. **Path A does not send the query contract the backend requires.** The marketplace caller sends `{user_id}` in JSON (`src/lib/api.ts:227-232`), while `backend/main.py:4756-4765` requires `user_id` as a query parameter and uses `allocation_pct`. A runtime 422 is a source-based expectation, not a probed result.
2. **Path B presents success beyond what its handler does.** The page labels a successful response “Subscription Provisioned,” “Capital Allocation Committed,” and “Strategy Execution Activated” (`src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:97-101`). The handler mutates sample process state, appends a sample transaction, and returns `lifecycle: ACTIVE` (`backend/routes/subscriber_routes.py:274-319`); it does not demonstrate payment, settlement, provisioning, or execution activation.
3. **Pause, termination, position close, and exchange revoke are not complete operational workflows.** The backend changes in-memory flags/status only (`backend/routes/subscriber_routes.py:321-403`); the UI largely lacks confirmation, failure feedback, retry state, and final settlement/close outcomes.
4. **Statement download is a fixed sample response.** The page links to a constant statement ID (`src/app/(terminal)/statements/page.tsx:7, 23-31`); the handler emits hard-coded sample balances and a generated timestamp without looking up a statement (`backend/routes/subscriber_routes.py:405-418`).
5. **The ingestion-rule UI reports success after errors.** Its catch branch updates a local timestamp and sets `saved=true` (`src/components/external-signals/ingestion-rules-panel.tsx:21-40`). The API route writes to a local JSON store (`src/app/api/frontend/external/[userId]/ingestion-rule/route.ts:12-25`; `src/lib/external-signals-store.ts:95-113`), not a demonstrated durable service.
6. **Current navigation and route gates disagree.** Sidebar uses `/overview` (`src/components/layout/sidebar.tsx:27-45`), mobile Home and command-palette Dashboard use `/` (`src/components/layout/mobile-nav.tsx:15-18`; `src/components/shared/command-palette.tsx:23-33`), and middleware sends authenticated visitors from login/register to `/dashboard` (`src/middleware.ts:92-97`). The middleware enforces session presence, not role (`src/middleware.ts:92-118`).

## 2. Canonical Subscriber information architecture

The following is a **PROPOSED / RECOMMENDED** Subscriber IA. It describes intended placement, not current authorization. Every item remains **OPEN — DECISION REQUIRED** until Product, Security, and Engineering owners confirm role scope.

### Proposed navigation

**Primary desktop navigation**

1. Home — `/overview`
2. Marketplace — `/marketplace`
3. My subscriptions — `/strategies` (rename/reframe only if Product confirms this page is the subscriber’s subscription list; current source does not establish that)
4. Portfolio — `/portfolio`
5. Signals — `/signals`
6. Capital — `/capital`

**Secondary navigation**

- Positions — `/portfolio/positions`
- Executions — `/executions`
- Allocations — `/capital/allocations`
- Performance — `/performance`
- Analytics — `/analytics`
- Transactions — `/transactions`
- Statements — `/statements`
- Incidents — `/incidents`

**Account navigation**

- Exchanges — `/account/exchanges`
- Profile — `/account/profile`
- Security — `/account/security`
- Preferences — `/account/preferences`
- Subscriber verification — currently mixed into `/settings/verification`; separation from Creator verification requires a product decision.
- Settings — `/settings`

**Contextual routes**

- Strategy detail, compare, and subscription review are entered from marketplace results/details; compare and review should retain selected strategy context.
- Position detail is entered from portfolio/positions.
- Strategy workspace is entered from the subscriber’s own active/pending subscription row.
- Marketplace eligibility, billing detail, and versioned risk disclosures belong at the point of subscription confirmation.

**Shared/product-exploration navigation**

- `/market-intelligence`, `/backtesting`, `/community`, `/academy`, `/tournaments`, and research-only signals may be shared or entitlement-gated; they should not appear as Subscriber financial-management destinations until their role and data semantics are approved.

**Do not place in Subscriber navigation**

- `/creator/verification` and `/reviewer/queue` should not appear in the Subscriber menu if Product confirms their Creator-only and Reviewer-only purpose. The current Sidebar shows Creator Portal (`src/components/layout/sidebar.tsx:48-50`); the current Reviewer page exists in the terminal route tree.
- No Administrator page is present in the inspected Subscriber route set. Administrator operations must not be added to subscriber navigation by inference.

## 3. Role-to-route and role-to-action matrix

The following matrix is a proposal for decision-owner review, not an approved permission model.

### Route-by-route proposed role and IA classification

“Current gate” is an evidence description, not an authorization approval. Protected routes currently receive the generic valid-session gate; no role-specific permission follows from that fact.

| Route(s) | Proposed product classification | Proposed placement | Current source fact / decision status |
|---|---|---|---|
| `/` | Public | Public marketing home | Middleware treats marketing home as public. Keep distinct from signed-in Subscriber home. **OPEN — DECISION REQUIRED** |
| `/login`, `/register` | Public | Public auth | Public auth routes. **VERIFIED IN SOURCE** |
| `/forgot-password` | Public | Public auth | Middleware allowlists it, but no page file was found. **NOT IMPLEMENTED; OPEN — DECISION REQUIRED** |
| `/onboarding`, `/participation/setup` | Subscriber-only | Post-registration flow | Session-gated today; completion rules and relationship between these pages are unresolved. **OPEN — DECISION REQUIRED** |
| `/overview` | Subscriber-only | Primary Home | Sidebar destination; proposed canonical home. **OPEN — DECISION REQUIRED** |
| `/dashboard` | Subscriber-only or retired alias | Redirect to `/overview` or repurpose outside Subscriber IA | Middleware redirects authenticated visitors here; route overlaps `/overview`. **OPEN — DECISION REQUIRED** |
| `/marketplace` | Shared read; Subscriber-only subscribe action | Primary navigation | Current route protected by session; marketplace action has no role/ownership contract. **OPEN — DECISION REQUIRED** |
| `/marketplace/[id]`, `/marketplace/compare` | Shared read | Contextual from marketplace | Current pages are available to any valid session and use static/sample data. **OPEN — DECISION REQUIRED** |
| `/marketplace/[id]/subscribe` | Subscriber-only | Contextual confirmation flow | No Subscriber role or caller identity enforced by the `/v1` handler. **OPEN — DECISION REQUIRED** |
| `/strategies`, `/strategies/[subscriptionId]` | Subscriber-only if “My subscriptions”; Creator-only if strategy authoring/management | Primary + contextual workspace | Current page uses legacy strategy API and path naming is ambiguous; subscription workspace is not owner-scoped in the handler. **OPEN — DECISION REQUIRED** |
| `/portfolio`, `/portfolio/positions`, `/portfolio/positions/[id]` | Subscriber-only, account-owner scoped | Primary + secondary + contextual | Current routes have no role gate; position API has no caller ownership check. **OPEN — DECISION REQUIRED** |
| `/signals`, `/signals/evaluate` | Shared read/research; own-account actions Subscriber-only | Primary + contextual | Research and monitoring may be shared; execution capability must be separately entitled and authorized. **OPEN — DECISION REQUIRED** |
| `/external-signals` | Subscriber or Creator account feature, entitlement-gated | Secondary/Settings or contextual | Webhook/rule endpoints accept user IDs in route path; ownership/auth behavior is not established. **OPEN — DECISION REQUIRED** |
| `/executions` | Subscriber-only, account-owner scoped | Secondary | Current page is sample-backed; API caller identity is not established. **OPEN — DECISION REQUIRED** |
| `/capital`, `/capital/allocations`, `/capital/pools/[id]` | Subscriber-only, account-owner scoped | Primary + secondary + contextual | Current values/actions are sample-based; no role/owner-bound finance API contract. **OPEN — DECISION REQUIRED** |
| `/performance`, `/analytics` | Subscriber-only for account returns; shared for platform operations | Secondary | Current analytics source is not proven to be account performance. Separate datasets/views by meaning. **OPEN — DECISION REQUIRED** |
| `/transactions`, `/statements` | Subscriber-only, account-owner scoped | Secondary | Current transaction data and statement response are sample-backed. **OPEN — DECISION REQUIRED** |
| `/incidents` | Shared system incidents; Subscriber-only for account-specific incidents | Secondary | Current page has sample data and no visible acknowledgement action. **OPEN — DECISION REQUIRED** |
| `/account/exchanges` | Subscriber-only, account-owner scoped | Account | Current revoke endpoint has no identity/ownership check. **OPEN — DECISION REQUIRED** |
| `/account/profile`, `/account/security`, `/account/preferences` | Subscriber-only, own account | Account | Current profile/preferences store is module-global; security surface is static. **OPEN — DECISION REQUIRED** |
| `/settings` | Subscriber-only for subscriber settings; shared shell only where appropriate | Account | Tabs include mixed local/API-backed panels. **OPEN — DECISION REQUIRED** |
| `/settings/verification` | Subscriber-only for identity; Creator-only for creator qualification | Account / Creator Portal split | Current page combines role domains; define separate routes/actions and owners. **OPEN — DECISION REQUIRED** |
| `/market-intelligence` | Shared read-only market information | Explore/secondary | Some feeds are illustrative. Role and source labels require decision. **OPEN — DECISION REQUIRED** |
| `/backtesting` | Shared research-only, with data entitlements | Explore/secondary | Current form’s visible fields do not all reach submitted config. **OPEN — DECISION REQUIRED** |
| `/community`, `/academy`, `/tournaments` | Shared or entitlement-gated | Explore/secondary | Identity, financial claims, and participation policies are unresolved. **OPEN — DECISION REQUIRED** |
| `/creator/verification` | Creator-only | Creator Portal, not Subscriber nav | Current route has no frontend role gate. **OPEN — DECISION REQUIRED** |
| `/reviewer/queue` | Marketplace Reviewer-only | Reviewer workspace, not Subscriber nav | Current route has no frontend role gate. **OPEN — DECISION REQUIRED** |
| Administrator UI routes | Administrator-only | Separate admin surface | No Administrator route found in the inspected route set; backend identity policy differs per AF-002. **OPEN — DECISION REQUIRED** |

### Proposed role-to-action matrix

This is the product permission proposal only. The server must make the final access decision; hiding a button or route is not sufficient.

| Action | Subscriber | Creator | Marketplace Reviewer | Administrator | Approval |
|---|---|---|---|---|---|
| Browse public strategy listings and research summaries | Read | Read | Read/review context | Read/oversight | **OPEN — DECISION REQUIRED** |
| Subscribe, allocate own capital, view own subscription | Own account only | Own account only unless separately subscribed | No by default | No by default; audited support path only | **OPEN — DECISION REQUIRED** |
| Pause/resume/terminate own subscription | Own account only | Own account only if subscribed | No | Exceptional support action only, audited | **OPEN — DECISION REQUIRED** |
| View own account, positions, executions, transactions, statements | Own account only | Own account only if subscribed | No private financial access | Scoped support access only under approved policy | **OPEN — DECISION REQUIRED** |
| Close or reduce own position | Only with explicit custody/model policy | Same as Subscriber for own account | No | Controlled emergency authority only if approved | **OPEN — DECISION REQUIRED** |
| Connect/revoke own exchange | Own account only | Own account only if enabled | No | No routine credential visibility; controlled support path | **OPEN — DECISION REQUIRED** |
| Publish/manage own strategies | No | Own creator assets | No | Moderation/support authority | **OPEN — DECISION REQUIRED** |
| Approve/reject marketplace submissions | No | No | Assigned queue only | Oversight/appeal only | **OPEN — DECISION REQUIRED** |
| Manage roles, platform configuration, emergency operations | No | No | No | Administrator only, strongly authenticated and audited | **OPEN — DECISION REQUIRED** |
| Configure external-signal ingestion/auto-execution | Own account only if entitlement and risk consent are active | Own account only if entitlement | Review only | Disable/oversight only | **OPEN — DECISION REQUIRED** |

## 4. Subscriber landing and onboarding destination decision

### D-01 proposed decision

**PROPOSED / RECOMMENDED:** use `/overview` as the canonical Subscriber landing page. Keep `/` as public marketing. After successful login or required onboarding completion, route the Subscriber to `/overview`. Treat `/dashboard` as an alias/legacy route that should either redirect to `/overview` or be repurposed only after its product owner is identified.

### Evidence

- Sidebar labels `/overview` as “Overview” (`src/components/layout/sidebar.tsx:27-30`).
- Mobile navigation labels `/` as “Home” (`src/components/layout/mobile-nav.tsx:15-18`).
- Command palette labels `/` as “Dashboard” (`src/components/shared/command-palette.tsx:23-25`).
- Middleware redirects authenticated login/register visitors to `/dashboard` (`src/middleware.ts:92-97`).
- Onboarding calls `router.push('/')` after its completion handler (`src/app/(auth)/onboarding/page.tsx:54-78`).
- Middleware routes unauthenticated protected pages to login and uses `/dashboard` as its fallback target (`src/middleware.ts:105-113`).

### Onboarding completion contract proposal

**PROPOSED / RECOMMENDED:** onboarding is complete only after required identity/profile fields validate and persist, required disclosure versions are accepted and durably recorded, and the Subscriber’s account participation model is explicitly selected or marked “not set up yet.” Exchange connection should be optional at onboarding unless a product capability specifically requires it; the current exchange step displays cards but does not connect one (`src/components/onboarding/step-exchange.tsx:6-35`).

Persist selection separately from completion status. Suggested categories:

- **Required:** authenticated identity; required profile fields; explicit versioned risk/regulatory acknowledgements; server-confirmed completion record.
- **Optional or deferred:** exchange connection, notification channel preferences, risk preference, participation setup, and tutorial walkthrough—subject to Product/Compliance decision.
- **Do not treat as persisted today:** risk and notification values are local wizard state; disclaimer recording is attempted only for a Firebase UID; its error is logged and the wizard still proceeds to `/` (`src/app/(auth)/onboarding/page.tsx:34-78`).

**Approval status:** **OPEN — DECISION REQUIRED** — Product Owner and Compliance must confirm mandatory fields/consents; Identity/Engineering must confirm durable completion semantics.

## 5. Canonical marketplace subscription journey

### Proposed single journey

**PROPOSED / RECOMMENDED** — no existing path is accepted as canonical.

1. **Discover:** browse a published strategy listing. Distinguish creator-reported, backtested, paper-traded, reviewed, and live subscriber results.
2. **Review:** open strategy detail, inspect methodology, risk, performance period, source/freshness, drawdown, fees, and eligibility.
3. **Disclose:** show versioned risk, fee, custody, cancellation, and execution disclosures. Require explicit acknowledgement; preserve the versions and timestamp with the request.
4. **Select account:** show only accounts owned by the authenticated Subscriber and eligible for this strategy/custody model.
5. **Enter allocation:** proposal is a currency amount in the selected account’s currency, rather than a percentage. Show available and reserved funds from an authoritative service, validated on server. Any percentage/profit-share fee remains a separate pricing term.
6. **Confirm:** show strategy, account, amount/currency, fee model, initial reservation/charge rule, cancellation and open-position policy; require explicit final confirmation.
7. **Create request:** one authoritative, idempotent operation creates a `REQUESTED` subscription request, tied to the authenticated UID and an idempotency key. A request result is not yet an active strategy.
8. **Eligibility/approval:** if the marketplace policy requires review, move to `PENDING_APPROVAL`; otherwise record `APPROVED`. A rejection includes a safe reason and no hidden charge.
9. **Reserve/payment:** apply one atomic, ledger-backed reserve or payment authorization. Product must define whether capital is merely reserved, debited, or paid to a provider. Do not silently equate these.
10. **Settlement:** record authoritative settlement/authorization confirmation. A timeout with unknown payment outcome must reconcile by idempotency reference before retry, not create another charge.
11. **Provision:** grant strategy entitlement and confirm execution/risk configuration. Do not permit entries before provisioning acknowledgement.
12. **Activate:** expose `ACTIVE` only after all required approval, financial, and provisioning events are confirmed. Notify the user with a durable receipt and link to workspace.
13. **Failure/cancel/reversal:** preserve a traceable outcome; release a reservation or execute a policy-defined reversal; show whether a user action is safe to retry. Never present a success state when the authoritative result is unknown.

### Proposed API contract

**PROPOSED / RECOMMENDED; not an approved implementation contract.**

- Canonical resource proposal: `POST /v1/subscriber/subscriptions`.
- Caller identity comes from a verified server-side session/token, never from client-supplied `user_id`.
- Proposed request fields: `strategyId`, `accountId`, `allocationAmount`, `currency`, `acceptedDisclosureVersions`, and an idempotency key (header or request token). The server resolves strategy name/provider/pricing from trusted catalog records rather than trusting display strings.
- Server verifies Subscriber role, account ownership, listing state/eligibility, currency, allocation bounds, disclosure version, account state, and duplicate request.
- Response returns canonical subscription/request ID, initial state `REQUESTED`, server timestamp, and a URL/resource for status. It must not return `ACTIVE` just because the request was syntactically accepted.
- A retry with the same idempotency key returns the original operation outcome; a conflicting payload with the same key is rejected.
- Payment/reservation, settlement and provisioning events are durable and correlated with the subscription ID.
- Whether creation returns HTTP 201 or 202 and whether payment uses a separate endpoint/event service remains an Engineering decision.

### Existing paths: not equivalent

| Capability | Path A: listing CTA | Path B: strategy review |
|---|---|---|
| UI caller | Marketplace `handleFinalizeSubscription` at `src/app/(terminal)/marketplace/page.tsx:94-111` | Review `handleConfirm` at `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:21-37` |
| Client request | `src/lib/api.ts:227-232` sends `{ user_id }` JSON to `/api/strategies/{id}/subscribe` | `src/lib/subscriber/api.ts:31-40` sends strategy/account/allocatedCapital to `/v1/subscriber/subscriptions` |
| Handler | `backend/main.py:4756-4770`; requires `user_id` query and accepts `allocation_pct` query | `backend/routes/subscriber_routes.py:274-319` |
| Source-level caller auth | Legacy client may attach token generally; handler does not declare token dependency | Subscriber API client sends no Firebase Authorization header; handler has no auth dependency (AF-002) |
| Validation | Catalog lookup and `stage_4_verified` eligibility in service; no allocation/owner/capital validation | Sample account ID and amount against sample available balance; no strategy lookup/owner/currency validation |
| State/data | Attempts Supabase `strategy_subscriptions` insert; service stores `allocation_percentage`, status `"active"` | Mutates process-memory account balance/subscription/transaction; returns `ACTIVE` |
| Capital/payment | No capital operation, payment or settlement | Sample `availableCapital` decreases and `allocatedCapital` rises; no real reserve/payment |
| Provisioning/execution | Not present in handler/service | Not present in handler |
| Duplicate protection | No idempotency in traced code | No idempotency in traced code |
| UI success/failure | Path A closes dialog on resolved request without checking `{success:false}` result; rejection shows error and can be retried | Inline error, pending label; success UI claims provision/allocation/activation; no cancel after success |
| Conclusion | **Contradictory/partially overlapping**, not an accepted canonical flow | **Contradictory/partially overlapping**, not an accepted canonical flow |

**Allocation proposal:** use an amount plus explicit currency for initial subscription allocation. This is a product choice, not a source fact. `OPEN — DECISION REQUIRED`: Finance/Product must approve amount-vs-percentage semantics, supported currency, bounds, and fee treatment.

## 6. Subscription lifecycle and state-transition definition

### Proposed lifecycle state model

**PROPOSED / RECOMMENDED:** distinguish the subscription lifecycle from the user’s entry intent and from payment/provisioning sub-states. This avoids treating “paused” as a full financial state or “active” as proof that a trade is running.

| Proposed state | Subscriber meaning | Allowed Subscriber action | Capital/position rule proposal | Notification / authoritative event |
|---|---|---|---|---|
| `REQUESTED` | Request received; eligibility not resolved | Cancel request while no payment/reservation is in flight | No trading; no reserve until accepted reservation step | Receipt with request ID/time; Subscription service |
| `PENDING_APPROVAL` | Awaiting marketplace/eligibility review, if required | Cancel; view status | No entry; no reserve unless policy explicitly shows a hold | Status update; Marketplace Review service |
| `APPROVED` | Eligible to proceed, not yet paid/provisioned | Continue or cancel | No entry; next financial operation must be explicit | Approval notice; Marketplace/Subscription service |
| `REJECTED` | Request declined | View reason; create a new request only after correction | No reserve; release any temporary hold | Final decision notice; Review service |
| `PAYMENT_PENDING` | Payment or internal capital reservation is being authorized | Cancel only if provider confirms safe cancellation; retry must reuse idempotency key | No entry; unknown outcome requires reconciliation | Pending receipt; Payment/Capital service |
| `SETTLED` | Payment/reservation confirmed; strategy not yet available | Request cancellation subject to policy; support escalation | Amount reflected in ledger as reserved/allocated; no entry | Durable settlement/ledger event |
| `PROVISIONING` | Entitlement and execution configuration are being established | Cancel only via explicit safe workflow; no manual duplicate request | No entry until provisioning succeeds | Progress update; Provisioning service |
| `ACTIVE` | Subscription entitlement is ready; entry intent may be enabled | Pause/resume, request termination, view performance | Capital and open positions remain accounted for; no claim of fills without execution source | Activation receipt and timestamp; Subscription/Execution services |
| `PAUSED` | New entries are blocked; existing positions remain monitored | Resume or request termination | Do not automatically close positions or release allocated capital; policy-required risk controls continue | Confirmation with effect on open orders/positions |
| `TERMINATION_REQUESTED` | No new entries; closure work has started | Cancel termination only if policy permits and no irreversible close started | Position policy determines exit; keep capital reserved until reconciled | Request receipt and closure plan |
| `TERMINATING` | Pending orders/positions/settlement are being resolved | View progress; no duplicate terminate action | Continue risk monitoring; release only reconciled residual funds | Progress and exception notices; Execution/Capital services |
| `TERMINATED` | Subscription is closed | Read history; new subscription requires a new request | Final position and ledger reconciliation; release remaining reserve/settle obligations | Final statement/receipt; Subscription + ledger |
| `FAILED` | A step failed; no assertion about payment outcome unless reconciled | Retry only with same operation key when safe; otherwise support/reconciliation | Freeze duplicate financial action until provider/ledger outcome is known | Failure reason, retry-safe flag, incident reference |
| `CANCELLED` | Request cancelled before activation or under cancellation policy | Read receipt; new request if desired | Release unconsumed reserve/refund according to settlement policy; no new entry | Cancellation receipt and ledger reference |

### Proposed transition rules and current evidence

| Transition/control | Current source evidence | Contract proposal and unresolved point |
|---|---|---|
| Create subscription | Path B returns `lifecycle: "ACTIVE"` directly (`backend/routes/subscriber_routes.py:274-319`); Path A writes `"active"` in service (`backend/services/creator_marketplace.py:237-280`). | Accept into `REQUESTED`; activation only after approved financial and provisioning events. `OPEN — DECISION REQUIRED` for approvals/payment model. |
| Pause/resume | `PATCH` accepts `ENABLED` or `PAUSED_BY_SUBSCRIBER`, changes `intent` and `entryPermission` only (`backend/routes/subscriber_routes.py:321-334`). | Pause blocks new entries; decide pending orders, positions, fees and risk monitoring. `OPEN — DECISION REQUIRED`. |
| Termination request | `POST .../terminate` sets `TERMINATION_REQUESTED`, blocks entry, no final close/release (`backend/routes/subscriber_routes.py:336-345`). | `TERMINATING` then `TERMINATED` only after order/position/ledger reconciliation. Define cancelability and residual capital. `OPEN — DECISION REQUIRED`. |
| Position close | Current handler sets a Model A position to `CLOSING`; Model B gets 403; no order/fill call (`backend/routes/subscriber_routes.py:360-370`). | Treat as close request; show pending until venue confirms fills and residual quantity; define Model B exit pathway. `OPEN — DECISION REQUIRED`. |
| Exchange revoke | Handler sets sample connection status `DISCONNECTED` (`backend/routes/subscriber_routes.py:396-403`). | Revoke credentials at provider/secret store, stop new orders immediately, retain monitoring and a policy-defined open-position plan. `OPEN — DECISION REQUIRED`. |

Current code implements only partial sample transitions: `ACTIVE`, `TERMINATION_REQUESTED`, intent `ENABLED`/`PAUSED_BY_SUBSCRIBER`, and position `CLOSING`. The broader state set above is a proposed contract, not implementation evidence.

## 7. Financial data and reporting contract

### Proposed source-of-truth contract

**PROPOSED / RECOMMENDED:** the application should not create a “financially authoritative” label from client fixtures or process memory. The following source hierarchy is a design proposal; the existing repository does not establish these as current sources.

| Measure | Proposed authoritative source / calculation | Required display contract |
|---|---|---|
| Account equity | Reconciled cash ledger plus market value of open positions at an approved valuation mark, net of recognized liabilities | Currency, valuation timestamp, mark source, account, stale/unavailable status |
| Available capital | Settled cash less active order reserves, subscription reserves, holds, and other encumbrances, computed atomically by Capital/Ledger service | Distinguish available vs withdrawable; show as-of time and pending holds |
| Reserved capital | Append-only reservation/authorization ledger keyed to operation and subscription | Show reason, amount/currency, created/released timestamps and owning operation |
| Allocated capital | Ledger/positioned capital assigned to a subscription; not simply a UI sum | Distinguish committed, invested, reserved, and uninvested allocation |
| Realized P&L | Execution fills plus realized fees/funding and currency conversion records | Period, realized definition, fees included/excluded, settlement/venue source |
| Unrealized P&L | Position quantity and approved mark price, with documented FX conversion | Mark timestamp/source and stale marker; never present a missing mark as zero |
| Fees/funding | Separate signed ledger entries from venue/provider plus reconciliation | Fee type, asset/currency, effective and observed timestamps |
| Pool NAV/units | Versioned pool valuation: reconciled net assets / eligible outstanding units; adjustment policy documented | NAV timestamp, valuation methodology, unit precision, stale/estimated indicator |
| Transactions | Append-only financial ledger events; adjustments are separate reversing entries | Stable transaction ID, event/effective/posted timestamps, status, source and link to statement |
| TWR | Time-weighted, geometrically chain-linked returns with external flows isolated at agreed valuation points | Period, flow treatment, gross/net basis, valuation sources |
| MWR/XIRR | Cash-flow-weighted annualized return using dated subscriber cash flows and terminal value | Cash-flow inclusion, date/time basis, annualization and solver failure state |
| Performance/drawdown | Versioned account or strategy time series; drawdown against a defined high-water mark | Clearly label strategy vs subscriber-account result; net/gross and observation window |

### Presentation rules proposed

- Every authoritative value carries **source**, **as-of/valuation timestamp**, **account context**, **currency**, and data-quality state.
- Render `stale`, `delayed`, `estimated`, `unavailable`, or `reconciling` explicitly. Do not substitute zero or a prior value without an age marker.
- Keep calculation precision internally; round only for display according to currency minor units and disclosed unit precision.
- Pending payment/reservation and unsettled fills must be separately visible and must not be double-counted.
- Sample/demo values must be visually and semantically marked as sample/simulation, isolated from production account labels and never exported as an account statement.
- A statement is a dated, versioned artifact produced from reconciled ledger/valuation data, with generation ID, period, valuation timestamp, currency, reconciliation state, and consistent rows matching the transaction history.

### Evidence and open decision

AF-002 reports module-level sample account/balance/subscription/position data; AF-004 verifies the creation handler mutates sample `availableCapital` and `allocatedCapital` (`backend/routes/subscriber_routes.py:9-36, 274-319`). The same backend file emits hard-coded sample statement values (`:405-418`). No current authoritative source for all listed account metrics, return formulas, pool NAV, fee/funding reconciliation, or statements is established by this UI/API path.

**OPEN — DECISION REQUIRED:** Finance/Product must approve accounting definitions and cutoff policy. Data/Trading Engineering must name the actual authoritative source(s), reconciliation owner, and stale thresholds. Compliance must approve statement retention and required disclosures.

## 8. Exchange connection and revocation contract

### Proposed lifecycle

**PROPOSED / RECOMMENDED:** `NOT_CONNECTED → CONNECTING → VERIFYING → CONNECTED`, with failure states `DEGRADED`, `REAUTH_REQUIRED`, and `CONNECTION_FAILED`; revocation transitions `REVOCATION_REQUESTED → REVOKING → REVOKED`. Show provider-verified state separately from locally stored credential state.

### Proposed behavior

- Connect flow declares required permissions before credential submission; read/trade permission only if product-approved; withdrawals disabled by policy.
- Store credentials in a dedicated secret-management service with encryption/key rotation, never return secret values to the UI after initial entry, and redact them from logs.
- Verify credentials and account ownership server-side; show test time, permissions, venue/account label, and health.
- Reconnect or rotate credentials through explicit user action with validation and a clear failure/retry path.
- Revoke must invalidate/remove the provider credential or revoke its scope, return a durable operation ID, and make the UI show `REVOKED` only after authority confirms it.
- On disconnect, block new orders and explain the open-order/position plan. Proposed default: do not automatically liquidate; continue risk/position monitoring and present safe next actions. Whether existing orders are cancelled and whether the system can close positions is a Product/Operations decision.
- Record user, account, provider, action, result, timestamp, and any order/position effects in an audit trail.

### Current source correction

The page calls `subscriberApi.revokeExchange()` and refreshes account context (`src/app/(terminal)/account/exchanges/page.tsx:10-12`). The visible button has no confirmation, pending indicator or error UI; it is disabled only after local status says `DISCONNECTED` (`:31-39`). The subscriber handler only changes the sample object’s `connectionStatus` (`backend/routes/subscriber_routes.py:396-403`). It does not call an exchange provider or revoke a credential. AF-002 found no caller identity/ownership check on this route.

**OPEN — DECISION REQUIRED:** Product/Operations must define effects on pending orders, active subscriptions, and open positions; Security/Engineering must approve credential and audit controls.

## 9. Account security and verification contract

### Proposed Subscriber scope

- **Password:** managed by the identity provider; app provides a verified recovery/change path and clear reauthentication rules.
- **MFA:** enrollment, challenge, recovery codes, lost-device recovery, and policy for high-risk actions.
- **Sessions:** list current/active sessions with device/time metadata; revoke one or all sessions; revocation invalidates server session and identity-provider session as policy allows.
- **Login/access history:** privacy-reviewed, timestamped successful/failed access events and relevant security changes; not an editable client log.
- **Profile verification:** Subscriber KYC/identity workflow, evidence upload, pending/rejected/approved state, reason, resubmission and appeal rules.
- **Consent:** versioned regulatory/risk acknowledgement with exact document version, timestamp and actor; failed persistence blocks completion and is retriable.
- **Creator verification:** separate Creator onboarding and evidence workflow.
- **Reviewer operations:** separate Reviewer queue and decision actions; never embedded as Subscriber verification actions.
- **Administrator operations:** role/user/policy/emergency access is separate from all user settings, audited, and protected by its authoritative backend identity policy.

### Current source correction

`/account/security` is static per AF-003. The Subscriber `profile` and `preferences` handlers use global dictionaries without UID (`backend/routes/subscriber_routes.py:216-230, 420-440`). Onboarding completion logs a disclaimer persistence error but still routes onward (`src/app/(auth)/onboarding/page.tsx:65-78`); it requires all three client checkboxes before submit (`:166-170`), but that alone is not durable consent.

**OPEN — DECISION REQUIRED:** Product, Security and Compliance must agree on MFA, session, verification, appeals, consent retention and access-history requirements. The proposed separation of Subscriber, Creator and Reviewer verification is not approved.

## 10. Mobile navigation and accessibility acceptance criteria

The following are **PROPOSED / RECOMMENDED acceptance criteria**, not a claim that the current app conforms. Desktop sidebar currently lists the Subscriber routes at `src/components/layout/sidebar.tsx:27-45`; mobile nav currently has Home `/`, Alpha, Intel, Assets and a More menu with Analytics/Strategies at `src/components/layout/mobile-nav.tsx:15-23, 53-62`. CSS includes a 44px touch-target utility and OS reduced-motion rule (`src/app/globals.css:99-101, 194-207`), but no runtime accessibility verification was performed.

### Proposed viewport matrix

- Mobile: 320–430 CSS px widths, portrait and landscape, safe-area insets.
- Tablet: 600–1024 CSS px widths, touch and keyboard use.
- Desktop: 1280–1920 CSS px widths, keyboard and screen-reader use.
- Browser zoom: 200% without loss of core controls or page-level horizontal scrolling.
- Validate on current supported Chromium, Firefox, and Safari/WebKit; exact browser/version support remains a product/engineering decision.

### Proposed navigation criteria

- Mobile primary bar: Home, Marketplace, Portfolio, Signals, More; destinations must be role-filtered and preserve active-state/context.
- Every primary workflow reachable in no more than two intentional navigation steps from the appropriate primary/account entry.
- “More” must include all remaining allowed destinations, with clear section grouping and current-page indication.
- Deep links must survive login redirect safely and must not grant access without server authorization.
- `/` must not ambiguously act as both public home and signed-in Subscriber dashboard.
- Navigation labels use product language rather than internal role or “node/handshake” jargon.

### Proposed accessibility criteria

- Target WCAG 2.2 AA for applicable web UI; independent manual and automated verification required.
- Normal text contrast at least 4.5:1; large text at least 3:1; meaningful non-text controls/graphs at least 3:1. Color is never the sole status encoding.
- Full keyboard operation: visible focus, logical order, no traps outside dialogs, Escape closes dismissible overlays, focus returns to opener, and skip-to-content exists.
- Semantic headings, labels, table headers, form errors and status announcements; every icon-only action has an accessible name.
- Controls have at least 44×44 CSS px touch target where practicable; closely spaced actions remain distinguishable.
- Respect OS and account-level reduced-motion choice; no essential information depends on animation.
- Tables on narrow screens either reflow to labeled cards or provide intentional horizontal scrolling with visible context and keyboard access. No clipped action column.
- Dialogs/terms are keyboard and screen-reader usable; scroll-to-enable consent is not the only evidence of reading.
- Charts provide a textual summary/table equivalent, labels, units and period.
- Test error, pending, disabled and success states with keyboard and assistive technology, not only the default page.

**OPEN — DECISION REQUIRED:** Product/Design and Accessibility owners must agree on viewport/browser support and conformance target. These criteria cannot be considered “agreed” from source inspection.

## 11. Targeted interaction evidence corrections

This section corrects high-impact controls, with source-addressable behavior and a proposed interaction contract. Proposed contract behavior is not implemented or approved.

| Control and exact source evidence | Current validation/pending/success/failure/retry/cancel behavior | Proposed contract and gap |
|---|---|---|
| **Marketplace Path A:** `src/app/(terminal)/marketplace/page.tsx:94-115, 239, 256`; `src/lib/api.ts:227-232`; `backend/main.py:4756-4770`; `backend/services/creator_marketplace.py:237-280` | Terms state gates the action (`:115, 239, 256`). Pending is represented by `subscribingId`; errors display and can be dismissed (`:100-111, 222-226`). On any resolved JSON response the dialog closes without inspecting `success`; no receipt/ID is shown. Retry is possible after an error; no post-submit cancel. Request puts `user_id` in body while backend requires query; runtime outcome was not probed. | Do not use this route as canonical. Validate eligibility/account/amount server-side, disable duplicate requests, show request ID and actual state, treat `{success:false}` as failure, and offer safe retry/cancel per authoritative operation. |
| **Marketplace Path B:** `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:15-37, 60-101`; `src/lib/subscriber/api.ts:31-40`; `backend/routes/subscriber_routes.py:274-319` | Allocation defaults to `5000`; input has no visible min/max attributes (`:15, 60-70`). Confirmation requires acknowledgement and not submitting (`:21-24, 87-93`). Pending label and inline failure exist; retry is possible. Account refresh is attempted after response. Success claims provision/committed/activated (`:97-101`). Back link is available before completion; no cancellation or retry after created ID is shown. Backend only checks sample account and numeric amount, then mutates sample capital/subscription/transaction and returns `ACTIVE`; no strategy/account ownership/currency/payment/provision checks. | One idempotent request, server-derived identity and listing terms, validated amount/currency/account, clear `REQUESTED` receipt, then separate truthful payment/reservation/settlement/provisioning/activation states. No active wording until authoritative activation. |
| **Pause/resume:** `src/app/(terminal)/strategies/[subscriptionId]/page.tsx:41-44, 71-85`; `src/lib/subscriber/api.ts:42-45`; backend `backend/routes/subscriber_routes.py:321-334` | Direct async handler; no pending flag, confirmation, catch, retry message, or status disable. On response, local `sub` is replaced. Backend only accepts two intents and changes intent/entry permission/timestamp; no existing-position or pending-order policy. | Confirm effect when material; show pending, accepted/failed and retry-safe state. State explicitly whether only new entries stop and how open orders/positions remain managed. |
| **Termination:** `src/app/(terminal)/strategies/[subscriptionId]/page.tsx:47-49, 86-92`; `src/lib/subscriber/api.ts:47-50`; backend `backend/routes/subscriber_routes.py:336-345` | No confirmation or pending state. Only disabled once lifecycle equals `TERMINATION_REQUESTED`; errors are uncaught. Backend blocks entries and sets request state; no final close, release or transition. | Confirmation summarizes financial and position effects; request has durable ID and progress; cancellation/retry policy is explicit; final state follows reconciled orders/positions/ledger. |
| **Position close:** `src/app/(terminal)/portfolio/positions/[id]/page.tsx:37-40, 62-69`; `src/lib/subscriber/api.ts:53-56`; backend `backend/routes/subscriber_routes.py:360-370` | UI shows only for Model A and non-closed status; disables only at `CLOSING`. No confirmation, pending/error/retry path. Backend changes status to `CLOSING`, with 403 for Model B; no order/fill call or final closure. | Explain order type, estimated risk/fees and possible partial fills; require defined confirmation; return operation ID; pending until venue fill/reconciliation; model-specific supported close path; error and safe retry semantics. |
| **Exchange revoke:** `src/app/(terminal)/account/exchanges/page.tsx:10-12, 31-39`; `src/lib/subscriber/api.ts:64-66`; backend `backend/routes/subscriber_routes.py:396-403` | No confirmation, pending state or catch; calls revoke and then refresh. Button disables only for `DISCONNECTED`. Backend sets sample status only. Refresh failure may not be represented on this page. | Explain open-order/subscription impact before confirm; call provider/secret service; show `REVOCATION_REQUESTED` until verified; if provider outcome is unknown, reconcile before retry; audit and expose recovery steps. |
| **Ingestion-rule save:** `src/components/external-signals/ingestion-rules-panel.tsx:21-40, 67-70`; `src/lib/api.ts:272-282`; `src/app/api/frontend/external/[userId]/ingestion-rule/route.ts:12-25`; `src/lib/external-signals-store.ts:95-113` | Save button shows `Saving...`; successful response updates rule and briefly shows `Rules Saved`. On error, catch changes local `updatedAt` and also shows `Rules Saved`; no error/retry distinction. The Next route updates file-backed store; validation is mostly JavaScript type checks, and user ID comes from URL. | Never success-fallback. Show success only after durable, authorized write confirmation. On failure preserve unsaved edits, show cause, allow retry/discard; distinguish server/local persistence and never imply auto-execution is active until authoritative policy confirms it. |
| **Statement download:** `src/app/(terminal)/statements/page.tsx:7, 23-31`; `src/lib/subscriber/api.ts:68-69`; backend `backend/routes/subscriber_routes.py:405-418` | Direct `<a download>`; no client pending/error/permission/retry UI. Fixed ID `stmt-2026-11`. Handler ignores statement lookup and returns a generated text attachment with hard-coded sample balances and current generation time. | Download only an authorized, owner-scoped, immutable report artifact. Show generation/reconciliation state; missing report is an error, not a sample-shaped success. Include consistent statement ID, period and valuation timestamp. |

### Other visible inert/local-only/fallback controls

- Onboarding exchange “cards” are mapped `div`s, not connection controls (`src/components/onboarding/step-exchange.tsx:14-35`).
- `/strategies` “Subscribe to Strategy” closes the panel without creating a subscription (AF-003, `src/app/(terminal)/strategies/page.tsx`).
- `/account/security` is static; no password/MFA/session mutation is established (AF-003).
- Community “Edit Profile” is visible but has no handler (AF-003, `src/app/(terminal)/community/page.tsx`).
- Some settings panels are local-only or inert; audit content is static (AF-003, `src/app/(terminal)/settings/page.tsx` and `src/components/settings/`).
- Topbar notification examples are sample data and do not establish persistent acknowledgement (AF-003, `src/components/layout/topbar.tsx`).
- External webhook test is local simulation; a fallback credential value exists in source but is not reproduced here (AF-003, `src/components/external-signals/tradingview-webhook-setup.tsx`).

## 12. Unresolved product decisions

Every item below is **OPEN — DECISION REQUIRED**; no decision should be silently inferred from current labels, fixture values, or route placement.

1. Is `/overview` approved as Subscriber Home, and is `/dashboard` an alias, separate persona dashboard, or retired surface?
2. Which of the proposed route classifications are approved for each role? Are signals, market intelligence, external signals, community, academy, backtesting, and tournaments shared or entitlement-gated?
3. Is `/strategies` the Subscriber’s “My subscriptions” page, a Creator strategy-management page, or a mixed/legacy route?
4. Is subscription allocation an amount or percentage? Which account currencies, bounds, pricing models and fees are supported?
5. Is approval/review required before payment/reservation? Who owns the authoritative decision and status?
6. Does capital get authorized, reserved, debited, settled, or paid externally, and at which transition?
7. What is the cancellation/refund/reversal policy before and after settlement/provisioning?
8. What happens to open orders and positions when paused, terminated, or disconnected? Can a user cancel a termination request?
9. Which ledger, exchange/provider, price source, valuation timestamp, reconciliation service and calculation methods are authoritative?
10. What stale/delayed thresholds are acceptable for each balance, mark, NAV and performance screen?
11. Which exchanges, permission scopes, credential store and rotation/revocation mechanics are approved?
12. What are the Subscriber MFA/session history/verification/appeal requirements and retention periods?
13. Which onboarding fields/consents are mandatory, optional, and durable prerequisites for activation?
14. What mobile viewport/browser matrix and accessibility conformance requirements are acceptance criteria?
15. Which action events require user notification, support case, audit record, or duplicate-safe retry?

## 13. Decision owners and approval status

| Decision | Proposed decision | Owner | Rationale | Affected routes/components | Backend/API dependencies | Unresolved risks / assumptions | Approval |
|---|---|---|---|---|---|---|---|
| D-01 | Make `/overview` the Subscriber home; keep `/` public; alias/repurpose `/dashboard` only after deciding its audience. | Product Owner | Current navigation points to three different home destinations. | `/`, `/overview`, `/dashboard`; `sidebar.tsx`, `mobile-nav.tsx`, `command-palette.tsx`, middleware redirects. | Auth redirect/return-target behavior and route canonicalization. | Existing dashboard may serve another persona; redirect semantics and onboarding entry are unapproved. | **OPEN — DECISION REQUIRED** |
| D-02 | Define role-specific routes and actions; enforce on backend as well as navigation. | Product Owner | Current session gate is not a role boundary; Creator/Reviewer routes are present. | All routes in §3; sidebar, mobile nav, settings/verification, marketplace and creator/reviewer pages. | Authoritative identity/role source, per-endpoint ownership checks, admin policy. | Exact shared/entitlement-gated pages and admin capabilities are not established. | **OPEN — DECISION REQUIRED** |
| D-03 | Use one marketplace review/confirmation flow and one idempotent subscription request; propose amount+currency allocation. | Product Owner | Path A and B have different contracts and effects; Path B overstates success. | Marketplace listing/detail/compare/review, subscription workspace, account selector/disclosures. | Authenticated subscription endpoint, eligibility/catalog, account ownership, payment/capital ledger, provisioning, idempotency. | Amount-vs-percent, fee model, review policy, payment/reservation and reversal rules are unknown. | **OPEN — DECISION REQUIRED** |
| D-04 | Separate lifecycle from intent/payment/provisioning; activate only after authoritative completion; define pause/termination/close policy. | Product Owner | Current handlers implement only partial in-memory flags/states. | Subscription workspace, positions/details, execution, capital, notifications. | Durable subscription state machine, order/position service, settlement and ledger events, audit notifications. | Open positions, pending orders, safe retry, cancellation and reserve release need Product/Operations decisions. | **OPEN — DECISION REQUIRED** |
| D-05 | Use reconciled ledger/venue/valuation sources and explicit formula/freshness contract; never display mocks as authoritative. | Finance/Accounting Owner | Current balances, statements and returns are sample-backed or unverified. | Overview, portfolio, capital, performance, analytics, transactions, statements, pool detail. | Ledger, market marks/FX, execution/funding fees, NAV service, immutable statement generation. | Formula, timing, cutoff, staleness, rounding and reconciliation tolerance are unknown. | **OPEN — DECISION REQUIRED** |
| D-06 | Define verified exchange connection/revocation lifecycle and a safe policy for pending orders/open positions on disconnect. | Security/Trading Operations Owner | Current revoke changes a sample status only; UI says more than the handler does. | `/account/exchanges`, subscription workspace, portfolio/positions, alerts. | Secret manager, provider credential API, connection health, order/risk controls, audit trail. | Supported exchanges/scopes, reauthorization, order cancellation and liquidation policy unknown. | **OPEN — DECISION REQUIRED** |
| D-07 | Separate Subscriber password/MFA/session/KYC from Creator qualification and Reviewer decisioning. | Security/Identity Owner | Security page is static; profile/preferences are shared module dictionaries; verification combines roles. | `/account/security`, `/account/profile`, `/account/preferences`, `/settings/verification`, Creator and Reviewer surfaces. | Identity provider, session revocation, KYC/evidence provider, role claims/DB, consent/audit persistence. | MFA policy, recovery, evidence retention, appeal workflow and support access are unknown. | **OPEN — DECISION REQUIRED** |
| D-08 | Require durable profile/consent completion before routing to `/overview`; make nonessential setup deferrable. | Product Owner | Current wizard is local for many values and routes to `/`; disclaimer persistence failure is logged but not blocking. | Registration, onboarding steps, participation setup, account verification, `/overview`. | Profile save, consent version/event store, onboarding completion endpoint and auth redirect. | Mandatory legal consent, account model selection, exchange setup and retry behavior need Compliance/Product decisions. | **OPEN — DECISION REQUIRED** |
| D-09 | Adopt WCAG 2.2 AA and explicit mobile/tablet/browser acceptance tests; provide role-filtered five-item mobile primary nav plus More. | Design/Accessibility Owner | CSS/component primitives do not demonstrate conformance; mobile currently omits key routes. | MobileNav, Sidebar, dialogs/tables/charts/forms across subscriber routes. | Responsive design system, keyboard semantics, focus/status announcements and automated/manual QA. | Supported browser matrix, small-screen table pattern, accessible consent interaction and reduced-motion preference semantics remain open. | **OPEN — DECISION REQUIRED** |

**Approval record:** none supplied in this request. All entries remain proposals, not approved decisions.

## 14. Repository/source baseline and reproducibility

### Baseline facts

- Repository: `GeoAziz/Alphaforge`.
- Branch: `feature/af-ai-initiative`.
- HEAD: `50ca7561281430ac4df9ed58e509d80a2c244998`.
- Worktree was already dirty and remains dirty. No reset, stash, cleanup, source edit, test, build, endpoint call or deployment was performed for AF-004.
- AF-003 report exists outside the repository. This report is also stored outside the repository.
- HEAD alone does not reproduce the source evidence because relevant files are modified/untracked.

### Focused Git-status inventory required to reproduce the examined Subscriber/UX slice

The following list is the relevant-path inventory from `git status --short --untracked-files=all`; it is not the complete repository status. Exact bytes of these working-tree changes were not archived in AF-004.

**Tracked modified paths relevant to these decisions**

- `backend/firebase_config.py`
- `backend/main.py`
- `src/app/(auth)/login/page.tsx`
- `src/app/(auth)/register/page.tsx`
- `src/app/(terminal)/external-signals/page.tsx`
- `src/app/(terminal)/layout.tsx`
- `src/app/(terminal)/market-intelligence/page.tsx`
- `src/app/(terminal)/portfolio/page.tsx`
- `src/app/(terminal)/signals/page.tsx`
- `src/app/api/auth/session/route.ts`
- `src/components/external-signals/external-signal-card.tsx`
- `src/components/external-signals/ingestion-rules-panel.tsx`
- `src/components/external-signals/tradingview-webhook-setup.tsx`
- `src/components/external-signals/webhook-history.tsx`
- `src/components/layout/sidebar.tsx`
- `src/components/layout/topbar.tsx`
- `src/lib/api.ts`
- `src/lib/types.ts`
- `src/middleware.ts`

**Untracked paths relevant to these decisions**

- `backend/database/migrations/001_strategies_architecture.sql`
- `backend/database/migrations/002_route_hardening_rls.sql`
- `backend/routes/subscriber_routes.py`
- `src/app/(auth)/participation/setup/page.tsx`
- `src/app/(terminal)/account/exchanges/page.tsx`
- `src/app/(terminal)/account/preferences/page.tsx`
- `src/app/(terminal)/account/profile/page.tsx`
- `src/app/(terminal)/account/security/page.tsx`
- `src/app/(terminal)/capital/allocations/page.tsx`
- `src/app/(terminal)/capital/page.tsx`
- `src/app/(terminal)/capital/pools/[id]/page.tsx`
- `src/app/(terminal)/executions/page.tsx`
- `src/app/(terminal)/incidents/page.tsx`
- `src/app/(terminal)/marketplace/[id]/page.tsx`
- `src/app/(terminal)/marketplace/[id]/subscribe/page.tsx`
- `src/app/(terminal)/marketplace/compare/page.tsx`
- `src/app/(terminal)/overview/page.tsx`
- `src/app/(terminal)/performance/page.tsx`
- `src/app/(terminal)/portfolio/positions/[id]/page.tsx`
- `src/app/(terminal)/portfolio/positions/page.tsx`
- `src/app/(terminal)/reviewer/queue/page.tsx`
- `src/app/(terminal)/signals/evaluate/page.tsx`
- `src/app/(terminal)/statements/page.tsx`
- `src/app/(terminal)/strategies/[subscriptionId]/page.tsx`
- `src/app/(terminal)/transactions/page.tsx`
- `src/app/api/frontend/external/[userId]/ingestion-rule/route.ts`
- `src/app/api/frontend/external/[userId]/signals/route.ts`
- `src/app/api/frontend/external/[userId]/webhook-events/route.ts`
- `src/app/api/frontend/external/[userId]/webhook-secret/route.ts`
- `src/app/api/frontend/external/providers/route.ts`
- `src/app/api/frontend/external/quarantine/[eventId]/resolve/route.ts`
- `src/app/api/frontend/external/quarantine/route.ts`
- `src/app/api/frontend/external/shadow-telemetry/route.ts`
- `src/app/api/signals/evaluate/route.ts`
- `src/app/api/webhooks/tradingview/route.ts`
- `src/components/external-signals/provider-registry-panel.tsx`
- `src/components/external-signals/quarantine-queue-panel.tsx`
- `src/components/external-signals/shadow-scorecards-panel.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/components/subscriber/status-badges.tsx`
- `src/components/subscriber/subscriber-context.tsx`
- `src/hooks/signals/use-signal-freshness.ts`
- `src/hooks/signals/use-signals-stream.ts`
- `src/lib/auth/session.ts`
- `src/lib/external-signals-store.ts`
- `src/lib/subscriber/api.ts`
- `src/lib/subscriber/mock-data.ts`
- `src/lib/subscriber/types.ts`

### Reproducibility limitation

This exact source slice cannot be reconstructed from HEAD plus the path list alone: tracked diffs and the contents of untracked files are required. No patch/archive or hash manifest was created, in keeping with the read-only, no-worktree-change boundary. The full Git status also contains unrelated research artifacts and data; they were not included in the targeted source review. No clean designated revision for design sign-off is available from this inspection.

### Explicit limitations

- Source-only inspection. No browser, screenshot, live API, external service, database, test, build, deployment, or production state was accessed.
- Recommendations in Sections 2–10 are proposals only. No roles, money movement, cancellation policy, accounting method, security scope, accessibility standard, or route disposition is approved by this report.
- State names and API shapes are proposed contracts, not existing implementations.
- Current subscriber API behavior is summarized from AF-002 and rechecked for the high-impact handlers cited above; AF-002 contains the full endpoint inventory.
- External identity, gateway, provider, settlement, KMS/secret-store, exchange and financial-ledger behavior may exist outside the inspected source; it remains **NOT VERIFIED**.
- No credentials, literal webhook fallback values, private subscriber records, or secret values are included.
- Implementation remains unauthorized. Product owners must approve relevant contracts, and implementation authority must be separately granted before code changes.

