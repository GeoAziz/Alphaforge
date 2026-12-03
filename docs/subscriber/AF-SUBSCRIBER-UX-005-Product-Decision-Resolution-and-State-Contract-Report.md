# AF-SUBSCRIBER-UX-005 — Product Decision Resolution & State Contract Report

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UX-004  
**Status:** DECISION RECORD — OWNER APPROVAL REQUIRED  
**Execution boundary:** Read-only review and product-contract specification  
**Implementation authority:** Not granted  
**Date:** 2026-11-27

## 1. Executive decision summary

No explicit owner response was provided in the AF-005 request. Therefore no decision is **APPROVED**, **APPROVED WITH CONDITIONS**, **AMENDED**, or **REJECTED**. D-01 through D-15 are recorded as **OPEN — DECISION REQUIRED** unless a later owner record supplies an exact approved wording.

Source evidence establishes that the implementation is materially earlier than the proposed Subscriber contract:

- The Next middleware gates with a valid session only; it does not enforce Subscriber, Creator, Reviewer or Administrator role boundaries (`src/middleware.ts:92-118`).
- Subscriber `/v1/subscriber` handlers have no caller UID, role or ownership check and use process-global sample state (AF-002; `backend/routes/subscriber_routes.py:6, 256-440`).
- The two subscription paths are different and neither establishes the complete approval/payment/reservation/settlement/provisioning lifecycle. Path A sends JSON `{ user_id }` while its handler requires `user_id` and `allocation_pct` query parameters (`src/lib/api.ts:227-232`; `backend/main.py:4756-4770`). Path B returns `ACTIVE` after only sample-state mutation (`src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:97-101`; `backend/routes/subscriber_routes.py:274-319`).
- Pause changes intent/entry permission; termination changes a flag; position close changes sample status; exchange revoke changes sample connection status. None establishes the complete financial or operational state machine (`backend/routes/subscriber_routes.py:321-403`).
- Statement download returns fixed sample balances; it does not look up a statement or reconcile a ledger (`backend/routes/subscriber_routes.py:405-418`; `src/app/(terminal)/statements/page.tsx:7, 23-31`).
- Onboarding exchanges are display cards, not connections. Several security and verification controls are static or local-only (AF-003).

The normalized contract below is design-ready only as a proposal. It does not replace owner approval and must not be implemented as approved product policy.

## 2. Decision approval register

| ID | Proposed default | Required owner | Required approvers | Status | Approved wording / evidence |
|---|---|---|---|---|---|
| D-01 | `/` public; `/overview` canonical Subscriber home; `/dashboard` redirects or becomes a separate persona surface. | Product Owner | Design, Engineering | **OPEN — DECISION REQUIRED** | No owner response or approval record. |
| D-02 | Dedicated role navigation; backend independently enforces identity, role, ownership, entitlement and assignment. | Product Owner | Security/Identity, Engineering | **OPEN — DECISION REQUIRED** | No owner response or approval record. |
| D-03 | `/strategies` and `/strategies/[subscriptionId]` are Subscriber subscription routes; Creator management is separate. | Product Owner | Engineering | **OPEN — DECISION REQUIRED** | No owner response or approval record. |
| D-04 | Resolve fixed commitment, percentage or hybrid allocation economics. | Product and Finance/Accounting Owners | Trading Operations | **OPEN — DECISION REQUIRED** | No allocation model or numerical examples approved. |
| D-05 | Approve the request, review, reservation, settlement, provisioning and activation sequence. | Product and Finance | Engineering, Compliance, Trading Operations | **OPEN — DECISION REQUIRED** | No payment/reservation/settlement policy approved. |
| D-06 | Normalize lifecycle, approval, financial, provisioning, execution intent and operational health dimensions. | Product, Engineering, Finance and Trading Operations | — | **OPEN — DECISION REQUIRED** | Proposed dimensions only; no owner approval. |
| D-07 | Pause blocks new entries and preserves open-position/capital policies until separately approved. | Product and Trading Operations | — | **OPEN — DECISION REQUIRED** | No pending-entry, protective-order or risk-control policy approved. |
| D-08 | Termination is controlled closure from request through reconciliation and residual-capital release. | Product and Trading Operations | Finance, Engineering | **OPEN — DECISION REQUIRED** | No closure, cancellation or unavailable-exchange policy approved. |
| D-09 | Position closure is `OPEN -> CLOSE_REQUESTED -> CLOSING -> PARTIALLY_CLOSED -> CLOSED`. | Trading Operations | Product, Engineering | **OPEN — DECISION REQUIRED** | No order type, fill or final-reconciliation policy approved. |
| D-10 | Name authoritative sources and quality/cutoff rules for all financial measures. | Finance/Accounting and Engineering | Product, Compliance | **OPEN — DECISION REQUIRED** | No source-of-truth owner or reconciliation contract approved. |
| D-11 | Approve gross/net, TWR, MWR/XIRR, drawdown and performance-period definitions. | Finance/Accounting and Data Engineering | Product, Compliance | **OPEN — DECISION REQUIRED** | No performance methodology approved. |
| D-12 | Approve exchange connection, disconnection and revocation state/lifecycle and safety policy. | Security and Trading Operations | Product, Engineering | **OPEN — DECISION REQUIRED** | No exchange list, credential policy or open-position policy approved. |
| D-13 | Approve password, MFA, session, lock and support-security contracts. | Security/Identity | Product, Engineering | **OPEN — DECISION REQUIRED** | No security scope approved. |
| D-14 | Separate Subscriber verification/consent from Creator, Reviewer and Administrator workflows. | Security/Identity and Compliance | Product, Engineering | **OPEN — DECISION REQUIRED** | No verification or retention policy approved. |
| D-15 | Approve viewport, navigation, WCAG 2.2 AA and testing criteria. | Design/Accessibility and Product | Engineering | **OPEN — DECISION REQUIRED** | No browser/device/accessibility acceptance approved. |

## 3. Canonical Subscriber landing and route decisions

### D-01 — Canonical Subscriber home

**Decision statement:** What is the public, authenticated and onboarding return destination?

**Proposed default:** `/` public; `/overview` Subscriber home; `/dashboard` redirects to `/overview` unless assigned a separate persona; login/onboarding deep links return to `/overview` after authorization.

**Owner:** Product Owner.  
**Status:** **OPEN — DECISION REQUIRED**

**Source evidence:** sidebar uses `/overview` (`src/components/layout/sidebar.tsx:27-45`); mobile and command palette use `/` (`src/components/layout/mobile-nav.tsx:15-18`; `src/components/shared/command-palette.tsx:23-33`); middleware redirects authenticated login/register users to `/dashboard` (`src/middleware.ts:92-97`); onboarding redirects to `/` (`src/app/(auth)/onboarding/page.tsx:54-78`).

**Rationale:** one canonical home avoids ambiguous navigation and post-auth return behavior.  
**Affected surfaces:** `/`, `/login`, `/register`, `/onboarding`, `/overview`, `/dashboard`, middleware and all navigation components.  
**Dependencies:** D-02 role boundaries and D-08 onboarding completion.  
**Residual risk:** `/dashboard` may contain persona-specific code and `/overview` may not satisfy the same widget set.

### Route disposition proposals

| Route/group | Proposed status | Approval |
|---|---|---|
| `/` | Public marketing, never signed-in Subscriber home | **OPEN — DECISION REQUIRED** |
| `/login`, `/register` | Public auth | **OPEN — DECISION REQUIRED** |
| `/onboarding`, `/participation/setup` | Subscriber-only post-registration flow | **OPEN — DECISION REQUIRED** |
| `/overview` | Canonical Subscriber home | **OPEN — DECISION REQUIRED** |
| `/dashboard` | Redirect alias or separately assigned persona route | **OPEN — DECISION REQUIRED** |
| `/marketplace*`, `/strategies*`, `/portfolio*`, `/signals*`, `/capital*`, `/performance*`, `/analytics*`, `/transactions*`, `/statements*`, `/incidents*`, `/account*`, `/settings*` | Subscriber-owned or shared route with server authorization; exact role matrix below | **OPEN — DECISION REQUIRED** |
| `/creator/verification` | Creator-only, not Subscriber navigation | **OPEN — DECISION REQUIRED** |
| `/reviewer/queue` | Marketplace Reviewer-only | **OPEN — DECISION REQUIRED** |
| Administrator routes | Separate Administrator surface | **OPEN — DECISION REQUIRED** |

## 4. Final role-to-route matrix

No role matrix is approved. The table records the proposed classification and the current source boundary only.

| Route or route family | Subscriber | Creator | Marketplace Reviewer | Administrator | Public | Current source evidence |
|---|---|---|---|---|---|---|
| `/`, `/login`, `/register` | Allowed | Allowed | Allowed | Allowed | Public | Public/auth middleware classification |
| `/onboarding`, `/participation/setup` | Proposed own-account flow | Shared if role changes platform? | Not approved | Controlled support route | No | Session-gated only |
| `/overview`, `/dashboard` | Proposed `/overview` Subscriber home | Not approved in Subscriber nav | Not approved | Not approved in Subscriber nav | No | Generic session gate |
| `/marketplace`, `/marketplace/[id]`, `/marketplace/compare` | Browse + own-account subscription | Browse; own strategy separately | Browse/review context if granted | Oversight/support only | Read-only public? | Generic terminal/session gate |
| `/marketplace/[id]/subscribe` | Own-account action | Own account if separately subscribed | No | Exceptional only | No | Generic route; backend lacks ownership |
| `/strategies`, `/strategies/[subscriptionId]` | Own subscriptions, proposed | Own authored strategies separately | No private subscriptions | Exceptional support | No | Current workspace URL is subscription-ID based |
| `/portfolio*`, `/executions`, `/capital*`, `/performance*`, `/transactions*`, `/statements*`, `/incidents*` | Own account only | Own account only if subscribed or authoring; no inherited access | No private financial access | Scoped, audited support only | No | Generic valid-session gate |
| `/signals`, `/signals/evaluate` | Own account/research where entitled | Shared research plus own Creator data | Review context | Oversight | Possibly public read-only portions | Generic terminal/session gate |
| `/external-signals` | Own account/rule scope | Own account if entitled | No by default | Scoped support/disable | No | User-ID route/store behavior is not owner-bound |
| `/account/profile`, `/account/security`, `/account/preferences` | Own account | Own account | Own account | No routine access | No | Shared/global backend profile in source |
| `/settings`, `/settings/verification` | Subscriber settings/identity | Separate Creator qualification | Reviewer workspace separate | Separate admin settings | No | Mixed verification concepts |
| `/creator/verification` | No | Own creator qualification | No | Oversight/appeal | No | Frontend has no role gate |
| `/reviewer/queue` | No | No | Assigned queue only | Oversight/appeal | No | Frontend has no role gate |
| Administrator routes not found | No | No | No | Administrator-only | No | No routed admin UI found in terminal inventory |

**Final role-route decision:** **OPEN — DECISION REQUIRED**

## 5. Final role-to-action matrix

| Action | Subscriber | Creator | Marketplace Reviewer | Administrator | Proposed/approved status |
|---|---|---|---|---|---|
| Browse public/research listings | Allow if entitled | Allow | Allow context | Oversight | Proposed; OPEN |
| Create own subscription | Own account only | Own account only if subscriber | No | No except approved support | Proposed; OPEN |
| Pause/resume own subscription | Own account only | Own account if subscribed | No | Emergency support only | Proposed; OPEN |
| Terminate own subscription | Own account only | Own account if subscribed | No | Controlled support only | Proposed; OPEN |
| Close own position | Custody/model-approved own account | Own account only | No | Controlled emergency support | Proposed; OPEN |
| Revoke own exchange | Own account only | Own account only | No | No credential display; controlled support | Proposed; OPEN |
| View own financial records | Own account only | Own account only if subscriber | No private access | Audited support path | Proposed; OPEN |
| Publish/manage strategies | No | Own Creator assets | No | Moderation/support | Proposed; OPEN |
| Review marketplace submission | No | No | Assigned queue | Oversight/appeal | Proposed; OPEN |
| Assign roles/change platform policy | No | No | No | Administrator only | Proposed; OPEN |
| Configure external-signal rules | Own account with entitlement/consent | Own account if entitled | No, except review context | Oversight/disable | Proposed; OPEN |

**Final role-action decision:** **OPEN — DECISION REQUIRED**

## 6. Subscription economics and allocation decision

### D-04 — Allocation model

**Decision statement:** What economic commitment is made by each allocation input?

**Viable models from the request:**

| Model | Economic meaning | Required policy |
|---|---|---|
| A. Fixed commitment | Currency amount committed to the strategy | Base capital, deployable/uninvested status, minimum/maximum, shortfall and change behavior |
| B. Percentage allocation | Percentage of eligible account capital assigned | Eligibility base, account changes, rebalance/conflict behavior and upper/lower limits |
| C. Hybrid | Percentage capped by a currency amount | Both percentage and cap semantics, effective allocation, FX and reallocation behavior |

**Proposed default:** Fixed amount + currency for initial input, with no percentage or fixed commitment interpreted without explicit confirmation. This remains **PROPOSED / RECOMMENDED**, not approved.

**Required owner:** Product Owner and Finance/Accounting.  
**Required approver:** Trading Operations.  
**Status:** **OPEN — DECISION REQUIRED**

**Numerical policy examples must be owner-approved before UI copy is final:**

- KES 100,000 available, KES 20,000 fixed request.
- KES 100,000 available, 20% authorization.
- KES 15,000 available, existing KES 20,000 commitment.

For each scenario, the owner must state whether to reserve, reject, partially fulfill, rebalance or preserve the existing commitment.

**Affected surfaces:** `/marketplace/[id]/subscribe`, account selector, allocation input, subscription detail/workspace, capital/allocations.  
**Dependencies:** D-05, D-10, D-11, exchange/settlement policy.  
**Risks:** UI and ledger could disagree if eligible capital, equity and available cash are not defined consistently.

**Model notes:** Current Page B uses a numeric `allocatedCapital` and checks only against sample `availableCapital` (`src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:15, 64-70`; `backend/routes/subscriber_routes.py:237, 274-319`). This is sample behavior, not an approved economic model.

## 7. Subscription request/payment/reservation sequence

### D-05 — Approval, reservation and settlement sequence

**Decision statement:** The precise sequence and authority for every financial/provisioning stage.

**Proposed sequence:** Discover -> request -> eligibility -> optional approval -> explicit reserve/payment -> settlement -> provisioning -> activation.

**Proposed default financial outcome matrix:**

| Event | Proposed outcome | Cancel/reversal rule |
|---|---|---|
| Eligibility fails | Lifecycle `FAILED` or `CANCELLED`; no financial state | No charge/reserve |
| Review pending | Approval `PENDING`; lifecycle `REQUESTED` | Cancel if policy allows |
| Review rejected | Approval `REJECTED`; lifecycle `CANCELLED` | Release all holds |
| Reservation succeeds | Financial `RESERVED`; lifecycle remains not active | Reversal only by approved policy |
| Settlement succeeds | Financial `SETTLED`; provision separately required | Refund/reversal policy required |
| Provision succeeds | Provisioning `PROVISIONED`; execution intent may become enabled | No implicit payment reversal |
| Provision fails after settlement | Financial remains `SETTLED`/`REVERSAL_PENDING`; provisioning `FAILED` | Owner decides whether to retain, refund or reverse |
| Payment timeout | Financial `PENDING`; lifecycle `REQUESTED`/unknown | Reconcile before retry; same idempotency key |
| Unknown provider result | Financial `PENDING`, reconciliation required | Do not create duplicate charges |

**Owner:** Product and Finance.  
**Approvers:** Engineering, Compliance and Trading Operations.  
**Status:** **OPEN — DECISION REQUIRED**

**Source evidence:** both current paths omit a complete sequence. Path A inserts a Supabase subscription record but does not reserve capital/payment/provision (`backend/services/creator_marketplace.py:237-280`). Path B subtracts sample available capital and appends a sample transaction but does not settle or provision (`backend/routes/subscriber_routes.py:274-319`).

No `ACTIVE` label may be used as proof of request success, reservation, settlement or provisioning.

## 8. Normalized state dimensions

### D-06 — Independent state contract

**Approved dimension model:** not approved. The following is proposed and must be mapped to durable events and persistence.

| Dimension | Proposed states | Meaning | Owner |
|---|---|---|---|
| Subscription lifecycle | `REQUESTED`, `ACTIVE`, `TERMINATION_REQUESTED`, `TERMINATING`, `TERMINATED`, `CANCELLED`, `FAILED` | Overall subscription relationship | Subscription/Platform service |
| Approval | `NOT_REQUIRED`, `PENDING`, `APPROVED`, `REJECTED` | Eligibility/review result | Marketplace Review/Eligibility service |
| Financial operation | `NOT_STARTED`, `PENDING`, `RESERVED`, `SETTLED`, `FAILED`, `REVERSAL_PENDING`, `REVERSED` | Payment/reservation/settlement result | Capital/Payment/Ledger service |
| Provisioning | `NOT_STARTED`, `PENDING`, `PROVISIONED`, `FAILED` | Entitlement/configuration outcome | Provisioning/Trading service |
| Execution intent | `ENABLED`, `PAUSED` | Subscriber-desired entry permission | Subscription/Subscriber intent service |
| Operational health | `HEALTHY`, `DEGRADED`, `BLOCKED` | Actual operational availability | Execution/Exchange monitoring |

These states are **PROPOSED / RECOMMENDED**. Additional states may be required. `FAILED` must always carry an operation-specific failure code.

**Required invariants:**

- A failed payment is not a failed provisioning event.
- A provisioning failure after settlement does not erase the financial event.
- `PAUSED` does not imply capital release.
- `ACTIVE` does not imply execution health.
- `TERMINATED` cannot precede final position, order and financial reconciliation.
- Each transition has a durable event, actor/service, precondition, idempotency key and recovery rule.

**Status:** **OPEN — DECISION REQUIRED**

## 9. State transition matrix

The following transition contract is proposed. Initial state and authority remain owner decisions.

| Dimension | Initial | Allowed next states | Forbidden/guarded transitions | Trigger authority | Evidence | Cancel/retry |
|---|---|---|---|---|---|---|
| Subscription | `REQUESTED` | Approval or cancellation/failed | `ACTIVE` before approval/financial/provisioning gates if required | Subscription service / approved event | Request ID, idempotency key, durable event | Cancel while policy permits; retry original request by key |
| Approval | `NOT_REQUIRED` or `PENDING` | `APPROVED`, `REJECTED`, cancelled | Direct approve/reject without assignment or eligibility evidence | Eligibility service / Marketplace Reviewer | Reviewer assignment, decision and timestamp | User cancellation until policy cutoff |
| Financial | `NOT_STARTED` | `PENDING`, `FAILED`, `RESERVED`, `SETTLED` | `SETTLED` without a reconciled event | Payment/Capital/Ledger service | Provider/ledger transaction ID | Reconcile unknown outcomes; refund/reverse under policy |
| Provisioning | `NOT_STARTED` | `PENDING`, `PROVISIONED`, `FAILED` | `PROVISIONED` from sample UI state | Provisioning service | Entitlement/configuration record | Retry provision with same subscription ID |
| Execution intent | `ENABLED` | `PAUSED`; resume to `ENABLED` | Release capital or close positions solely through intent change | Subscriber | Audit event with old/new intent | Immediate per approved policy |
| Operational health | `HEALTHY` | `DEGRADED`, `BLOCKED`, `HEALTHY` | Mark healthy solely from UI transport/retry | Health monitor/Trading service | Dependency health, timestamp, reason | Recovery confirmation required |

`FAILED` must include `failedDimension`, operation code and whether financial reconciliation is complete.

## 10. Scenario validation results

The scenarios below define only the proposed coherent UX outcomes. They are not approved product decisions.

### Scenario A — Normal activation

**Proposed dimensions:** Subscription `REQUESTED` -> `ACTIVE`; Approval `APPROVED` or `NOT_REQUIRED`; Financial `RESERVED` -> `SETTLED`; Provisioning `PROVISIONED`; Execution intent `ENABLED`; Health `HEALTHY`.

**Required UI:** request confirmation, reservation/settlement evidence, activation receipt and workspace link.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario B — Payment timeout

**Proposed dimensions:** Subscription `REQUESTED`; Approval resolved independently; Financial `PENDING/RECONCILIATION_REQUIRED`; Provisioning `NOT_STARTED`; Intent `PAUSED`; Health `HEALTHY/DEGRADED` only from operational evidence.

**Retry:** same idempotency key; refresh provider/ledger outcome before retrying. Do not add a second charge.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario C — Settlement succeeds, provisioning fails

**Proposed dimensions:** Subscription `FAILED` or dedicated lifecycle event while financial remains `SETTLED`; Provisioning `FAILED`; Intent `PAUSED`; no active execution.

**UI:** clearly state that settlement succeeded and provision failed, show reconciliation/refund/resolution action.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario D — Pause with open positions

**Proposed dimensions:** Subscription remains `ACTIVE`; Execution intent `PAUSED`; Operational health may remain healthy or degraded; Financial `SETTLED`; positions unchanged unless policy orders them closed.

**UI:** explain entry stops while existing/protective/order/risk policy remains defined.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario E — Termination with pending orders

**Proposed dimensions:** Subscription `TERMINATION_REQUESTED` -> `TERMINATING`; Intent `PAUSED`; Financial `SETTLED/REVERSAL_PENDING` as applicable; Provisioning `PROVISIONED` until closure; Health may be affected.

**UI:** show order/position/fee reconciliation and residual capital; only reach `TERMINATED` after reconciliation.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario F — Exchange disconnect

**Proposed dimensions:** Subscription may remain `ACTIVE`; Intent `PAUSED` or preserve state per policy; Operational health `BLOCKED/DEGRADED`; Position state unchanged until reconciliation; new-entry and order effects explicit.

**Default safety proposal:** stop new entries, preserve visibility of exposure, do not automatically liquidate.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario G — Partial position closure

**Proposed dimensions:** Position `CLOSE_REQUESTED` -> `CLOSING` -> `PARTIALLY_CLOSED` -> `CLOSED` after residual quantity and fill reconciliation.

**UI:** show requested quantity, filled quantity, residual quantity, fees/slippage, next action.  
**Status:** **OPEN — DECISION REQUIRED**

### Scenario H — Reconciliation disagreement

**Proposed dimensions:** Financial `PENDING` or `FAILED` with reconciliation-required flag; operational health depends on affected service; subscription remains without duplicate action until resolved.

**UI:** “Reconciliation required,” freeze duplicate payment/close/termination action and escalate incident.  
**Status:** **OPEN — DECISION REQUIRED**

## 11. Pause/termination/position closure policy

### D-07 — Pause semantics

**Proposed default:**

- Pause prevents new strategy entries.
- It does not automatically close positions, cancel all orders, release committed capital, reverse settled payment or disable required risk controls.

**Required decisions:** pending entry orders, protective/exit orders, continued risk management, exits while paused, fees, immediate resume and operational override.

**Required owner:** Product and Trading Operations.  
**Status:** **OPEN — DECISION REQUIRED**

**Current evidence:** the PATCH handler only changes intent and `entryPermission` (`backend/routes/subscriber_routes.py:321-334`). The UI has no pending, confirmation or error handling (`src/app/(terminal)/strategies/[subscriptionId]/page.tsx:41-44, 71-85`).

### D-08 — Termination semantics

**Proposed default:** request -> block entries -> resolve pending orders/positions/fees/settlement -> release residual capital -> final statement -> `TERMINATED`.

**Required decisions:** cancellation, close vs transfer, pending/protective orders, partial closure, fees, residual availability, statement timing, unavailable exchange and intervention authority.

**Required owner:** Product and Trading Operations.  
**Required approvers:** Finance and Engineering.  
**Status:** **OPEN — DECISION REQUIRED**

**Current evidence:** terminate sets `TERMINATION_REQUESTED` and blocks entry only (`backend/routes/subscriber_routes.py:336-345`). The UI disables repeat action but has no confirmation, pending or error state (`src/app/(terminal)/strategies/[subscriptionId]/page.tsx:47-49, 86-92`).

### D-09 — Position closure

**Proposed position model:** `OPEN -> CLOSE_REQUESTED -> CLOSING -> PARTIALLY_CLOSED -> CLOSED`.

**Required decisions:** order types, partial fills, residual quantity, rejected orders, exchange outage, duplicate requests, fees/slippage, custody/model limits and reconciliation criteria.

**Required owner:** Trading Operations.  
**Status:** **OPEN — DECISION REQUIRED**

**Current evidence:** the UI sends a close request and disables at `CLOSING` (`src/app/(terminal)/portfolio/positions/[id]/page.tsx:37-40, 62-69`). Backend only sets sample status `CLOSING`, and rejects direct closure for `MODEL_B` (`backend/routes/subscriber_routes.py:360-370`). No order/fill/final reconciliation exists.

## 12. Financial source-of-truth register

### D-10 — Authoritative financial data contract

No metric has an owner-approved source in this report. Every row is **NOT VERIFIED** until Finance/Engineering identifies a source and calculation.

| Metric | Proposed class | Required source owner | Required method/metadata | Status |
|---|---|---|---|---|
| Account cash | Reconciled ledger | Finance/Capital service | Currency, effective/as-of time, ledger basis | **OPEN — DECISION REQUIRED** |
| Account equity | Reconciled | Finance/Portfolio service | Cash + valued positions/liabilities, mark source | **OPEN — DECISION REQUIRED** |
| Available capital | Reconciled/calculated | Capital/Ledger service | Settled cash, holds, orders, reserves | **OPEN — DECISION REQUIRED** |
| Reserved capital | Authoritative ledger | Reservation/Payment service | Operation ID, created/released timestamps | **OPEN — DECISION REQUIRED** |
| Allocated capital | Reconciled/calculated | Subscription/Capital service | Currency, allocation model, base capital, deployed/uninvested split | **OPEN — DECISION REQUIRED** |
| Realized P&L | Reconciled | Ledger/Execution service | Fills, realized fees/funding/FX | **OPEN — DECISION REQUIRED** |
| Unrealized P&L | Estimated/reconciled by mark | Mark/Position service | Quantity, mark, timestamp/source, stale state | **OPEN — DECISION REQUIRED** |
| Fees/funding | Reconciled ledger | Ledger/Exchange reconciliation | Signed event, effective/observed time | **OPEN — DECISION REQUIRED** |
| Transactions | Authoritative ledger | Ledger service | Event/effective/posted times, reversal model | **OPEN — DECISION REQUIRED** |
| Pool NAV | Reconciled/estimated | Pool valuation service | NAV timestamp, unit basis, methodology | **OPEN — DECISION REQUIRED** |
| Statements | Reconciled immutable artifact | Reporting/Ledger service | Period, valuation, reconciliation, hash/version/retention | **OPEN — DECISION REQUIRED** |
| FX conversion | Authoritative/reconciled mark | FX/Valuation service | Source, timestamp, rounding | **OPEN — DECISION REQUIRED** |

The existing implementation has no authoritative account ledger: account and subscription state are module-global sample objects (`backend/routes/subscriber_routes.py:9-36, 274-319, 420-440`), and statement data is hard-coded (`:405-418`).

## 13. Performance methodology decisions

### D-11 — Performance contract

**Required owners:** Finance/Accounting and Data Engineering.  
**Required approvers:** Product and Compliance.  
**Status:** **OPEN — DECISION REQUIRED**

The following definitions require exact approved calculation and UI disclosure:

| Metric | Required approved definition |
|---|---|
| Realized return | Realized proceeds, costs and external flows; gross/net |
| Unrealized return | Mark-based valuation method and stale mark policy |
| Gross vs net | Fee/funding/FX/transaction-cost inclusion |
| TWR | Flow isolation points, valuation frequency and chaining |
| MWR/XIRR | Cash-flow dates, terminal value, sign convention and solver failure |
| Maximum drawdown | High-water mark, observation period and return basis |
| Performance period | As-of timestamp, inclusion/exclusion and no-data behavior |
| Strategy vs account | Attribution, overlap, fees and capital-weighting rules |

No authoritative performance label may use mock, illustrative or sample values.

## 14. Exchange connection/revocation policy

### D-12 — Exchange lifecycle

**Proposed lifecycle:**

`NOT_CONNECTED -> CONNECTING -> VERIFYING -> CONNECTED`

Failure states: `DEGRADED`, `REAUTH_REQUIRED`, `CONNECTION_FAILED`.

Revocation: `REVOCATION_REQUESTED -> REVOKING -> REVOKED`.

**Required decisions:**

- Supported exchanges and permission scopes.
- Withdrawal permissions: proposed prohibited unless separately approved.
- Credential storage, encryption, rotation and revocation.
- Provider-side revocation verification.
- Pending orders and open positions after disconnect.
- Whether execution stops immediately and whether monitoring continues.
- Reauthorization and recovery steps.
- Audit and user notification events.

**Safety default proposal:** do not automatically liquidate. Stop new entries and show unresolved exposure under a formally approved risk policy.

**Required owner:** Security and Trading Operations.  
**Required approvers:** Product and Engineering.  
**Status:** **OPEN — DECISION REQUIRED**

**Source evidence:** `src/app/(terminal)/account/exchanges/page.tsx:10-12, 31-39` calls a revoke client and refreshes accounts but has no confirmation/pending/error UI. `backend/routes/subscriber_routes.py:396-403` only changes sample `connectionStatus`; it does not revoke an exchange credential or provider scope.

## 15. Identity/security/verification decisions

### D-13 — Subscriber security contract

**Required owner:** Security/Identity.  
**Required approvers:** Product and Engineering.  
**Status:** **OPEN — DECISION REQUIRED**

Decide password recovery and reauthentication, MFA enrollment/recovery, session list/revoke-all behavior, high-risk action authentication, login/security event history, account lock/suspension and support-assisted recovery.

### D-14 — Verification and consent

**Required owner:** Security/Identity and Compliance.  
**Required approvers:** Product and Engineering.  
**Status:** **OPEN — DECISION REQUIRED**

The workflows must remain separate:

- Subscriber identity verification.
- Creator qualification/verification.
- Marketplace Reviewer decisions.
- Administrator privileged access.

Mandatory versus optional onboarding, consent version, evidence retention, rejected submissions, appeals and resubmission must be recorded durably. A failed consent persistence call must not produce a success or completed-onboarding state.

**Source evidence:** onboarding calls registration and then attempts compliance disclaimers, logging persistence failure and still routing to `/` (`src/app/(auth)/onboarding/page.tsx:54-78`). Final completion requires client checkboxes (`:166-170`). `/account/security` is static in the discovery evidence, and profile/preferences are process-global sample objects (`backend/routes/subscriber_routes.py:420-440`).

## 16. Mobile/accessibility decisions

### D-15 — Responsive navigation and accessibility

**Proposed defaults:**

- Mobile primary: Home, Marketplace, Portfolio, Signals, More.
- Role-filtered destinations.
- Secondary routes in grouped More.
- Auth deep link preserved only after server authorization.
- WCAG 2.2 AA conformance target.
- Preferred 44×44 CSS px target, distinct from WCAG target-size exceptions.
- Full keyboard, visible focus, accessible dialogs/forms/charts/tables/status announcements.
- Respect OS/account reduced-motion preferences.

**Required owner:** Design/Accessibility and Product.  
**Required approver:** Engineering.  
**Status:** **OPEN — DECISION REQUIRED**

Resolve browser versions, minimum viewport, tablet navigation, table overflow, chart alternatives, assistive-technology testing and automated/manual acceptance.

**Source evidence:** mobile exposes Home `/`, Alpha, Intel and Assets plus More items (`src/components/layout/mobile-nav.tsx:15-23, 53-62`). CSS provides 44px touch-target utility and reduced-motion handling (`src/app/globals.css:99-101, 194-207`). No browser, contrast or assistive-technology validation was performed.

## 17. UX dependency register

| Dependency | Classification | Blocking decision(s) | Evidence/status |
|---|---|---|---|
| D-04 allocation semantics depend on D-10 financial definitions | **BLOCKING** | D-04, D-05 | No approved eligible-capital/equity basis |
| D-05 activation depends on D-04, D-06 and D-10 | **BLOCKING** | D-05, D-06 | No approved payment/reservation/provisioning sequence |
| D-06 subscription status depends on approval/financial/provisioning dimensions | **BLOCKING** | D-06 | Current API conflates lifecycle and success |
| D-07 pause UX depends on D-09 order/position policy | **BLOCKING** | D-07 | No pending-order/protective-order policy |
| D-08 termination UX depends on D-09, D-12 and D-10 | **BLOCKING** | D-08 | No closure/fill/residual-capital policy |
| D-09 close UX depends on exchange and custody policy | **BLOCKING** | D-09, D-12 | Model B close is prohibited in current sample handler |
| D-12 revoke UX depends on D-07–D-09 | **BLOCKING** | D-12 | No open-order/position policy |
| D-10–D-11 financial dashboards depend on reconciliation | **BLOCKING** | D-10, D-11 | Current financial values are samples/hard-coded |
| D-13–D-14 onboarding depends on identity/consent policy | **BLOCKING** | D-13, D-14 | Consent persistence is incomplete |
| D-02 navigation depends on role/action approval | **BLOCKING** | D-02 | Middleware lacks role gates |
| D-15 mobile navigation depends on D-01–D-02 | **BLOCKING** | D-15 | Canonical landing and role matrix remain open |
| D-08/D-12 final statement depends on reconciliation and retention | **CONDITIONAL** | D-08, D-10, D-14 | Statement is fixed sample text |
| D-03 strategy workspace naming depends on D-02/D-04 | **CONDITIONAL** | D-03 | Routes may be subscription or mixed legacy surfaces |

## 18. Remaining unresolved questions

1. Will `/dashboard` redirect to `/overview`, or serve another role?  
2. Which routes and actions are explicitly approved for each of the four roles?  
3. Are `/strategies` and `/strategies/[subscriptionId]` Subscriber-only?  
4. Which allocation model is economically approved, and what are its two numerical examples?  
5. Which account base is eligible: cash, equity or available capital?  
6. What is the minimum/maximum allocation and supported currency/FX policy?  
7. Is marketplace review mandatory and which subscriptions auto-approve?  
8. Is subscription capital internally reserved or externally paid?  
9. Who reconciles unknown payment outcomes?  
10. What happens to a successful settlement if provisioning fails?  
11. Which normalized state names and forbidden transitions are approved?  
12. What happens to pending entry/protective orders during pause?  
13. Can termination be cancelled, and what closes positions and pending orders?  
14. What is the partial-closure and final-reconciliation policy?  
15. What is the reconciled source for each financial metric and statement?  
16. Which TWR/MWR/XIRR/drawdown formulas are approved?  
17. Which exchanges and permission scopes are supported?  
18. What is the exact disconnect and credential-revoke effect on positions/orders?  
19. What MFA/session/lock/recovery policy is approved?  
20. Which onboarding fields and consents are mandatory and retained?  
21. What is the supported device/browser matrix and accessibility acceptance method?

## 19. Decision owners and approval evidence

| Decision | Owner | Required approval evidence | Current evidence |
|---|---|---|---|
| D-01–D-03 | Product Owner | Signed decision record naming routes, redirect behavior and role purpose | Source findings only |
| D-04–D-05 | Product and Finance/Accounting | Approved economic examples and financial sequence diagram | No owner approval |
| D-06–D-09 | Product, Engineering, Finance and Trading Operations | Approved state tables/scenario validation | Proposed contract only |
| D-10–D-11 | Finance/Accounting and Data Engineering | Source/service owner, formulas and reconciliation policy | No owner approval |
| D-12 | Security and Trading Operations | Approved exchange list, scope, credential and risk policy | No owner approval |
| D-13–D-14 | Security/Identity and Compliance | Approved security and verification scope | No owner approval |
| D-15 | Design/Accessibility and Product | Approved viewport/browser/AA criteria | No owner approval |

No product-owner approval artifact was supplied. No email, meeting record, ticket, signature or approved-change reference is present in this session.

## 20. Repository baseline and evidence limitations

- Branch: `feature/af-ai-initiative`
- HEAD: `50ca7561281430ac4df9ed58e509d80a2c244998`
- Worktree: dirty; relevant tracked modifications and untracked Subscriber files are present.
- No source file, schema, configuration, database, deployment, test, endpoint or external service was changed or invoked.
- The report relies on AF-001 through AF-004 and targeted line-addressable rechecks of the marketplace, subscriber state, position, exchange, onboarding and statement surfaces.
- Key evidence:
  - [subscriber_routes.py](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/backend/routes/subscriber_routes.py:6)
  - [subscription review page](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/marketplace/[id]/subscribe/page.tsx:21)
  - [marketplace listing page](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/marketplace/page.tsx:94)
  - [strategy workspace](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/strategies/[subscriptionId]/page.tsx:41)
  - [position detail](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/portfolio/positions/[id]/page.tsx:37)
  - [exchange accounts](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/account/exchanges/page.tsx:10)
  - [statements](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/(terminal)/statements/page.tsx:7)
  - [middleware](/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/middleware.ts:92)
- Exact bytes of the dirty worktree were not archived. HEAD plus the file list is not a clean reproducible snapshot.
- No live runtime, browser, payment, exchange, identity-provider, database, deployment or test behavior was established.
- All decisions remain owner-actionable but unapproved. No implementation authority follows from this report.
