# AF-SUBSCRIBER-UX-006 — State Contract Corrections & UX Design Readiness Assessment

**Programme:** AlphaForge  
**Workstream:** Subscriber UI/UX  
**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UX-005  
**Status:** TARGETED CORRECTIONS — READ-ONLY  
**Implementation authority:** Not granted  
**Inspection date:** 2026-11-27

## Status language

- **VERIFIED IN SOURCE** — directly visible in source.
- **NOT PRESENT IN SOURCE** — not found on the inspected path.
- **NOT VERIFIED** — cannot be established from source or owner evidence.
- **PROPOSED / RECOMMENDED** — contract suggestion, not approved behavior.
- **APPROVED** / **APPROVED WITH CONDITIONS** / **AMENDED** / **REJECTED** / **DEFERRED** — explicit owner evidence required.
- **OPEN — DECISION REQUIRED** — no owner approval evidence supplied.
- **BLOCKED BY...** — route cannot be treated as design-complete until named contract is resolved.

Owner resolution evidence has now partially closed the register. D-01, D-02 and D-03 are approved. D-04 is approved in principle with bounds/FX/shortfall conditions open. D-05 is approved for sequence and every-subscription review, with reserve/payment/reversal policy details still open. D-06 through D-15 remain open unless separately approved.

## 1. Executive decision summary

AF-005 normalized too many operational concepts into one compound lifecycle, and it did not fully define recovery or ownership for every state transition. AF-006 corrects that baseline with:

1. independent lifecycle, approval, financial, provisioning, execution-intent, operational-health and position-close dimensions;
2. explicit approval expiry, rejection, cancellation and reviewer assignment behavior;
3. distinguishable provisioning failure, provisioning retry and terminal subscription failure;
4. a separate subscriber intent (`ENABLED`/`PAUSED`) from system restriction and operational health;
5. exchange-disconnection rules for entries, pending orders, protective orders and existing positions;
6. a complete position-close lifecycle with rejection, cancellation, partial fills and reconciliation;
7. reconciliation-required states and duplicate-operation controls;
8. transition authority, confirmation, authentication, idempotency and audit requirements;
9. a route-by-route readiness classification for the UX design stage.

The existing source still implements only partial sample transitions. `/v1/subscriber` creation immediately changes sample balances and returns `ACTIVE` (`backend/routes/subscriber_routes.py:274-319`). Pause changes intent/entry permission (`:321-334`), termination sets `TERMINATION_REQUESTED` (`:336-345`), close sets `CLOSING` (`:360-370`), and revoke sets sample status `DISCONNECTED` (`:396-403`). These are **NOT PRESENT** as complete durable product behavior.

## 2. Corrected state contract

### 2.1 Independent state dimensions

| Dimension | States | Meaning |
|---|---|---|
| Subscription lifecycle | `REQUESTED`, `APPROVAL_PENDING`, `ACTIVE`, `TERMINATION_REQUESTED`, `TERMINATING`, `TERMINATED`, `CANCELLED`, `FAILED` | Overall subscriber-strategy relationship |
| Approval | `NOT_REQUIRED`, `PENDING`, `APPROVED`, `REJECTED`, `EXPIRED`, `WITHDRAWN` | Eligibility/review outcome |
| Financial operation | `NOT_STARTED`, `PENDING`, `RESERVED`, `SETTLED`, `FAILED`, `RECONCILIATION_REQUIRED`, `REVERSAL_PENDING`, `REVERSED`, `CONFIRMED_FAILED` | Charge/reservation/settlement outcome |
| Provisioning | `NOT_STARTED`, `PENDING`, `PROVISIONED`, `RETRYABLE_FAILURE`, `FAILED` | Entitlement/execution configuration outcome |
| Subscriber execution intent | `ENABLED`, `PAUSED` | Subscriber's desired entry permission |
| System restriction | `NONE`, `PAUSED_BY_PLATFORM`, `EXIT_ONLY`, `SUSPENDED` | System- or compliance-enforced restriction |
| Operational health | `HEALTHY`, `DEGRADED`, `BLOCKED`, `UNKNOWN` | Actual service/exchange availability |
| Exchange connection | `NOT_CONNECTED`, `CONNECTING`, `VERIFYING`, `CONNECTED`, `DEGRADED`, `REAUTH_REQUIRED`, `CONNECTION_FAILED`, `REVOCATION_REQUESTED`, `REVOKING`, `REVOKED` | Per-exchange credential/connection state |
| Position lifecycle | `OPEN`, `CLOSE_REQUESTED`, `CLOSING`, `PARTIALLY_CLOSED`, `CLOSE_REJECTED`, `CLOSE_CANCELLED`, `CLOSED`, `RECONCILIATION_REQUIRED` | Venue/position closure outcome |
| Incident/reconciliation | `NONE`, `OPEN`, `ACKNOWLEDGED`, `RESOLVED` | Manual or system reconciliation work |

### 2.2 State semantics

**`REQUESTED`** means a durable request exists. It does not imply approval, reserve, payment or provisioning.  
**`APPROVAL_PENDING`** means eligibility/review is unresolved. The request may expire or be withdrawn according to D-05/D-06.  
**`ACTIVE`** means approval, financial gates and provisioning gates are complete and execution intent may be enabled. It does not imply operational health or guaranteed fills.  
**`TERMINATION_REQUESTED`** means closure is no longer immediate and no new entries are accepted. It is not final closure.  
**`TERMINATING`** means unresolved orders/positions/financial obligations are being reconciled.  
**`TERMINATED`** means all approved exit work and financial/position reconciliation are complete.  
**`FAILED`** is terminal only for a subscription operation or a provisioning outcome that the owner designates terminal. It must carry `failedDimension`, `failureCode`, retryability and reconciliation status.  
**`CANCELLED`** means the request or approved operation ended without activation and all reversals/holds are resolved or explicitly waived by policy.

**Subscriber intent** and **system restriction** remain separate. `Execution intent = PAUSED` means the Subscriber chose pause. `System restriction = EXIT_ONLY/SUSPENDED` means the platform can override entry permission for risk/compliance/operational reasons.

**Operational health** is derived from current service/exchange evidence. It must never be inferred solely from UI transport or a successful HTTP response.

## 3. Corrected state-transition matrix

### 3.1 Subscription, approval and financial transitions

| Dimension / transition | Initial | Next | Authority | Precondition | Forbidden transition | Durable event / audit | Retry/cancel/recovery | Subscriber message/action |
|---|---|---|---|---|---|---|---|---|
| Request create | — | `REQUESTED` | Subscription service acting for verified UID | Strategy exists, account owned, allocation valid, disclosures accepted | No request ID, no idempotency key or unowned account | `subscription.request.created`, request ID, key, account/strategy hashes | Same-key retry returns original response; conflicting key rejects; cancel before approval cutoff | “Request received”; view/cancel if eligible |
| Duplicate request | `REQUESTED/PENDING/ACTIVE` | Original state | Subscription service | Matching idempotency key and payload | Create second subscription or second reserve | Return original request/operation IDs | Refresh status; never charge again | “This request is already being processed” |
| Conflicting duplicate | Any matching operation | `FAILED` or rejection | Subscription service | Matching key, conflicting payload | Reuse key with changed financial payload | Audit key conflict and attempted payload metadata | New key required after user confirms revised request | “Request changed; review and submit again” |
| Approval assignment | `APPROVAL=PENDING` | Assigned reviewer | Marketplace queue service | Mandatory review; reviewer eligible/assigned | Reviewer acts outside assignment | Assignment event and reviewer audit | Expire or reassign under policy | Pending: “Review in progress”; cancel allowed if policy permits |
| Approval reject | `PENDING` | `REJECTED` | Assigned Marketplace Reviewer | Valid decision/reason | Reviewer unassigned or wrong role | Approval/rejection event and reason | No financial retry without new request or permitted review appeal | “Request declined”; view reason; appeal if allowed |
| Approval expiry | `PENDING` | `EXPIRED` | Scheduler/approval service | Expiry deadline and no settlement | `APPROVED` after expiry unless policy explicitly reopens | Expiry event and cutoff | New request or reapply if policy permits | “Review window ended”; start a new request |
| Approval approve | `PENDING` | `APPROVED` | Assigned Reviewer | Assigned reviewer, eligibility evidence, no expired state | Approve already rejected/expired/settled operation | Review event + evidence/reference | Cancellation until financial cutoff | “Approved”; continue/confirm payment action |
| Auto-approve | `PENDING` or bypassed | `APPROVED` | Eligibility service | Policy-defined automatic eligibility record | Approval without policy evidence | Eligibility decision and policy version | Cancel/reject by policy | “Automatically approved”; no reviewer shown falsely |
| Approval withdrawal | `PENDING/APPROVED` before cutoff | `WITHDRAWN` | Subscriber or authorized reviewer | Cancellation permitted by policy | Withdrawal after irreversible settlement | Withdrawal event | No further settlement | “Request withdrawn”; reservation status |
| Financial start | `NOT_STARTED` | `PENDING` | Capital/Payment service | Approved/auto-approved request; account eligible | Reserve without allocation model or owner check | Operation ID, provider/ledger correlation, key | Reuse key; reconcile unknown outcome | “Reservation/payment pending” |
| Reserve | `PENDING` | `RESERVED` | Capital/Ledger service | Sufficient eligible capital or external authorization | Mark settled or active on reserve alone | Ledger hold/reservation event | Cancel/release within cutoff; reversal event | “Capital reserved”; not active yet |
| Settlement | `RESERVED/PENDING` | `SETTLED` | Payment/Ledger service | Provider and ledger reconciliation | Financial success absent provider/ledger evidence | Settlement/posted ledger event | Reversal/refund by owner policy; no duplicate operation | “Payment/settlement confirmed” |
| Provider timeout | `PENDING` | `RECONCILIATION_REQUIRED` | Payment gateway + reconciliation service | Timeout/unknown provider outcome | Mark failed or success without provider check | Timeout and reconciliation case ID | Manual/provider retry only; no new charge | “Status unknown”; refresh/retry status, support available |
| Reconciliation disagreement | Any financial state | `RECONCILIATION_REQUIRED` | Reconciliation service; Finance/Operations intervention | Ledger and provider disagree | UI overwrites provider or ledger | Signed disagreement record, snapshots, case | Freeze duplicates; finance resolves | “We are reconciling this transaction”; no duplicate action |
| Financial fail | `PENDING/RESERVED` | `FAILED` or `CONFIRMED_FAILED` | Capital/Payment service | Confirmed gateway/ledger failure | Treat ambiguous timeout as confirmed failure | Failure code and provider/ledger evidence | Retry by policy and same key | “Could not complete”; safe retry/correct |
| Reversal pending | `SETTLED/RESERVED` | `REVERSAL_PENDING` | Capital/Payment/Support service | Cancellation/refund/reversal approved | Release twice or reverse unknown financial state | Reversal request and target operation | Track refund; support intervention | “Cancellation being processed” |
| Reversal complete | `REVERSAL_PENDING` | `REVERSED` | Ledger/Payment reconciliation | Reversal confirmed on ledger/provider | Mark cancelled before reversal event | Reversal transaction/receipt | Subscription may become cancelled | “Payment reversed/refunded” |
| Provision start | `NOT_STARTED` | `PENDING` | Provisioning service | Settlement/reservation policy gate passed | Provision from sample UI success | Provision attempt ID | Retry provisioning only, not financial operation | “Provisioning in progress” |
| Provision success | `PENDING` | `PROVISIONED` | Provisioning service | All strategy entitlement/configuration validations pass | Activate before entitlement confirmation | Provisioned event/evidence | Retry idempotently if duplicate success | “Provisioned” |
| Provision retryable failure | `PENDING/RETRYABLE_FAILURE` | `PENDING` or `RETRYABLE_FAILURE` | Provisioning worker | Failure is retryable; financial operation unchanged | Repeat payment or create another subscription | Retry event with backoff and attempt count | Subscriber may retry if owner policy permits | “Provisioning paused; no duplicate charge”; retry |
| Provision terminal failure | `PENDING/RETRYABLE_FAILURE` | `FAILED` | Provisioning supervisor/Operations | Retry budget exhausted or terminal cause | Erase settled financial event or silently remain active | Terminal failure, financial reference and incident | Refund/reverse or support intervention by D-05 | “Provisioning failed”; review finance outcome |
| Activation | `PROVISIONED`, lifecycle `REQUESTED/APPROVAL_PENDING` | Lifecycle `ACTIVE` | Subscription coordinator after approval + financial + provision gates | Approval, financial and provision preconditions all pass | Transition ACTIVE on request, reserve or UI success alone | Activation event aggregating all event IDs | Rollback by lifecycle policy if post-activation validation fails | “Active”; open workspace |
| Active cancellation | `ACTIVE` | `CANCELLED` only if policy permits | Subscriber/Operations after pre-cancel gates | No irreversible start or approved cancellation policy | Cancel unsettled obligation silently | Cancellation event and capital/position treatment | Refund/reversal event as policy requires | “Subscription cancelled” |

### 3.2 Execution intent and system restrictions

| Transition | Initial | Next | Authority | Preconditions | Forbidden | Audit | Subscriber-visible behavior |
|---|---|---|---|---|---|---|---|
| Subscriber pause | `ENABLED` | `PAUSED` | Subscriber | Active subscription and no policy prohibits intent change | Close positions or release capital as an implicit side effect | Intent event, timestamp, old/new value | Pause confirmation: entry and existing-position effect |
| Subscriber resume | `PAUSED` | `ENABLED` | Subscriber | Health permitting and system restriction `NONE` | Resume during suspension or exchange block | Resume event | Disabled with explanation under restriction |
| Platform pause | `NONE/PAUSED_BY_SUBSCRIBER` | `PAUSED_BY_PLATFORM` or `EXIT_ONLY` | Risk/Compliance/Operations | Risk/compliance/operational trigger | Subscriber can override system restriction | Restriction event, incident and reason | “Trading restricted”; remaining allowed actions |
| Platform lift restriction | Restriction state | `NONE` or preserved subscriber `PAUSED` | Authorized Operations/Risk/Compliance | Trigger resolved | Override without evidence | Lifting event and approver | Show resolved/recommend resume |
| Operational block | `HEALTHY/DEGRADED` | `BLOCKED` | Exchange/Trading service | Dependency fail or circuit breaker | UI marks blocked solely from refresh failure | Health event and dependency evidence | “New entries unavailable”; monitoring detail |
| Health recovery | `DEGRADED/BLOCKED/UNKNOWN` | `HEALTHY` or `DEGRADED` | Health monitor | Repeated success or authoritative health evidence | Immediate full recovery after one success | Health transition event | Show recovered status and pending checks |

### 3.3 Termination

| Transition | Initial | Next | Authority | Preconditions | Forbidden | Audit | Cancel/retry |
|---|---|---|---|---|---|---|---|
| Request termination | `ACTIVE/PAUSED/PROVISIONED` | `TERMINATION_REQUESTED` | Subscriber or Operations | No prior irreversibly final closure | Termination while reconciliation unknown? | Termination request ID, reason, timestamp | Cancel only until first irreversible close per policy |
| Block entries | `TERMINATION_REQUESTED` | entry intent irrelevant; system restriction `EXIT_ONLY` | Subscription service | Request accepted | Allow new entries | Intent/restriction event | No resumption unless termination cancelled |
| Cancel termination | `TERMINATION_REQUESTED` before closure | Previous lifecycle/intent policy | Subscriber or Operations | Policy permits and no close began | Cancel after fills/partial irreversible closure | Cancellation event | Resume intent only with owner policy |
| Begin termination | `TERMINATION_REQUESTED` | `TERMINATING` | Operations/Automated close workflow | Open orders/positions/obligations enumerated | Begin while financial reconciliation blocked | Closure plan and operation IDs | Manual intervention if unresolved |
| Termination final | `TERMINATING` | `TERMINATED` | Operations service after reconciler | Pending orders resolved, positions reconciled, fees/obligations posted, residual capital known | Final before any reconciliation item | Final reconciliation event and statement reference | No duplicate close/termination |
| Termination failure | `TERMINATING` | Incident `OPEN` + lifecycle stays `TERMINATING` or `FAILED` by policy | Operations/Trading/Incident service | Durable failed closure item | Terminate silently or release partial capital | Incident and failed step | Manual intervention/retry step only |

### 3.4 Position close lifecycle

| Transition | Initial | Next | Authority | Precondition | Forbidden | Durable event/audit | Subscriber action |
|---|---|---|---|---|---|---|---|
| Create close request | `OPEN/EXIT_ONLY/PARTIALLY_CLOSED` | `CLOSE_REQUESTED` | Subscriber or subscription closure workflow | Ownership/custody policy allows close | Direct close for unsupported Model B if policy disallows | Close request ID, quantity, order type, idempotency key | Cancel before accepted order if policy permits |
| Duplicate close | `CLOSE_REQUESTED/CLOSING` | Same operation | Position/Order service | Same close key/order | Create second close order | Return original close/request/venue IDs | “Close already requested”; view status |
| Accepted by venue | `CLOSE_REQUESTED` | `CLOSING` | Venue/Execution service | Venue acknowledges accepted order | Mark closing without venue acknowledgment | Venue acknowledgment and order ID | View pending progress |
| Order reject | `CLOSE_REQUESTED/CLOSING` | `CLOSE_REJECTED` | Venue/Execution service | Venue/validation rejection evidence | Silently retry indefinitely | Rejection code and evidence | Review/correct and retry with new or same approved key |
| Cancel close | `CLOSE_REQUESTED/CLOSING` if venue permits | `CLOSE_CANCELLED` or residual `OPEN/EXIT_ONLY` | Subscriber/Operations | Venue cancel accepted or no fill | Claim canceled after partial fill | Cancel acknowledgment and residual quantity | Stop/cancel action and refresh |
| Partial fill | `CLOSING` | `PARTIALLY_CLOSED` | Fill reconciliation | Fill received, residual quantity remains | Show CLOSED | Fill event: filled quantity, residual, price, fees | Show partial status and next action |
| Further fill | `PARTIALLY_CLOSED` | `CLOSING` or `PARTIALLY_CLOSED` | Execution service | Residual open and additional fill | Overwrite residual quantity | Append-only fill event | View remaining quantity |
| Final reconciliation | `CLOSING/PARTIALLY_CLOSED` | `CLOSED` | Reconciler | No residual quantity, fills/fees/realized P&L posted | Close without ledger reconciliation | Final fill/reconciliation/ledger events | “Closed”; statement/realized P&L |
| Disagreement | Any close state | `RECONCILIATION_REQUIRED` | Position reconciliation service | Venue and local state differ | UI chooses either side without evidence | Disagreement snapshot and case ID | No duplicate close; support/operations intervention |

The current code allows only sample `CLOSING` for eligible positions and forbids Model B direct closure (`backend/routes/subscriber_routes.py:360-370`). Partial fill and close rejection states are proposed, not implemented.

### 3.5 Exchange connection and revocation

| Transition | Initial | Next | Authority | Precondition | Forbidden | Audit/recovery | Subscriber-visible behavior |
|---|---|---|---|---|---|---|---|
| Begin connect | `NOT_CONNECTED` | `CONNECTING` | Subscriber | Verified account/session | Browser receives credentials or secret values | Connection attempt ID | Pending: verify provider |
| Verify | `CONNECTING` | `VERIFYING` | Provider/secret service | Credentials accepted structurally | Mark verified before permission test | Credential fingerprint, permissions test | “Checking permissions” |
| Connected | `VERIFYING` | `CONNECTED` | Exchange health service | Ownership and required scopes verified | Present connected after only API response | Provider account/permission evidence | “Connected”; owner label |
| Degraded | `CONNECTED` | `DEGRADED` | Health monitor | Verified service degradation | Infer degraded from refresh failure | Health dependency event | “Limited”; retain monitoring |
| Reauth | `CONNECTED/DEGRADED/CONNECTION_FAILED` | `REAUTH_REQUIRED` | Exchange/Auth service | Revoked/expired/insufficient scope | Secret/permission remains implicitly valid | Reauth reason and event | Reconnect action |
| Disconnect revoke start | `CONNECTED/DEGRADED` | `REVOCATION_REQUESTED` | Subscriber or Operations | User confirmation and risk impact shown | Silent revoke | Revoke operation ID | Confirmation impact summary |
| Revoke provider | `REVOCATION_REQUESTED` | `REVOKING` | Credential/Provider service | Durable revoke request | Retry provider revoke after unknown provider result without reconciliation | Attempt/event | “Revoking…” |
| Revoke complete | `REVOKING` | `REVOKED` | Reconciliation service | Provider and secret state confirmed | Mark revoked solely on UI success | Provider and secret evidence | “Revoked”; cannot trade with account |
| Revoke unknown | `REVOKING` | `RECONCILIATION_REQUIRED` | Reconciliation service | Provider result unknown | Mark revoked or active | Case and provider reference | “Revoke status uncertain”; no duplicate revoke |
| Exchange unavailable | `CONNECTED/DEGRADED` | `CONNECTION_FAILED` | Health/Trading service | Authoritative exchange outage/permission failure | Auto-liquidate merely for disconnect | Health incident | Stop entries/orders per policy; show open exposure |

### 3.6 Exchange-disconnection policy proposal

Until owner approval, use this policy boundary:

| Area | Proposed behavior |
|---|---|
| New entries | Block immediately; execution intent may remain subscriber-enabled but system restriction becomes `BLOCKED`/`EXIT_ONLY`. |
| Pending entry orders | Stop adding new orders; policy owner decides cancel immediately or retain with a venue-aware cancellation deadline. |
| Protective orders | Retain where technically possible; mark unconfirmed protection and require re-registration if venue/session changes. |
| Existing positions | Do not auto-liquidate by disconnect alone. Continue authorized monitoring and expose unresolved quantity/P&L. |
| Open exits | Reconciliation must determine whether exit orders remain active, partially filled or canceled. |
| Exchange revocation | Stop new entries and pending entry orders; do not infer that positions are closed. Apply the approved termination/risk policy. |

This is **PROPOSED / RECOMMENDED**, not approved.

## 4. Scenario validation results

| Scenario | Proposed normalized outcome | Subscriber-visible result | Guard/approval dependency |
|---|---|---|---|
| Normal activation | Lifecycle `REQUESTED` -> `ACTIVE`; Approval `APPROVED/NOT_REQUIRED`; Financial `RESERVED -> SETTLED`; Provisioning `PROVISIONED`; intent `ENABLED`; health `HEALTHY` | Request ID, fees, reserved/settled evidence, activation receipt | D-04/D-05/D-06; **OPEN** |
| Approval rejection | Lifecycle `REQUESTED`, approval `REJECTED`, financial `NOT_STARTED`, provisioning `NOT_STARTED`, intent `PAUSED`, health unknown/not relevant | Rejection reason and appeal/correct action | Reviewer assignment and expiry policy; D-02/D-05 |
| Payment timeout | Lifecycle `REQUESTED`; financial `RECONCILIATION_REQUIRED`; provision `NOT_STARTED`; no ACTIVE | “Status unknown”; refresh status; no duplicate submit | D-05 idempotency/provider reconciliation |
| Duplicate submission | Idempotency key matches existing operation; original state/ID returned | “Already submitted”; no duplicate charge or reserve | D-05/D-06 |
| Settlement success, provision failure | Financial `SETTLED`; Provisioning `RETRYABLE_FAILURE` or `FAILED`; lifecycle remains `REQUESTED/FAILED` by policy | Show success and failure separately; settlement remains visible | D-05 refund/reversal policy |
| Provisioning retry | Provisioning `PENDING/RETRYABLE_FAILURE`; no new financial operation or reserve | “Retrying provisioning”; attempt and next-retry time | No duplicate financial key |
| Pause, pending entry orders | Lifecycle `ACTIVE`; intent `PAUSED`; system restriction maybe `EXIT_ONLY`/platform pause; pending entry order policy explicit | “Entries paused”; show whether orders are cancelled/retained | D-07/D-09 |
| Pause, open positions | Lifecycle `ACTIVE`; intent `PAUSED`; protection/risk behavior explicit; financial unchanged | “Entries paused; positions and protective orders remain…” only if approved | D-07 |
| Termination, unresolved orders | Lifecycle `TERMINATION_REQUESTED -> TERMINATING`; intent `PAUSED`/restriction `EXIT_ONLY`; financial/position reconciliation pending | Closure progress and unresolved items | D-08/D-09 |
| Exchange disconnection | Operational health `BLOCKED/DEGRADED`; intent unchanged; system restriction blocks entries; positions remain open | “Exchange unavailable”; exact order/position impact | D-12 |
| Partial position closure | Position `PARTIALLY_CLOSED`, residual quantity visible, execution status fill history | Filled/residual quantity, fees, remaining close action | D-09 |
| Exchange revocation, active subscription | Connection `REVOKED/RECONCILIATION_REQUIRED`; lifecycle remains active until approved risk/termination policy | Stop entries; show open positions and revocation impact | D-12/D-08 |
| Ledger/provider disagreement | Financial `RECONCILIATION_REQUIRED`; freeze duplicate money operations and close-sensitive actions by policy | “Reconciliation in progress”; case/support | D-10/D-05 |

## 5. Transition authority, confirmation and security controls

| Operation | Subscriber confirmation | Reauthentication | Idempotency | Audit evidence | Operational intervention |
|---|---|---|---|---|---|
| Subscription request | Required: account, allocation, fees, risk/cancellation terms | Proposed for high-risk or changed account | Required | Request, disclosures, account, strategy, key | Eligibility/reviewer where required |
| Review approval | No Subscriber action | Reviewer MFA/session | Required reviewer decision key | Assignment, evidence, reason | Reviewer queue |
| Reservation/payment | Explicit final confirmation | Required if product/security policy requires | Required operation key | Provider/ledger references | Payment reconciliation |
| Pause intent | Confirm if open orders/positions may be affected | Usually not | Intent version/key | Old/new intent and affected-order policy | Risk override may change restriction |
| Resume | Confirm if exchange/health not safe | Conditional | Intent version/key | Old/new intent and health evidence | Risk/Operations block |
| Termination | Strong confirmation with position/order/fee summary | Recommended/required by owner | Required termination key | Plan, positions, orders, obligations | Operations/Trading on failure |
| Position close | Confirm quantity/order type/residual risk | Conditional for high-risk | Required close key | Request, venue ack, fills, fees, reconciliation | Exchange/Trading intervention |
| Exchange revoke | Confirm open subscription/position impact | Required to protect credentials | Required revoke key | Provider and secret-state evidence | Security/Operations |
| Ingestion rule save | Confirm if `autoExecute` changes | Conditional high-risk setting | Patch/version key | Old/new rule and result | Risk/Security review if approved |
| Statement download | No financial mutation | Session auth | Read-only; no duplicate | Owner scope and export record | Report reconciliation if unavailable |

## 6. Subscriber route readiness matrix

| Route | User purpose | Actions | Data/control classification | Readiness | Unresolved dependencies |
|---|---|---|---|---|---|
| `/` | Public marketing | Read/navigation | Read-only | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Public route role and auth redirect distinction |
| `/login`, `/register`, `/forgot-password` | Authenticate/recover | Mutating auth | Security | BLOCKED BY SECURITY/IDENTITY CONTRACT | Forgot page absent; MFA/recovery policy |
| `/onboarding` | Complete account setup | Local fields + server registration/consent | Mostly mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | Mandatory fields, consent retention, `/overview` destination |
| `/participation/setup` | Select custody/participation mode | Local selection | Mutating intent | BLOCKED BY PRODUCT DECISION | Economic/custody model, persistence |
| `/overview` | Subscriber summary | Navigate/read | Read/mutating links | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Canonical home D-01 and authoritative balances |
| `/dashboard` | Alternate dashboard | Read/navigate | Read-only | BLOCKED BY PRODUCT DECISION | Retain, redirect or persona repurpose |
| `/marketplace` | Discover strategies | Search/filter/disclose/subscription CTA | Mutating action | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Canonical path, allocation, approval/payment |
| `/marketplace/[id]` | Review strategy evidence | Read, compare, begin subscribe | Read/mutating navigation | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Authoritative listing/provenance and canonical review |
| `/marketplace/compare` | Compare strategies | Read selections | Read-only | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Selection persistence, data provenance |
| `/marketplace/[id]/subscribe` | Confirm subscription | Account/allocation/disclosures/confirm | Mutating | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Allocation, API, state, reserve/settle, provisioning |
| `/strategies` | View own subscriptions | Read/open/pause/terminate context | Read/mutating | BLOCKED BY PRODUCT DECISION | D-03 and whether route is Subscriber-only |
| `/strategies/[subscriptionId]` | Manage subscription | Read/pause/resume/terminate | Mutating | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Lifecycle, open positions, order policy, auth/idempotency |
| `/portfolio` | Portfolio overview | Read/navigate | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Equity/P&L source and freshness |
| `/portfolio/positions` | List positions | Filter/open | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Position source and reconciliation |
| `/portfolio/positions/[id]` | Inspect/close position | Read/request close/cancel if allowed | Mutating | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Close lifecycle, custody model, venue/exchange |
| `/signals` | Monitor incoming signals | Filter/search/inspect/resync | Mostly read | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Mark research/live, transport/freshness |
| `/signals/evaluate` | Evaluate research signal | Input/run/retry | Mutating research action | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | No trade execution without separate entitlement |
| `/external-signals` | Configure/investigate external feeds | Read/test/approve/rules/save | Mixed | BLOCKED BY SECURITY/IDENTITY CONTRACT | User ownership, auto-execute and durable rule authority |
| `/executions` | Review fills/orders | Read/filter | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Execution and fill ledger source |
| `/capital` | View/act on capital | Read/navigate/deposit/withdraw only if owned | Read/mutating by policy | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Balance, reserve, movement model |
| `/capital/allocations` | Review/edit allocations | Read/edit if approved | Mutating | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | D-04 allocation model |
| `/capital/pools/[id]` | Review pool | Read/join/redeem if approved | Read/mutating | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | NAV/units/ledger |
| `/performance` | Analyze returns | Read/change period/export | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | TWR/MWR/XIRR/drawdown methodology |
| `/analytics` | Operational/product analytics | Read/filter/retry | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Separate platform vs account analytics |
| `/transactions` | Review ledger history | Read/filter/export | Read-only | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Ledger and transaction reconciliation |
| `/statements` | Download statements | Download/read | Mutating/export | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Real statement generation, reconciliation, retention |
| `/incidents` | View/acknowledge account incidents | Read/filter/acknowledge | Mutating acknowledgement | BLOCKED BY SECURITY/IDENTITY CONTRACT | Account ownership and incident authority |
| `/account/exchanges` | Manage exchange connections | Connect/revoke/reconnect | Mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | Credential, revoke, pending orders/open positions |
| `/account/profile` | Manage profile | Read/edit/save | Mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | UID owner and profile source |
| `/account/security` | Password/MFA/session/security history | Mutating controls/inert by source | Security | BLOCKED BY SECURITY/IDENTITY CONTRACT | Entire security scope |
| `/account/preferences` | Personal preferences | Read/edit/save | Mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | Owner scoping and durable shared preferences |
| `/settings` | Configure account | Tab/read/update | Mixed | BLOCKED BY SECURITY/IDENTITY CONTRACT | Tab persistence and role entitlements |
| `/settings/verification` | Complete identity/Creator/role verification | Read/edit/upload/resubmit/appeal | Mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | Separate Subscriber/Creator/Reviewer workflows |
| `/creator/verification` | Creator qualification | Read/edit submit | Mutating | BLOCKED BY PRODUCT DECISION | Creator-only route and role gate |
| `/reviewer/queue` | Review marketplace cases | Read/approve/reject | Mutating | BLOCKED BY SECURITY/IDENTITY CONTRACT | Reviewer assignment and audit |

Additional terminal routes:

| Route | Readiness | Reason |
|---|---|---|
| `/dashboard` | BLOCKED BY PRODUCT DECISION | Ambiguity with `/overview` |
| `/market-intelligence` | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Live and mock feeds coexist; label provenance |
| `/backtesting` | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Submit currently omits visible asset/capital/date fields |
| `/community` | BLOCKED BY PRODUCT DECISION | Shared/social entitlement and financial claim semantics |
| `/academy` | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Progress source and entitlement |
| `/tournaments` | BLOCKED BY FINANCIAL/OPERATIONAL CONTRACT | Prize/payment/settlement semantics |
| `/proofs` | DESIGN-READY WITH EXPLICIT ASSUMPTIONS | Evidence claims require provenance |

## 7. UX dependency register

| Dependency | Classification | Blocked routes/work | Required decision |
|---|---|---|---|
| Canonical landing | BLOCKING | `/`, `/overview`, `/dashboard`, auth/onboarding | D-01 |
| Role navigation/security | BLOCKING | All role-sensitive routes and shell | D-02 |
| Subscription workspace meaning | BLOCKING | `/strategies*`, marketplace review | D-03 |
| Allocation economics | BLOCKING | Subscribe/review/capital/allocations | D-04 |
| Approval/payment/reservation | BLOCKING | Subscription and status screens | D-05 |
| State dimensions and transitions | BLOCKING | All subscription/position/financial actions | D-06–D-09 |
| Financial source and calculation | BLOCKING | Overview, portfolio, capital, performance, analytics, transactions, statements | D-10–D-11 |
| Exchange/credential policy | BLOCKING | Exchange, positions, subscription monitoring | D-12 |
| Security/identity/consent | BLOCKING | Login recovery, profile, security, verification | D-13–D-14 |
| Mobile and accessibility acceptance | CONDITIONAL | Shared shell, forms, tables, dialogs, chart alternatives | D-15 |

## 8. Updated D-01 through D-15 decision register

| ID | D-05 status | AF-006 correction | Owner evidence still required |
|---|---|---|---|
| D-01 | APPROVED | `/overview` canonical; `/dashboard` redirects; `/` public | Product Owner |
| D-02 | APPROVED WITH CONDITIONS | Role separation approved; Share routes listed; exceptional audited Administrator support | Product + Security/Identity + Engineering |
| D-03 | APPROVED | `/strategies*` is Subscriber own-subscription management | Product Owner |
| D-04 | APPROVED WITH CONDITIONS | Hybrid percentage-plus-cap; available capital base; USD/KES/EUR; bounds/FX/shortfall open | Product + Finance; Trading Operations |
| D-05 | APPROVED WITH CONDITIONS | Sequence and mandatory review approved; reserve/payment/reversal details open | Product + Finance; Engineering/Compliance/Trading |
| D-06 | OPEN | Dimensions, state names and forbidden transitions corrected in this report; approval required | Product + Engineering + Finance + Trading |
| D-07 | OPEN | Pause intent, pending orders, protective orders and exits remain unresolved | Product + Trading Operations |
| D-08 | OPEN | Termination/cancellation/financial/position reconciliation remain unresolved | Product + Trading Operations + Finance + Engineering |
| D-09 | OPEN | Complete position close lifecycle proposed; owner decision required | Trading Operations |
| D-10 | OPEN | Financial source/quality/cutoff register remains unresolved | Finance/Accounting + Engineering |
| D-11 | OPEN | Performance methodology remains unresolved | Finance/Data Engineering + Product/Compliance |
| D-12 | OPEN | Exchange and revocation state policy remains unresolved | Security + Trading Operations + Product/Engineering |
| D-13 | OPEN | Security scope remains unresolved | Security/Identity + Product/Engineering |
| D-14 | OPEN | Verification/consent lifecycle remains unresolved | Security/Identity + Compliance + Product/Engineering |
| D-15 | OPEN | Mobile and accessibility acceptance remains unresolved | Design/Accessibility + Product + Engineering |

## 9. Decisions still requiring owner approval

The owner-approved items are D-01, D-02, D-03 and D-04. D-05 sequence and mandatory review are approved; the remaining financial mechanics stay open. Every P0/P1 item below remains open:

1. D-04 minimum/maximum caps, shortfall and FX precision.
2. D-05 reserve timing, capital mode, unknown-payment reconciliation and provisioning-failure reversal.
6. D-06 corrected independent state dimensions and valid transitions.
7. D-07 pause behavior for entries, exits and open positions.
8. D-08 termination cancellation, close and residual-capital policy.
9. D-09 close rejection, partial fill, cancellation and final reconciliation.
10. D-10 authoritative financial source, quality, timestamp and rounding register.
11. D-11 gross/net/TWR/MWR/XIRR/drawdown methodology.
12. D-12 supported exchanges and disconnection/revocation behavior.
13. D-13 security/MFA/session/recovery scope.
14. D-14 verification and consent policy.
15. D-15 device/browser/accessibility acceptance.

## 10. Repository baseline and evidence limitations

- Branch: `feature/af-ai-initiative`
- HEAD: `50ca7561281430ac4df9ed58e509d80a2c244998`
- Worktree: dirty; no cleanup or source change was performed.
- No tests, builds, endpoint calls, browser checks, databases, deployments or external services were used.
- Corrected states and interactions are proposed contracts; no source implementation establishes all of them.
- The existing lifecycle type defines only `PENDING`, `PROVISIONING`, `ACTIVE`, `TERMINATION_REQUESTED`, `CLOSED`, `FAILED` (`src/lib/subscriber/types.ts:62-75`).
- Existing position type includes `OPEN`, `EXIT_ONLY`, `CLOSING`, `CLOSED`, `RECONCILIATION_REQUIRED`; it does not include close request/rejection/cancel/partial-close states (`src/lib/subscriber/types.ts:86-99`).
- Execution status types include acknowledgement, partial fill, cancellation, rejection and failure, but UI close orchestration is not implemented (`src/lib/subscriber/types.ts:116-125`).
- AF-005 remains the decision baseline. AF-006 supplies corrections and readiness classification only.
