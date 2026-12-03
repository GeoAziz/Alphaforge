# AlphaForge Subscriber — Product Decision Resolution Addendum

**Baseline:** AF-SUBSCRIBER-UX-001 through AF-SUBSCRIBER-UI-002  
**Date:** 2026-11-27  
**Status:** OWNER DECISION RECORD — PARTIAL APPROVAL  
**Execution boundary:** Structural, non-operational Subscriber UI only; financial, trading, exchange, identity, backend, schema, migration, and production changes are not authorized.

## 1. Approval record

| ID | Owner | Response | Approved wording | Status |
|---|---|---|---|---|
| D-01 | Product Owner | Approve | `/` remains public; `/overview` is the canonical authenticated Subscriber home; `/dashboard` redirects to `/overview`; login and completed onboarding return to the canonical home. | **APPROVED** |
| D-02 | Product Owner | Approve | Maintain four formal roles and dedicated navigation. Subscriber may receive shared/read-only routes for Market Intelligence, Backtesting, Community, Academy, Tournaments, External Signals and Proof Center. Creator, Reviewer and Administrator routes remain separate. | **APPROVED WITH CONDITIONS** — Section 8 support-access proposal approval is reported by the user; emergency exceptions, notification exceptions, and audit-retention conditions remain. |
| D-03 | Product Owner | Approve | `/strategies` and `/strategies/[subscriptionId]` represent Subscriber own-subscription management; Creator strategy authoring remains separate. | **APPROVED** |
| D-04 | Product Owner; Finance/Accounting; Trading Operations | Approve | Hybrid allocation is approved: Subscriber sets a percentage with a maximum currency cap. Eligible base is available capital. Multiple strategies may share one account. Allocation changes require confirmation. Supported currencies are USD, KES and EUR. | **APPROVED WITH CONDITIONS** — Section 8 allocation proposal approval is reported by the user; proposed initial limits, available-capital accounting, FX, fee, and risk-buffer conditions remain gated before enablement. |
| D-05 | Product and Finance | Partially approve | The approved sequence is: request creation -> eligibility -> marketplace approval -> capital reservation -> payment authorization -> settlement -> provisioning -> activation. All subscriptions require marketplace approval. | **APPROVED WITH CONDITIONS** — Section 8 payment/provisioning proposal approval is reported by the user; reservation expiry, Model A/B funding mechanics, reconciliation evidence, and exception handling remain gated. |
| D-06 | Product, Engineering, Finance and Trading Operations | Approve (reported by user) | Section 8 D-06 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-07 | Product and Trading Operations | Approve (reported by user) | Section 8 D-07 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-08 | Product and Trading Operations | Approve (reported by user) | Section 8 D-08 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-09 | Trading Operations | Approve (reported by user) | Section 8 D-09 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-10 | Finance/Accounting and Engineering | Approve (reported by user) | Section 8 D-10 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-11 | Finance/Data Engineering | Approve (reported by user) | Section 8 D-11 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-12 | Security and Trading Operations | Approve (reported by user) | Section 8 D-12 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-13 | Security/Identity and Engineering | Approve (reported by user) | Section 8 D-13 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-14 | Security/Identity and Compliance | Approve (reported by user) | Section 8 D-14 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |
| D-15 | Design/Accessibility and Product | Approve (reported by user) | Section 8 D-15 proposal, including its stated conditions. | **APPROVED WITH CONDITIONS — owner approval reported by user; see §9** |

## 2. D-04 conditions still blocking operational enablement

1. Minimum and maximum percentage.
2. Minimum and maximum currency cap.
3. How available capital is recalculated after multiple strategy commitments.
4. Whether a partial allocation is permitted when requested effective allocation exceeds available capital.
5. How changes after activation are effective if account equity or available capital falls.
6. Base-currency and FX conversion rounding.
7. Fee inclusion and profit-sharing treatment.
8. Conflict priority when multiple strategies consume one account.

## 3. D-05 conditions still blocking operational enablement

1. Reserve timing relative to approved marketplace review.
2. Internal reservation versus external payment, or both.
3. Final-charge and refund/reversal timing.
4. Payment reconciliation owner.
5. Safe retry key behavior for payment timeout.
6. Settlement succeeds, provisioning fails: reverse/refund automatically, retry provisioning only, or hold for support.

Mandatory marketplace review and the request-to-activation sequence are already approved and must not be reopened as unresolved implementation questions.

## 4. UI implication

The shell and dashboard specifications may proceed only as structural, not operational:

- `/overview` may be specified as the canonical landing.
- `/strategies*` may be designed as own-subscription management.
- Subscription review may display a percentage-plus-currency-cap allocation concept.
- Capital/position actions remain disabled or reconciliation/blocked until D-04 through D-12 close.
- Creator, Reviewer and Administrator surfaces remain role-separated.

## 5. Recommended condition-closure session

The conditional proposal wording has been approved as reported in section 9. The next session should close the remaining evidence and implementation conditions—not reopen approved wording without an explicit amendment:

1. D-10 authoritative source mapping, reconciliation tolerances, and freshness thresholds.
2. D-04 allocation ledger semantics, risk limits, FX source/expiry, fees, and account buffer.
3. D-05 reservation expiry, Model A/B funding paths, payment reconciliation and failure recovery.
4. D-06–D-09 provider-specific lifecycle, pause, termination, close, and exception procedures.
5. D-12 exchange permissions and venue-confirmed disconnection/protection behavior.
6. D-13/D-14 security thresholds, jurisdictional verification, privacy, retention and appeals.
7. D-11 valuation and performance evidence before any production reporting claim.
8. D-15 release matrix and accessibility acceptance evidence.

## 6. Dependency-ordered resolution plan

| Priority | Decisions | Owner | Required evidence |
|---|---|---|---|
| P0 — 1 | D-10 financial source of truth | Finance/Accounting and Engineering | Ledger architecture, source system, reconciliation, timestamps, stale/missing behavior and rounding |
| P0 — 2 | D-04 allocation completion | Product, Finance/Accounting and Trading Operations | Limits, concurrency, shortfall, partial deployment, FX and fee treatment |
| P0 — 3 | D-05 financial mechanics | Product and Finance | Reserve timing, capital/payment mode, reversal, idempotency and unknown payment |
| P0 — 4 | D-06–D-09 lifecycle and closures | Product, Engineering, Finance and Trading Operations | Independent state transitions, pause, termination, residual capital and position-close policy |
| P0 — 5 | D-12 exchange safety | Security and Trading Operations | Credential, disconnection, pending order, protective order and position treatment |
| P1 — 1 | D-13 security/identity | Security/Identity and Engineering | MFA, session revocation, lockout, support access and reauthentication |
| P1 — 2 | D-14 verification/consent | Security/Identity and Compliance | Mandatory evidence, versioning, retention, rejection and appeal |
| P1 — 3 | D-11 performance/reporting | Finance/Data Engineering, Product and Compliance | TWR/MWR/XIRR, gross/net, drawdown and valuation period |
| P1 — 4 | D-02 exceptional Administrator support | Product, Security/Identity and Engineering | Scope, approval, audit and session/token handling |
| P2 | D-15 accessibility/release | Design/Accessibility, Product and Engineering | Viewport/browser matrix, WCAG 2.2 AA, AT and QA acceptance |

## 7. Governance rules

- An approved policy is not reopened solely because an engineering implementation is convenient.
- Silence or lack of owner response is `OPEN — DECISION REQUIRED`, never approval.
- Rejected, deferred and conditional decisions must retain the named owner and evidence requirement.
- Separate approved policy from proposed implementation mechanics.
- UI-002 continues structurally during decision closure. It may specify component hierarchy, layout, copy structure and non-operational states.
- Mutating financial, trading, exchange and identity controls remain blocked until the applicable contract is approved.

## 8. Conditional policy proposals

The wording below was proposed for owner review. On 2026-11-27, the user confirmed that all named owners approved these exact proposals. This is recorded as user-reported approval; individual owner sign-offs are not attached. The section 1 register reflects that report. Conditions and deferred implementation details stated below remain binding; approval of this wording does not approve any unstated value, operational procedure, or amendment to previously approved policy.

### D-02 — Exceptional Administrator support access

**Proposed wording:** Exceptional support access is just-in-time, limited to an approved support ticket and the minimum necessary account scope, time-boxed, and read-only by default. Require dual approval by Security and the Support Lead, or an explicit Subscriber grant under a separately approved consent flow. Block financial, trading, and credential mutations through support access. Notify the Subscriber when access is active where practicable, and retain a tamper-evident audit record of requester, approvers, purpose, scope, start/end time, and actions. Any emergency exception, Subscriber notification exception, and audit-retention period require explicit Security/Compliance approval.

### D-04 — Allocation completion

**Proposed wording:** Use the approved percentage-plus-currency-cap model. For initial limits, propose 1%–100% in 1% increments, with minimum caps of USD 100, EUR 100, or KES 15,000 and a maximum bounded by available capital and an approved strategy risk limit. Product, Finance/Accounting, and Trading Operations must approve these numeric limits before they are enabled.

Define `availableCapital` as a ledger-derived spendable amount: settled account equity less active allocation commitments, active reservations, pending withdrawals, and the approved fee/risk buffer. The ledger contract must ensure these encumbrances are mutually exclusive or otherwise counted exactly once; `allocatedCapital` must not also include amounts separately counted as reservations.

Calculate the requested allocation as `min(accountEquity * percentage, currencyCapConvertedToAccountBaseCurrency)`. Reject the request, without partial deployment, if it exceeds `availableCapital`; return the exact shortfall and require the Subscriber to submit a new confirmed amount. Recalculate and reserve atomically to prevent concurrent over-allocation. Each account has one base currency. If conversion is needed, show the quote and expiry before confirmation; if it expires before authorization, obtain a new quote and reconfirm rather than silently repricing. Finance must approve quote source, rounding, and supported currency precision.

An equity decrease does not force-liquidate existing positions under this proposal. It blocks or caps new entries to the currently available, risk-approved amount. Allocation changes affect future entries and do not silently resize or close existing positions. Bill platform fees separately from trading capital. The proposed performance-fee basis is net realized profit above a high-water mark; Finance/Compliance must define the fee calculation and crystallization rules. Prioritize protective and position-reducing orders over new entries. Define any account safety buffer and new-entry ordering rule with Trading Operations before activation; do not treat an unspecified 5% buffer as approved.

### D-05 — Reservation, payment, and provisioning completion

**Proposed wording:** Preserve the approved order: request, eligibility, marketplace approval, reservation, payment authorization, settlement, provisioning, activation. Reserve only after approval. A proposed 30-minute reservation expiry may be used only after Finance approves the expiry and the system has a durable way to release it; expiry requires a fresh eligibility check and new authorization.

Keep trading-capital reservation separate from external payment authorization for platform or Creator fees. Model A and Model B funding mechanics must be specified separately. Payment retries use a server-validated idempotency key scoped to the Subscriber, request, and immutable payment intent; a timeout triggers reconciliation of that intent, never a blind second charge.

If provisioning fails before settlement, void the authorization and release the reservation only after the provider confirms the outcome. If settlement succeeds but provisioning fails, retry the same idempotent provisioning operation under a bounded retry policy. Do not automatically refund or reverse settled funds while provisioning, orders, or ledger state are unresolved. After retries are exhausted, hold the case in reconciliation-required status; Finance decides and records any reversal/refund after confirming the financial and operational effects. A successful refund or reversal must itself be reconciled before the case is marked resolved.

**Approval dependency:** “Capture upon activation” would change the approved settlement-before-provisioning sequence. Do not adopt that wording unless Product and Finance explicitly approve an amendment to D-05.

### D-06 — Independent lifecycle and recovery dimensions

**Proposed wording:** Represent approval, funding, provisioning, operational intent, restrictions, protection, and reconciliation as separate authoritative dimensions. At minimum, approval distinguishes pending, approved, rejected, and expired; funding distinguishes unreserved, reserved, authorized, settled, release/refund pending, and reconciliation required; provisioning distinguishes not started, in progress, retryable failure, provisioned, and terminal failure; operational intent distinguishes enabled, subscriber-paused, system-paused, termination requested, terminating, and terminated.

Derive entry permission from those dimensions and current safety controls rather than allowing a separately stored permission flag to drift out of sync. Do not treat a retryable provisioning failure as terminal subscription failure. Unknown provider or payment outcomes enter reconciliation-required state and cannot be reported as success or safely retried until reconciled.

### D-07 — Pause

**Proposed wording:** Subscriber pause blocks new entries immediately at the application’s trusted decision point and requests cancellation of pending entry orders. Cancellation remains pending until confirmed by the venue; unresolved order state blocks resume. Pause does not close positions. Preserve protective orders where their status is known and supported; otherwise show protection as unknown/degraded and escalate according to the approved operational procedure. Make position closure a separate, explicitly confirmed action, not part of Pause.

### D-08 — Termination and residual capital

**Proposed wording:** Termination immediately blocks new entries and begins cancellation/reconciliation of pending entry orders. It does not automatically liquidate positions. Closing positions is a separate, explicitly confirmed workflow governed by D-09; do not preselect or default to “Market Now.” Keep the subscription in terminating/wind-down state while orders, positions, fees/PnL, or ledger entries remain unresolved. Release confirmed residual capital only after venue and ledger reconciliation. For Model B, NAV redemption requires a separately approved valuation, timing, and settlement contract. Emit a termination statement only from reconciled authoritative records.

If a graceful-exit window is offered, Trading Operations must define its duration, order behavior, expiry handling, and Subscriber notification before it is exposed.

### D-09 — Position closure

**Proposed wording:** Track each close request with a durable idempotency key and venue order reference. Treat partial fills as remaining exposure and size protective orders to confirmed remaining quantity where supported. Retry only after the venue confirms rejection or cancellation. If order outcome is unknown or timed out, reconcile the existing order before any retry; never submit a duplicate close blindly. Do not escalate order type automatically unless Trading Operations approves the exact bounded policy. A position is not shown as closed or termination-complete until venue position and internal execution/ledger records reconcile to zero. If closure remains unresolved, retain the position as open/unknown, alert the Subscriber and Trading Operations, and require operational intervention.

### D-10 — Financial source of truth and reconciliation

**Proposed wording:** Use an auditable double-entry internal ledger as the authority for platform reservations, sub-allocations, fees, and settlement obligations. Use venue-confirmed fills and statements as evidence for exchange executions and balances; derive positions from fills and reconcile them against venue snapshots. For Model B, use a governed pool-unit/NAV record with an explicitly approved valuation source and reconciliation process. No client-supplied balance is authoritative.

Define freshness thresholds by source and risk before enabling new entries or allocation changes. A delayed or disagreeing source is visibly marked stale/reconciliation-required; block affected mutations until resolved, while preserving safe read-only access. Reconciliation must be idempotent and auditable. Finance/Accounting and Engineering must approve source ownership, mismatch tolerances, rounding, correction entries, and operational escalation. A 60-second polling/sweep interval is a proposal only, not a freshness or safety guarantee.

### D-11 — Performance and reporting

**Proposed wording:** Report strategy-comparison performance using TWR and Subscriber personal investment return using MWR/XIRR, with each metric labeled and its methodology available. Default to net returns; define included trading fees, funding costs/credits, and profit-share, and explicitly state whether taxes are excluded. Show gross only as a separately labeled view. Define mark-to-market source, valuation timestamps, missing-data behavior, and drawdown methodology. Treat 24H as a rolling period; align calendar periods such as 7D, 30D, 90D, and YTD to a stated timezone. Suppress or mark metrics non-authoritative when valuation inputs are stale or unreconciled. Finance, Data Engineering, Product, and Compliance must approve these definitions before performance is used as a production claim.

### D-12 — Exchange credentials and disconnection

**Proposed wording:** Accept only read/trade credentials with no withdrawal or transfer permission; encrypt credentials using the approved key-management service and never reveal stored secrets. On disconnection or revocation, block new entries, stop blind retries, and mark provider-dependent order, position, and protection states unknown until verified. Do not claim that exchange-native protective orders remain active unless the venue confirms them. Clearly distinguish confirmed venue-native protection from unavailable platform-managed exits. Reconnection requires credential validation and reconciliation of orders, fills, positions, and protection before entries resume; notify the Subscriber and Trading Operations under the approved incident policy.

### D-13 — Authentication and sessions

**Proposed wording:** Require MFA for live-capital accounts and step-up authentication for exchange credential changes, allocation changes, termination, and other approved high-impact actions. Support WebAuthn and TOTP under a Security-approved recovery policy. Propose 24-hour idle and 7-day absolute session limits for Security review; revoke server-side sessions after password or MFA reset. Use progressive rate limiting and risk-based protections rather than an account-wide fixed lockout that could enable denial of service. Security/Identity must approve exact thresholds, alerts, recovery, session revocation, and reauthentication freshness before implementation.

### D-14 — Verification, consent, retention, and appeal

**Proposed wording:** Collect only the verification evidence required for the applicable jurisdiction and funding model. Define before launch which Model A volumes or Model B actions require verification; paper trading may remain available only if Compliance approves that boundary. Store versioned consent evidence with the minimum fields required to establish who accepted which document and when; treat IP-derived data as personal data and retain it only with an approved purpose and schedule. Block activation when required consent is absent or outdated.

Do not adopt a blanket seven-year retention period without jurisdictional/legal approval. Provide Subscriber-facing reason categories for rejection without exposing sensitive fraud-detection details. Define the appeal filing window separately from the decision SLA, including ownership, evidence, and outcome notice. Security/Identity and Compliance must approve these requirements.

### D-15 — Accessibility and device acceptance

**Proposed wording:** Set WCAG 2.2 Level AA as the release target for Subscriber web surfaces. Test responsive reflow from 320px upward, keyboard-only use, visible focus, screen-reader announcements, non-color status communication, zoom/reflow, and reduced motion. Define supported current browser/OS combinations and assistive-technology versions in a maintained release matrix; validate with automated checks plus manual acceptance by Design/Accessibility and Product. The proposed 1440px, 1280px, 768px, and 375px viewports are representative test points, not the complete responsive acceptance boundary.

### Approval and build gate

1. The user reports that all named owners approved the exact section 8 wording. Any amendment requires renewed approval from the affected owners; silence remains open.
2. Conditions explicitly requiring a later threshold, evidence, legal determination, venue procedure, or operational contract remain outstanding until separately recorded.
3. This reported policy approval does not authorize financial, trading, exchange, identity, migration, or production operations.
4. The user separately authorized structural, non-operational Subscriber UI implementation. That scope excludes live financial/trading behavior, sensitive mutations, and backend or schema changes.

## 9. Approval evidence and implementation authority

- **Decision approval evidence:** On 2026-11-27, the user stated: “I confirm every named owner approved the exact section 8 wording.” This report records the statement as user-reported multi-owner approval; it does not claim independent verification or attach individual owner sign-offs.
- **Implementation authority:** The user selected “Authorize structural, non-operational Subscriber UI only.” This authorizes structural Subscriber UI work within that scope; it does not authorize changes to financial, trading, exchange, identity, backend, schema, migration, or production behavior.
- **Remaining conditions:** Any numeric threshold, source-of-truth contract, operational procedure, legal requirement, or acceptance evidence expressly deferred in section 8 remains a gate for the affected operational feature.
