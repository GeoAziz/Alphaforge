# TV-RESEARCH-001 - Phase 2 Provisioning & Execution Readiness Plan

**Programme:** AlphaForge Research  
**Status:** READY FOR PROVISIONING; PHASE 2 NOT AUTHORIZED TO START  
**Decision Basis:** Revision 2 Conditional Acceptance - Research Foundation  
**Implementation Authority:** NOT GRANTED  
**Execution Boundary:** Research and documentation only

## 1. Purpose

This plan defines the remaining Revision 2 corrections, access and environment requirements, verification sequence, responsibilities, and measurable completion criteria for Phase 2 of TV-RESEARCH-001.

Phase 2 begins only after the named owners approve the provisioning checklist below. Provisioning of accounts or tools does not itself grant implementation, deployment, database, source-extraction, protocol-inspection, or broker-execution authority.

## 2. Targeted Corrections Required Before Execution

### 2.1 Architecture evidence consistency

- Separate publicly documented Supercharts capabilities from private implementation conclusions.
- Preserve TV-R13 distinctions by evidence class:
  - **DOCUMENTED:** supported by authoritative public documentation.
  - **OBSERVED:** reproduced as visible behavior in an authorized live environment.
  - **INFERRED:** a reasonable interpretation that remains a hypothesis.
  - **HYPOTHESIS:** an unverified private/topological model or implementation assumption.
- Reclassify server-side historical storage topology, internal market-data ingestion, private WebSocket protocol implementation, and split-path broker routing as hypotheses unless authoritative evidence exists.
- Remove any executive-summary language that implies private architecture is established where TV-R13 classifies it only as inferred or hypothetical.

### 2.2 AlphaForge engineering decisions

- Reclassify the following as candidate engineering directions pending independent architecture evaluation:
  - proposed WebSocket/FIX routing;
  - SharedWorker multiplexing;
  - normalized drawing storage;
  - and all other substantial AlphaForge divergences from observed TradingView behavior.
- Do not justify an AlphaForge divergence solely because a TradingView limitation was observed.
- Create or require an ADR for each approved substantial divergence. Each ADR must document:
  - alternatives considered;
  - trade-offs;
  - operational implications;
  - security and privacy implications;
  - verification criteria;
  - rollback or rejection conditions;
  - evidence dependencies.

### 2.3 TV-R17 evidence integrity

- Retain all 18 evidence packages.
- Preserve the separation among:
  - analytical visualizations;
  - conceptual architecture diagrams;
  - documented public behavior;
  - and live interaction captures.
- Do not promote any item to **VERIFIED** without reproducible live evidence.
- Use DevTools only in passive, authorized, read-only modes. Do not access private sessions or source, bypass restrictions, intercept secrets, or modify application state.
- Preserve the evidence provenance, environment, date/time, operator, scope, and reproducibility record for every package.

### 2.4 Documentation and revision control

- Preserve TV-R01 through TV-R17 and this plan as part of the same controlled research baseline.
- Record corrections made, affected files, affected claims, and reconciliation owner in a review log.
- Keep blocked activities marked as **BLOCKED** until their provision, authorization, and execution evidence are complete.
- Do not treat creation of a plan or evidence package as proof that the corresponding live test occurred.

## 3. Provisioning Requirements

### 3.1 Subscription tiers and accounts

The Phase 2 owner must identify and approve, before execution:

| Requirement | Required approval/evidence |
|---|---|
| Authorized TradingView research account(s) | Named account owners, credential handoff method, and applicable terms review |
| Subscription tier required for the gated feature under test | Tier confirmation, entitlement evidence, and test date |
| Separate account for restricted or control-path testing, if required | Account identity, tier, purpose, and owner approval |
| Paper Trading account or synthetic trade-test access | Authorization limited to simulation; no live broker connection |
| Any webhook/test endpoint receiver | Approved test-only endpoint, no production route |
| Access expiry and revocation procedure | Account/endpoint owner and revocation deadline |

No credential may be placed in source control, documentation, screenshots, or the evidence repository. Sensitive values must be redacted.

### 3.2 Test environments

The following environments must be available and recorded:

| Environment | Minimum requirement |
|---|---|
| Desktop | Primary authorized desktop browser, stable network, recording capability, and isolated browser profile |
| Tablet | One representative tablet or comparable responsive environment |
| Smartphone | One representative smartphone or comparable responsive environment |
| Browser matrix | Browser name, version, operating system, viewport, and device pixel ratio |
| Test-only integration environment | Isolated endpoint for synthetic webhooks and alerts, if applicable |

Desktop, tablet, and smartphone checks must be reproducible. Virtualized environments must be identified as virtualized.

### 3.3 Personnel and responsibility

Named personnel must be assigned before execution:

| Responsibility | Minimum assignment |
|---|---|
| Phase 2 Lead | Owns schedule, gates, stop criteria, and daily status |
| Primary Verification Operator | Executes the highest-priority evidence catalogue items |
| Secondary Verification Operator | Independently reproduces selected claims and discrepancies |
| Evidence Custodian | Controls storage, naming, hashes, retention, access, and chain of custody |
| Evidence Reviewer | Confirms evidence type, reproducibility, redaction, and classification |
| Architecture Reconciliation Owner | Resolves TV-R13 claims and private/public evidence boundaries |
| AlphaForge Architecture Evaluator | Reviews candidate engineering directions and ADR requirements |
| Security/Privacy Reviewer | Approves passive observation boundaries and artifact handling |
| Programme or Research Owner | Approves phase entry, exceptions, and final Phase 2 report |

For small teams, one person may hold multiple roles only if conflicts are explicitly recorded and independent review remains possible.

### 3.4 Recording and artifact storage

Before a live session:

- Define recording format and maximum resolution.
- Define whether full-screen, browser-only, or camera/face recording is permitted.
- Define encrypted artifact storage, directory structure, access groups, and retention.
- Generate an evidence manifest entry containing:
  - evidence ID;
  - claim or test ID;
  - package type;
  - environment;
  - operator;
  - start/end time;
  - source/entitlement;
  - redaction status;
  - file hash;
  - result;
  - reviewer.
- Define backup, export, and deletion procedures.
- Confirm credentials, account names, private symbols, and personal data are excluded or redacted.

### 3.5 Operational boundaries

Permitted:

- authorized UI interaction;
- passive, read-only browser observation;
- screen and interaction recording;
- synthetic/test webhook delivery;
- Paper Trading or sandbox behavior;
- documentation and evidence reconciliation.

Explicitly prohibited unless separately authorized by a new owner decision:

- source extraction or reverse engineering;
- unauthorized protocol, network, or private-implementation inspection;
- credential or secret discovery;
- live broker execution or production order routing;
- database migration or persistent production state change;
- deployment or infrastructure change;
- production code implementation.

## 4. Verification Sequence

Phase 2 must execute the existing TV-EVID-01 through TV-EVID-18 catalogue. The following priority order applies until an owner-approved revision adds or removes items:

| Priority | Area | TV-EVID range or item |
|---|---|---|
| 1 | Workspace anatomy and chart interaction | Execute existing catalogue items, in assigned order |
| 2 | Chart types and subscription gates | Execute existing catalogue items, in assigned order |
| 3 | Drawing lifecycle and synchronization | Execute existing catalogue items, in assigned order |
| 4 | Indicators, Pine execution, and strategy backtesting | Execute existing catalogue items, in assigned order |
| 5 | Alerts, webhook behavior, and replay | Execute existing catalogue items, in assigned order |
| 6 | Trading interface and Paper Trading | Execute existing catalogue items, in assigned order |
| 7 | Research panels and workspace persistence | Execute existing catalogue items, in assigned order |
| 8 | Desktop, tablet, and smartphone experiences | Execute existing catalogue items, in assigned order |
| 9 | Architecture hypothesis reconciliation | Reconcile evidence after live results |

Because the current workspace does not contain the TV-EVID-01 through TV-EVID-18 catalogue text, this plan does not invent test steps or mark any item complete. The controlled catalogue must be attached or linked as the execution baseline before work begins.

The 18 evidence packages from TV-R17 must remain intact. New live captures may supplement them but must not replace or reclassify them.

## 5. Evidence Classification and Acceptance

Evidence is assigned one of the following results:

- **VERIFIED:** reproducible live evidence supports the claim.
- **OBSERVED:** directly seen in a captured live session but not yet independently reproduced.
- **DOCUMENTED:** supported only by authoritative public documentation.
- **INFERRED:** interpretation supported by evidence but not directly observed.
- **HYPOTHESIS:** unverified private implementation or topology assumption.
- **DISCREPANT:** evidence conflicts with the existing claim or another evidence package.
- **BLOCKED:** access, entitlement, environment, or authorization is missing.
- **NOT TESTED:** no execution evidence exists.

Promotion to **VERIFIED** requires:

- the complete evidence package;
- reproducible steps;
- recorded environment;
- named operator;
- independent or review confirmation;
- redaction review;
- and a final reconciliation decision.

## 6. Discrepancy Register

Maintain a discrepancy register throughout execution. Minimum fields:

| Field | Requirement |
|---|---|
| Discrepancy ID | Stable unique identifier |
| Related TV-R and TV-EVID ID | Source claim and test item |
| Observed result | Reproducible factual result |
| Existing classification | Prior evidence class |
| Proposed classification | New evidence class with justification |
| Evidence package(s) | Manifest IDs and hashes |
| Owner | Reviewer assigned to resolve |
| Severity/impact | User, product, architecture, or documentation impact |
| Resolution | Accepted, rejected, deferred, or blocked |
| Corrective document/change | File and revision |
| Closure evidence | Independent review or live reproduction |

No discrepancy may be silently resolved. A discrepancy remains open until reconciled and recorded.

## 7. Phase 2 Entry Gate

Phase 2 may enter execution only when all items below are signed off:

- [ ] TV-R01 through TV-R17 are preserved and accessible.
- [ ] TV-R13 executive-summary conclusions and evidence classifications are reconciled.
- [ ] Private architecture hypotheses remain explicitly hypothetical.
- [ ] WebSocket/FIX, SharedWorker, drawing storage, and other AlphaForge divergences are reclassified as candidates.
- [ ] TV-R17 retains all 18 evidence packages.
- [ ] No TV-R17 item is promoted beyond its supported evidence class.
- [ ] TV-EVID-01 through TV-EVID-18 catalogue is available and approved.
- [ ] Required subscription tiers and accounts are named and entitled.
- [ ] Desktop, tablet, smartphone, and test-only endpoint environments are available.
- [ ] Verification personnel and independent reviewers are assigned.
- [ ] Screen recording and artifact storage arrangements are approved.
- [ ] Evidence owner and reconciliation owner are assigned.
- [ ] Passive observation and redaction boundaries are approved.
- [ ] The discrepancy register is initialized.
- [ ] Stop criteria and account revocation procedure are documented.

## 8. Stop and Escalation Criteria

Execution must stop immediately for:

- any request to access private source or implementation detail;
- an entitlement or authorization ambiguity;
- unexpected collection of credentials or personal data;
- live broker or production order access;
- a database migration or deployment action;
- evidence-integrity uncertainty;
- a tool, browser, or recording behavior outside the agreed read-only boundary;
- a discrepancy that would materially change a user, security, or architecture conclusion.

The Phase 2 Lead records the stop reason, preserves existing evidence, and escalates to the Programme or Research Owner.

## 9. Measurable Completion Criteria

Phase 2 is complete only when:

1. Every TV-EVID-01 through TV-EVID-18 item has a final result:
   - VERIFIED;
   - OBSERVED;
   - DOCUMENTED;
   - INFERRED;
   - HYPOTHESIS;
   - DISCREPANT;
   - BLOCKED; or
   - NOT TESTED with an explicit owner-approved exception.
2. All 18 TV-R17 evidence packages remain retained and are linked to their manifest records.
3. Every **VERIFIED** claim has reproducible live evidence and independent review.
4. Every discrepancy has an owner, resolution, and closure evidence or approved deferral.
5. TV-R13 contains no unqualified private architecture claims.
6. Every substantial AlphaForge divergence has an evidence-class label and an ADR requirement or a recorded decision not to proceed.
7. Desktop, tablet, and smartphone coverage is reported separately.
8. Recording and storage records show chain of custody and redaction status.
9. A final reconciliation report lists changed classifications and remaining hypotheses.
10. No implementation, source extraction, unauthorized protocol inspection, live broker execution, database migration, or deployment occurred within Phase 2.

No completion claim may be based on documentation alone.

## 10. Required Owners and Deliverables

Before or at final submission, identify named owners for:

- Phase 2 scheduling and stop decisions;
- account and tier provisioning;
- environment verification;
- evidence capture and storage;
- evidence review and reconciliation;
- architecture hypothesis review;
- final Phase 2 report approval.

Required output from execution:

- completed TV-EVID-01 through TV-EVID-18 execution log;
- retained 18-package TV-R17 evidence baseline;
- live evidence manifest;
- discrepancy register;
- TV-R13 reconciliation report;
- ADR trigger register for AlphaForge divergences;
- final Phase 2 evidence reconciliation report.

## 11. Decision Boundary

This plan authorizes provisioning readiness and, after the entry gate is satisfied, evidence-backed research execution only.

It does **not** grant:

- implementation authority;
- final research acceptance;
- production authorization;
- source extraction;
- protocol reverse engineering;
- live trading authority;
- database or deployment authority.

## 12. Initial Live Validation Record

**Status:** LIVE UI OBSERVATION ONLY - NOT PHASE 2 COMPLETION

The authorized browser view exposed the public TradingView Supercharts workspace at `https://www.tradingview.com/chart/` for the AAPL symbol. This is evidence of visible behavior only.

Observed in the live workspace:

- The chart toolbar identifies a 1-day interval and Candles chart type.
- Visible controls include Indicators, Alerts, Bar Replay, layout save/manage, quick search, Settings, fullscreen, snapshot, and Trade.
- The drawing toolbar includes Cross, Cursors, Trendline, Trend tools, Fibonacci retracement, brush, text, pattern tools, and other annotation controls.
- The right dock includes Watchlist, Alerts, Object tree/data window, AI Copilot, Screeners, Pine Screener, Pine Editor, Calendars, Community, notifications, chats, products, and Help.
- The watched/watchlist panel and symbol detail area are visible.
- The bottom status controls include timezone and adjusted-data settings.

Evidence limitations:

- Account identity and subscription tier were not confirmed from the shared live view.
- Gated chart types, Pine execution, strategy backtesting, alert delivery, replay, synchronization, and trading entitlements were not executed.
- No private server topology, ingestion, protocol, broker-routing, historical-storage, or WebSocket implementation conclusion is supported by this observation.
- No item is promoted to **VERIFIED** from this live UI screenshot or accessibility snapshot alone; independent reproducibility and the controlled TV-EVID-01 through TV-EVID-18 catalogue remain required.

Result:

| Area | Status |
|---|---|
| Workspace anatomy | **OBSERVED** |
| Chart interaction controls | **OBSERVED** |
| Chart type and subscription gates | **BLOCKED / NOT TESTED** |
| Drawing lifecycle | **NOT TESTED** |
| Indicators/Pine/backtesting | **NOT TESTED** |
| Alerts/webhooks/replay | **NOT TESTED** |
| Trading/Paper Trading | **NOT TESTED** |
| Research panels/persistence | **NOT TESTED** |
| Desktop/tablet/smartphone coverage | **NOT TESTED** |
| Private architecture reconciliation | **HYPOTHESIS / BLOCKED** |

## 13. Expanded Live Chart Verification Record

**Session state:** Logged in to an approved named research account during the 2026-12-02 browser session; the account identifier is redacted.  
**Account tier:** **NOT CONFIRMED**; the account menu did not expose a plan tier in the inspected view.  
**Execution boundary:** No live broker connection or order was initiated. The Paper Trading and Replay Trading interfaces were inspected only.

The dedicated chart-screen anatomy deliverable is `TV-CHART-ANATOMY-001_COMPLETE_CHART_SCREEN_ANATOMY_AND_INTERACTION_AUDIT.md`. It supersedes inventory-only descriptions for chart-screen anatomy and tracks the remaining evidence required for review.

### 13.1 Chart types

The live chart-type menu exposes the following visible options:

- Bars
- Candles
- Hollow candles
- Volume candles
- Line
- Line with markers
- Area
- HLC area
- Baseline
- Columns
- High-low
- Volume footprint
- Time price opportunity
- Session volume profile
- Heikin Ashi
- Renko
- Line break
- Kagi
- Point & figure
- Range

Candles was selected at observation time. The menu exposes favorite and learning controls for each option, but entitlement/gating behavior was not exhausted.

**Classification:** `OBSERVED` for menu availability; `BLOCKED / NOT TESTED` for subscription-gate behavior where a paid entitlement may apply.

### 13.2 Intervals

The interval menu exposes custom intervals and grouped built-in intervals:

- Ticks: 1, 10, 100, and 1000 ticks
- Seconds: 1, 5, 10, 15, 30, and 45 seconds
- Minutes: 1, 2, 3, 5, 10, 15, 30, and 45 minutes
- Hours: 1, 2, 3, and 4 hours
- Days/months: 1 day, 1 week, 1 month, 3 months, 6 months, and 12 months
- Ranges: at least a 1-range option

The active displayed interval was 1 day.

**Classification:** `OBSERVED` for menu structure and selected interval.

### 13.3 Indicators, metrics, strategies, and Pine

The Indicators, metrics, and strategies dialog is available and provides:

- Personal: Favorites, My scripts, Purchased
- Built-In: Technicals, Fundamentals
- Community: Editors' picks, Top, Trending, Marketplace

Pine Editor opens as a split-view editor with:

- Untitled script
- Add to chart
- Save
- Publish script
- More
- Pine Script v6 content and reference

No script was added to a chart, saved, published, or executed.

**Classification:** `OBSERVED` for available UI; `NOT TESTED` for indicator calculation, Pine compilation/execution, strategy backtesting, and publication behavior.

### 13.4 Alerts

The Create alert dialog exposes:

- AI alerts
- Manual alert creation
- An alert-description text input

No alert was created or delivered.

**Classification:** `OBSERVED` for alert creation UI; `NOT TESTED` for alert conditions, notification delivery, webhook behavior, replayed alerts, or entitlement limits.

### 13.5 Replay

Bar Replay opens and exposes:

- Select bar
- Select starting point
- Play
- Forward
- Playback speed
- Interval control
- Jump to real-time chart
- Exit Bar Replay
- Replay Trading account toolbar

Replay mode exited successfully from the toolbar.

**Classification:** `OBSERVED`; no strategy execution or live trade occurred.

### 13.6 Layout and synchronization

Layout setup exposes 1 through 16-chart arrangements and multiple split-layout patterns. The 1-chart layout was active.

The live Sync in layout controls expose:

- Symbol
- Interval
- Crosshair
- Time
- Date range

Crosshair was the only selected synchronization option in the observed single-chart state. Symbol, interval, time, and date range were disabled in that layout state.

**Classification:** `OBSERVED` for layout menu and available synchronization controls; `NOT TESTED` across actual multi-chart symbol/interval/time synchronization.

### 13.7 Chart settings

Chart Settings exposes tabs for:

- Symbol
- Status line
- Scales and lines
- Canvas
- Trading
- Alerts
- Events

The Symbol tab exposes candle body, border, wick, dividend adjustment, precision, and timezone settings.

**Classification:** `OBSERVED` for settings structure; `NOT TESTED` for persistence or synchronization across layouts/accounts.

### 13.8 Trading and account manager

The Trade account manager exposes:

- Paper Trading: Brokerage simulator by TradingView
- Replay Trading: Simulator on historical data
- Find broker
- A broker directory including Fusion Markets, Equiti, easyMarkets, Deriv, FxPro, ThinkMarkets, Pepperstone, Trade Nation, Tickmill, NinjaTrader, Capital.com, FOREX.com, IC, OKX, FXCM, Kraken, ActivTrades, BingX, WhiteBIT, CMC Markets, Binance, B2PRIME, Gate, CoinW, Crypto.com Exchange, CFI, and Show all brokers

No Paper Trading order or live broker action was initiated.

**Classification:** `OBSERVED` for account-manager UI and available simulator/broker options; `NOT TESTED` for Paper Trading lifecycle or live broker integration.

### 13.9 Remaining verification status

| Verification area | Updated status | Remaining evidence needed |
|---|---|---|
| Workspace anatomy | OBSERVED | Controlled TV-EVID package and independent reproduction |
| Chart-type inventory | OBSERVED | Entitlement-gate test for all gated types |
| Interval menu | OBSERVED | Data availability, switch behavior, and date-range test |
| Drawing lifecycle | NOT TESTED | Create/edit/delete/sync/persistence tests |
| Indicator menu and built-ins | OBSERVED | Add/remove/configure indicator tests |
| Pine Editor UI | OBSERVED | Compile/run/add/save/publish tests in authorized account |
| Strategy backtesting | NOT TESTED | Strategy creation and reproducible backtest evidence |
| Alert UI | OBSERVED | Condition, delivery, and webhook delivery tests |
| Replay UI | OBSERVED | Select start, play, forward, exit, and replay-trading boundaries |
| Layout synchronization | OBSERVED | Independent multi-chart state-change tests |
| Settings | OBSERVED | Apply/reset/template/persistence tests |
| Trading interface inventory | OBSERVED | Paper Trading account lifecycle and order simulation |
| Live broker execution | NOT TESTED / PROHIBITED | No execution under this research boundary |
| Research panels/persistence | NOT TESTED | Watchlist, alerts, object tree, comments, and layout reload tests |
| Desktop/tablet/smartphone | PARTIAL DESKTOP ONLY | Authorized tablet and smartphone evidence |
| Subscription tier | BLOCKED / NOT CONFIRMED | Approved account and plan verification |
| Private architecture reconciliation | HYPOTHESIS / BLOCKED | Authoritative public evidence or separately authorized source |
