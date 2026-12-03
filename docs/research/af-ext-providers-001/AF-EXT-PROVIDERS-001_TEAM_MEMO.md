# AF-EXT-PROVIDERS-001 — External Intelligence & Signal Provider Ecosystem
## Gate 001 Consolidated Baseline Memo

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** RESEARCH ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Audience:** Product, Architecture/Backend, Quant, Risk & Governance, Legal, Frontend

> **Core Principle:** AlphaForge owns the intelligence and governance layer. External providers are information sources, not decision-making authorities.

---

## 1. Prioritized Provider Register & Licensing Snapshot

| Priority | Provider / Group | Category | Recommendation | Licensing & Feasibility Status |
|---|---|---|---|---|
| **P0** | **Binance & Kraken** | Crypto Market Data | **ADVANCE (Research)** | High technical feasibility (REST/WS); verify commercial ToS before production. |
| **P1** | **FRED & CFTC COT** | Macro & Positioning | **ADVANCE (Research)** | Public-data candidates; verify dataset-level rights, attribution, commercial use, and AI restrictions. |
| **P1** | **Coinbase Adv. Trade, OANDA, Alternative.me** | Market Data & Sentiment | **EVALUATE** | Technically feasible; verify commercial display/redistribution terms. |
| **P1** | **EntryPips, AlgoBot** | Ready-Made Signals | **DEFER** | `NOT VERIFIED` (APIs, track records, and licensing unverified). |
| **P2** | **Twelve Data, Finnhub, Alpha Vantage, CoinGlass, Trading Economics** | Commercial Data & Macro | **EVALUATE (Commercial)** | Viable only under paid commercial plans; cost-vs-value review required. |
| **P2** | **EasyTrading, BeforePump** | Ready-Made Signals | **DEFER** | `NOT VERIFIED` (signal structure, evidence, and licensing unverified). |
| **P3** | **TradingView, Telegram, Discord** | Community & Webhooks | **EVALUATE (Legal Gate)** | Require explicit publisher authorization and legal ToS review before commercial ingestion. |
| **P3** | **MQL5 Signals** | Signal Marketplace | **REJECT (Ingestion)** | Competitive/UX reference only; ToS prohibits automated commercial redistribution. |

---

## 2. Proposed 7-Layer Supervised Architecture

```mermaid
flowchart LR
    L1["1. Connectors (REST/WS/Webhook/Bot)"] --> L3["3. Ingestion Gateway"]
    L2["2. Provider Registry"] --> L3
    L3 --> L4["4. Canonical Normalization"]
    L4 --> L5["5. Intelligence Evaluation"]
    L5 --> L6["6. Evidence & Performance Journal"]
    L6 --> L7["7. Supervisory Governance"]
```

- **Reliability & Security:** Per-provider isolation, replayability, secret rotation, conditional HMAC-SHA256 verification (for providers supporting signed webhooks; channel-appropriate auth otherwise), and independent reference-price reconciliation.
- **Idempotency & Revision Tracking:** Distinguish **immutable AlphaForge event identity** (`eventId`), **signal lineage** (`providerId` + `providerSignalId`), **provider revision** (`eventVersion`, `supersedesEventId`, `revisionType`), and **payload hash** (`rawPayloadHash`). Identical duplicate deliveries are deduplicated, while legitimate provider revisions are recorded as new immutable events linked to the same signal lineage.

---

## 3. Authoritative Canonical Signal Contract & Revision Lifecycle

- **Distinct Event Types:** Market-data observations and trading-signal events remain strictly separate event types.
- **Canonical Signal Envelope:** `eventId`, `eventVersion`, `supersedesEventId`, `revisionType` (`CREATE | UPDATE | CANCEL | EXPIRE`), `providerId`, `providerSignalId`, `assetSymbol`, `assetClass`, `venue`, `direction`, `entry`, `stopLoss`, `takeProfits`, `timeframe`, `generatedAt`, `receivedAt`, `providerExpiresAt`, `platformExpiresAt`, `strategyId`, `sourceRef`, `rawPayloadHash`, `validationStatus`, `licensingStatus`, `publicationStatus`.
- **Immutable Versioning & Expiration:** Provider updates, cancellations, and revisions are preserved as immutable journal events—never silently overwritten. **Provider-issued expiration** (`providerExpiresAt`) is recorded separately from **AlphaForge platform-generated expiry decisions** (`platformExpiresAt` / `EXPIRED` state).
- **Supervisory Lifecycle & Conflict Resolution:**
  `RECEIVED → VALIDATED → EVALUATED → APPROVED_FOR_PUBLICATION | REJECTED | EXPIRED | CONFLICT_UNRESOLVED`
  - Contradictory signals are never resolved by simple majority voting; unresolved contradictions are explicitly recorded as `CONFLICT_UNRESOLVED`.
  - Publication approval remains strictly separate from any future execution authorization.

---

## 4. Independent Scorecards & Evidence Qualification

AlphaForge maintains three separate evaluation dimensions:
1. **Operational Reliability Scorecard:** Uptime, ingestion latency, schema compliance, rate-limit adherence, and payload integrity.
2. **Provider Trust & Integrity:** Transparency, immutable timestamping, absence of silent edits/deletions, and licensing compliance.
3. **Signal Predictive Performance Scorecard:** Cost-adjusted expectancy, profit factor, Sharpe/Sortino, max drawdown, and regime stability.

**Qualification Gate:** `>= 100` independently recorded signals is treated strictly as **preliminary screening**, not proof of predictive reliability. Full qualification requires **out-of-sample testing**, **market-regime coverage**, and **transaction cost modeling** (fees, slippage, funding/borrowing costs).

---

## 5. Open-Decision Register

### Addressed in Principle (Gate 001 Baseline)
- **Reliability vs. Profitability Scorecards:** Separated into independent operational, trust, and predictive performance scorecards.
- **Conflict Resolution:** Majority voting rejected; explicit `CONFLICT_UNRESOLVED` state adopted.
- **Provider Revisions & Cancellations:** Preserved as immutable versioned journal events (`supersedesEventId`, `revisionType`).
- **Evidence Threshold:** `>= 100` signals established as preliminary screening only, subject to out-of-sample and cost-adjusted validation.

### Requires Detailed Specification (Gate 002)
1. Individual vs. asset-specific provider trust profiles.
2. Independent reference price feed selection per asset class.
3. Direct webhooks vs. intermediary gateway topology.
4. Legal boundaries for AI/model training on external data.
5. Data retention obligations after subscription termination.
6. Formal quantitative thresholds for commercial provider approval.

---

## 6. Gate 002 Deliverables (Pending Team Alignment & Authorization)

- Provider qualification and evidence register.
- API and integration feasibility matrix.
- Commercial licensing and data-rights assessment.
- Independent operational and performance scorecards.
- Canonical event/versioning contract.
- Conflict-resolution and supervisory governance specification.
- Provider security and reliability requirements.

---

**Next Gate:** `AF-EXT-PROVIDERS-002` — Provider Qualification & Evidence Verification (pending team alignment & explicit authorization).
