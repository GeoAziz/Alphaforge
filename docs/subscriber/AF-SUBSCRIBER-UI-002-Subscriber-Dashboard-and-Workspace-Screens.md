# AF-SUBSCRIBER-UI-002 — Subscriber Dashboard & Workspace Screens

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UX-006; AF-SUBSCRIBER-UI-001  
**Status:** STRUCTURAL IMPLEMENTATION AUTHORIZED — OPERATIONAL BEHAVIOR NOT AUTHORIZED  
**Scope:** Subscriber dashboard, portfolio overview and strategy/workspace screens  
**Inspection date:** 2026-11-27

## 1. Purpose

This report specifies the Subscriber dashboard/workspace surfaces as actual screen layouts. Structural implementation is authorized. It does not authorize unresolved financial, trading, exchange, identity or subscription behavior.

The routes covered are:

- `/overview` — canonical authenticated Subscriber home (D-01 approved).
- `/dashboard` — redirects to `/overview` (D-01 approved).
- `/portfolio` — Subscriber portfolio summary.
- `/strategies` — strategy/subscription surface.
- `/strategies/[subscriptionId]` — individual subscription workspace.

All financial and operational values shown in the source are treated as **Sample/Demo unless a separately authorized source-of-truth contract exists**.

## 2. Evidence status

- **VERIFIED EXISTING** — source component/page is present.
- **SPECIFIED — PENDING APPROVAL** — proposed visual contract.
- **APPROVED — PRODUCT DECISION** — route purpose and canonical landing are approved.
- **BLOCKED — FINANCIAL/OPERATIONAL** — source, calculation or lifecycle is unresolved.
- **BLOCKED — SECURITY/IDENTITY** — ownership or role is unresolved.
- **NOT VERIFIED** — no runtime/browser/endpoint test was performed.

No screenshots, live values or production data are used.

## 3. Shared page shell

Every screen in this report inherits:

1. Application header/topbar.
2. Account or entity context where relevant.
3. Page heading and purpose.
4. Primary status/banner content.
5. Primary data cards or workspace sections.
6. Secondary detail panels.
7. Mutating action zone only where the operation is explicitly authorized.

Responsive rules:

- Desktop: max available width with 24–32 px page padding.
- Tablet: 24 px padding; two-column cards collapse to one column where needed.
- Mobile: 16–24 px padding; account selector, cards and tables reflow; bottom navigation reserves safe-area height.
- Tables use horizontal scroll or card reflow. No financial action column should be clipped.

## 4. Screen: `/overview`

**Source:** `src/app/(terminal)/overview/page.tsx`

**Status:** `STRUCTURAL IMPLEMENTATION AUTHORIZED`, `BLOCKED — FINANCIAL/OPERATIONAL`

The route is the approved canonical Subscriber home. Its displayed account values, subscriptions, positions, executions and incidents are illustrative fixtures and must remain visibly labeled as demo data.

### 4.1 Component hierarchy

1. Page header
   1. Title: `Subscriber Control Centre`
   2. Purpose copy
   3. Account-context selector
2. Incident/protection banner
3. Account metric grid
   1. Account equity or pool entitlement
   2. Allocated capital
   3. Available capital
   4. Active participations/open positions
4. Two-column workspace
   1. My Subscriptions
   2. Open Positions or Pool Exposure
5. Recent Executions table
6. Data freshness/source footer or inline labels

### 4.2 Layout

**Desktop**

- Header row: title left, account selector right.
- Incident banner: full width.
- Metric grid: four columns.
- Subscriptions and positions: two equal columns.
- Execution table: full width.

**Tablet**

- Header: stack title and account selector.
- Metric grid: two columns.
- Workspace: one or two columns only if content width permits.
- Execution table: horizontal scroll or card reflow.

**Mobile**

- Header and account selector stack.
- One metric card per row or a 2-column compact summary only if labels remain readable.
- Subscription and position panels stack.
- Execution rows reflow into cards.
- All sample values are explicitly marked.

### 4.3 Existing content

- The incident banner displays the first unresolved incident.
- Account equity differs between Model A exchange accounts and Model B pool entitlements.
- Allocated, available and reserved values come from the active account fixture.
- Subscriptions are filtered from `MOCK_SUBSCRIPTIONS`.
- Positions are filtered from `MOCK_POSITIONS`.
- Executions are sourced from `MOCK_EXECUTIONS`.

### 4.4 Controls and actions

| Control | Current source | Required specification |
|---|---|---|
| Account selector | Changes local active account ID | Read context only; server revalidation required for mutations |
| Inspect Incident | Links `/incidents` | Available for any account-owned/authorized incident |
| Manage all | Links `/strategies` | Route naming and role D-03 remain open |
| Subscription row | Links subscription workspace | Action requires ownership and lifecycle authorization |
| View positions | Links positions list | Read-only unless close action is separately approved |
| Execution history | Links `/executions` | Read-only |

No card should imply a mutating action unless it has a server-authoritative target.

### 4.5 States

| State | Specification |
|---|---|
| Loading | Page heading and account selector shell remain; cards use skeletons |
| Empty subscriptions | No subscriptions; primary action to approved marketplace |
| Empty positions | No open positions or no direct exchange-position entitlement |
| Empty executions | No executions; do not imply no strategy activity |
| Sample data | Explicit banner/eyebrow `Sample/Demo`; no current/live badge |
| Incident open | Amber/red by severity; text and action, not color alone |
| Incident resolved | Hide urgent banner or show resolved summary |
| Account unavailable | Keep shell; block account-specific cards |
| Stale/delayed/reconciliation | Status label plus source/as-of timestamp |
| Error | Page-level retry for account data; preserve navigation |
| Restricted | No private values or entity names; return home |

### 4.6 Data requirements

The page must not treat the following as authoritative until D-10/D-11 approve:

- account equity;
- available capital;
- allocated capital;
- reserved capital;
- subscription P&L;
- position P&L;
- open position count;
- execution status;
- incident status.

Authoritative UI contract:

- source;
- data class (`Authoritative`, `Reconciled`, `Pending`, `Delayed`, `Stale`, `Unavailable`, `Sample/Demo`);
- as-of timestamp;
- currency;
- account/custody context;
- reconciliation state.

### 4.7 Accessibility

- Headings: H1 page, H2 for panels.
- Cards expose values and labels semantically.
- Incident banner uses status/alert semantics.
- Links have descriptive names.
- Tables use caption, thead and th scope.
- No P&L value relies on red/green alone.

## 5. Screen: `/dashboard`

**Source:** `src/app/(terminal)/dashboard/page.tsx`

**Status:** `APPROVED — REDIRECT TO /overview`

The previous intelligence dashboard mixed portfolio API data and market components without the approved Subscriber account context. It now redirects to `/overview`; the former dashboard composition is not exposed as the Subscriber `/dashboard` page.

### 5.1 Route behavior

D-01 approves `/overview` as the canonical authenticated Subscriber home and `/dashboard` as a redirect to `/overview`. The current route has no page-specific controls or content; it redirects before rendering.

## 6. Screen: `/portfolio`

**Source:** `src/app/(terminal)/portfolio/page.tsx`

**Status:** `BLOCKED — FINANCIAL/OPERATIONAL`, `BLOCKED — SECURITY/IDENTITY`

### 6.1 Component hierarchy

1. Demo-data notice
2. Header
   1. `Subscriber Portfolio`
   2. Model A/Model B explanation
   3. Account-context selector
3. Three summary cards
   1. Equity or pool entitlement
   2. Allocated
   3. Available
4. Holdings section
   1. Open Exchange Positions or Pool Unit Holdings
   2. Read-only sample position summaries

### 6.2 Layout

- Desktop: header row, three summary cards, holdings card.
- Tablet: summary cards may use 2+1 layout.
- Mobile: account selector and all cards stack; each position is a row/card.
- Model B must not look like direct exchange-position ownership.

### 6.3 Controls

| Control | Behavior |
|---|---|
| Account selector | Change context only after owner-scoped account list resolves |
| Position row | Non-interactive sample summary; position details/actions unavailable |
| All positions | Not available in the non-operational preview |
| Pool holdings | Read-only unless approved pool join/redeem actions exist |

### 6.4 States

- Loading account/positions: skeleton cards.
- Empty Model A positions: explicit no open positions.
- Empty Model B: explicit no pool entitlement/units.
- Stale: show valuation timestamp and stale warning.
- Reconciliation: freeze close/redeem/move actions.
- Error: retry account or positions independently.
- Restricted: hide other account holdings.
- Sample: label fixture values.

### 6.5 Data requirements

Model A requires exchange account equity, available/allocated capital and position source. Model B requires pool units, NAV and entitlement valuation. D-10/D-11 must approve both definitions.

## 7. Screen: `/strategies`

**Source:** `src/app/(terminal)/strategies/page.tsx`

**Status:** `APPROVED — SUBSCRIBER OWN-SUBSCRIPTION WORKSPACE`, `BLOCKED — FINANCIAL/OPERATIONAL`

AF-006 D-03 approves `/strategies` as the Subscriber's own-subscription workspace; Creator strategy authoring remains separate. The implemented screen uses explicitly labeled preview fixtures and does not submit subscription or trading requests.

### 7.1 Component hierarchy

1. Demo-data notice
2. Page header and selected account display context
3. Subscription count and display-context note
4. Responsive list of preview subscription cards
   1. Strategy name/provider/lifecycle
   2. Participation model, restriction and protection badges
   3. Illustrative return and allocation
   4. Link to preview detail
5. Explicit statement that mutating actions are unavailable

### 7.2 Layout

- Desktop: 2-column card grid.
- Tablet: 1- or 2-column grid according to available width.
- Mobile: 1-column cards with wrapped status badges and full-width readable details.

### 7.3 Controls

| Control | Behavior |
|---|---|
| Subscription card | Navigates to local preview detail for a known fixture |
| Account selector | Display context only; it does not establish authorization or ownership |
| Subscribe, pause, resume, allocate, terminate | Not present in this non-operational preview |

### 7.4 States

- Empty fixture set: state that no preview examples are available; do not imply that the live account has no subscriptions.
- Unknown subscription ID: show a non-disclosing preview-unavailable state.
- Sample: demo notice identifies every displayed value as illustrative, not live performance or account state.
- Mutations: unavailable; no backend subscription API is called from this screen.

## 8. Screen: `/strategies/[subscriptionId]`

**Source:** `src/app/(terminal)/strategies/[subscriptionId]/page.tsx`

**Status:** `BLOCKED — FINANCIAL/OPERATIONAL`

### 8.1 Component hierarchy

1. Back link
2. Subscription header
   1. Strategy name
   2. Custody model
   3. Platform restriction
   4. Protection state
   5. Lifecycle/intent/entry permission text
3. Non-operational action status
   1. Pause/Resume unavailable in preview
   2. Termination unavailable in preview
4. Metric grid
   1. Subscriber return
   2. Reference strategy return
   3. Allocated capital

### 8.2 Layout

- Desktop: header and action row on a single horizontal row.
- Tablet: header and actions wrap.
- Mobile: stack header/strategy name/badges/actions; metrics one or two columns.
- Lifecycle data must remain visible near the action.

### 8.3 Pause/Resume interaction

No Pause/Resume action is exposed in the structural preview. Any future operational implementation must:

1. Confirm impact on pending entry orders, protective orders and open positions.
2. Show pending state and disable duplicate submit.
3. Server returns independent subscription lifecycle, subscriber intent, system restriction and operational health.
4. Failure preserves prior confirmed state and offers retry/reconcile.
5. No UI should imply pause releases capital or closes positions.

D-07 is approved with conditions per the addendum. The preview has no Pause/Resume control; venue confirmation and protective-order operational procedures remain conditions before activation.

### 8.4 Termination interaction

No termination action is exposed in the structural preview. Any future operational implementation must:

1. Open confirmation dialog with authoritative position/order/fee/residual-capital summary.
2. Require reauthentication if the approved security policy requires it.
3. Submit an idempotent termination operation.
4. Show `Termination Requested`, then `Terminating`, then `Terminated`.
5. Final state only after reconciliation.
6. Cancellation/reversal remains unavailable until an owner-approved cutoff policy exists.

D-08 is approved with conditions per the addendum. The preview has no termination control; the approved close workflow, residual-capital and reconciliation requirements remain conditions before activation.

### 8.5 States

| State | Subscriber message | Available actions |
|---|---|---|
| Preview available | Illustrative subscription details | Read-only preview; back to list |
| Preview unavailable | Preview not available; live existence is not implied | Back to list |
| Operational state (future) | Backend-authoritative status and explanation | No actions until the relevant decision and server contract are implemented |

### 8.6 Restricted

Any supplied subscription ID must be revalidated against authenticated UID and account ownership. A missing or unauthorized subscription must be shown as `Subscription not available`, not reveal another Subscriber's entity details.

## 9. Cross-screen data provenance

| Surface | Existing source | Required result |
|---|---|---|
| Overview | Mock fixture + subscriber context | Authoritative/reconciled label or demo label |
| Dashboard | Redirect to `/overview` | No dashboard data request from this route |
| Portfolio | Mock positions + account fixture | Owner-scoped position/valuation source |
| Strategies | Local `MOCK_SUBSCRIPTIONS` fixtures | Explicit preview label; no user-specific API request |
| Subscription workspace | Local `MOCK_SUBSCRIPTIONS` fixtures | Explicit preview label; no subscription API or mutation request |

## 10. Shared interaction requirements

### Loading

- Preserve page heading and account context.
- Skeleton only affected cards/tables.
- Disable duplicate mutation actions.

### Empty

- Explain why there is no data.
- Offer an approved navigation or setup action.
- Do not show a success state.

### Error

- Distinguish network, authorization, missing entity and reconciliation.
- Retry only safe operations.
- Preserve unsaved local state.

### Success

- Show the authoritative operation/receipt ID where applicable.
- Do not treat HTTP success as financial/operational completion unless the contract confirms it.

### Restricted

- Hide values and entity names.
- Return to authorized home or workspace.

### Confirmation

- Destructive/financial actions use a confirmation dialog.
- Dialog must trap focus, restrict background interaction, support Escape, restore focus and keep an explicit Cancel.
- Reauthentication may be required for high-risk actions.

## 11. Responsive and accessibility acceptance

- H1/H2 hierarchy.
- Visible focus.
- 44 px target where practicable.
- Icon controls have accessible names.
- Status not conveyed by color alone.
- Tables have headers and card-reflow alternatives.
- Reduced motion disables staggered page entrance and pulses.
- Dialog and drawers manage focus and Escape.
- WCAG 2.2 AA remains subject to D-15.

## 12. Blocked AF-006 dependencies

| Decision | Screen impact |
|---|---|
| D-01 | Approved: `/overview` home; `/dashboard` redirects |
| D-02 | Route role and account ownership |
| D-03 | Approved: `/strategies*` is the Subscriber own-subscription workspace |
| D-04 | Allocation model and account math |
| D-05 | Request/payment/reservation/activation |
| D-06 | Independent normalized states |
| D-07 | Pause and open/pending order policy |
| D-08 | Termination and residual capital |
| D-09 | Position close/partial fill lifecycle |
| D-10/D-11 | Account, P&L, performance and statement truth |
| D-12 | Exchange health/disconnection |
| D-13/D-14 | Profile/security/verification/consent |

Current approved structural decisions:

- D-01: `/overview` is the canonical Subscriber home.
- D-02: Subscriber, Creator, Reviewer and Administrator routes remain separately entitled; shared routes are not Owner-private.
- D-03: `/strategies*` is the Subscriber own-subscription workspace.
- D-04: hybrid percentage-plus-currency-cap allocation is approved, with limits, shortfall, FX and fee details open.
- D-05: request, eligibility, mandatory review, reservation, payment, settlement, provisioning and activation sequence is approved; financial mechanics remain open.

Structural UI implementation is authorized. Mutating financial, trading, exchange and identity controls remain blocked until their conditions are satisfied and separate operational implementation authority is granted.

## 13. Repository evidence

- `src/app/(terminal)/overview/page.tsx`
- `src/app/(terminal)/dashboard/page.tsx`
- `src/app/(terminal)/portfolio/page.tsx`
- `src/app/(terminal)/strategies/page.tsx`
- `src/app/(terminal)/strategies/[subscriptionId]/page.tsx`
- `src/components/subscriber/account-context-selector.tsx`
- `src/lib/subscriber/mock-data.ts`
- `src/lib/subscriber/types.ts`
- `backend/routes/subscriber_routes.py`
- `src/components/layout/layout-shell.tsx`
- `src/middleware.ts`

During initial discovery, no browser, endpoint, test, build or live service was used.

## 14. Structural implementation and validation record

- Implemented `/dashboard` as a redirect to the D-01 canonical `/overview`.
- Added a reusable notice identifying displayed values as illustrative or unverified.
- `/strategies` and `/strategies/[subscriptionId]` use local demo subscriptions only; these screens do not call subscription APIs or expose subscribe, pause, resume, allocation, or termination actions.
- Position rows on `/overview` and `/portfolio` are non-interactive summaries; direct position-detail and close workflows are not exposed from these screens.
- Account-context freshness is labeled as demo or source-not-verified, not as authoritative current data.
- `npm run typecheck` was attempted. It reports errors in unrelated test, Community, Tournament, Dashboard, and Signals files; no diagnostics pointed to the changed Subscriber UI files.
- No browser, endpoint, production build, deployment, or live service was used.
