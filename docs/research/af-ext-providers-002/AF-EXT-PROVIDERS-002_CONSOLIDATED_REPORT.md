# AF-EXT-PROVIDERS-002 — Provider Qualification & Evidence Verification
## Final Gate 002 Specification

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** AF-EXT-PROVIDERS-002 — GATE CLOSED (`RESEARCH & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED`)  
**Baseline:** Gate 001 (`AF-EXT-PROVIDERS-001_TEAM_MEMO.md`)

---

## 1. Provider Qualification & Evidence Register

> `VERIFIED_DOCS` confirms official documentation was retrieved and reviewed; it does **not** constitute `DEMONSTRATED_OPERATION` or `COMMERCIAL_CLEARANCE`.

| Priority | Provider | Official Docs URL | Retrieved | Entitlement | Doc Status |
|---|---|---|---|---|---|
| **P0** | **Binance** | `https://developers.binance.com/docs/binance-spot-api-docs/rest-api` | 2026-11-25 | Public Market Data | `VERIFIED_DOCS` |
| **P0** | **Kraken** | `https://docs.kraken.com/api/` | 2026-11-25 | Public Market Data | `VERIFIED_DOCS` |
| **P1** | **FRED** | `https://fred.stlouisfed.org/docs/api/fred/` | 2026-11-25 | Free API Key | `VERIFIED_DOCS` |
| **P1** | **CFTC COT** | `https://www.cftc.gov/MarketReports/CommitmentsofTraders/index.htm` | 2026-11-25 | Public Domain | `VERIFIED_DOCS` |
| **P1** | **Coinbase Adv. Trade** | `https://docs.cdp.coinbase.com/advanced-trade/docs/welcome` | 2026-11-25 | Public Market Data | `VERIFIED_DOCS` |
| **P1** | **OANDA** | `https://developer.oanda.com/rest-live-v20/introduction/` | 2026-11-25 | Practice / Live Acct | `VERIFIED_DOCS` |
| **P1** | **Alternative.me** | `https://alternative.me/crypto/fear-and-greed-index/` | 2026-11-25 | Public JSON | `VERIFIED_DOCS` |
| **P1** | **EntryPips** | `NOT_VERIFIED` | 2026-11-25 | `UNKNOWN` | `NOT_VERIFIED` |
| **P1** | **AlgoBot** | `NOT_VERIFIED` | 2026-11-25 | `UNKNOWN` | `NOT_VERIFIED` |
| **P2** | **Twelve Data** | `https://twelvedata.com/docs` | 2026-11-25 | Paid Commercial | `VERIFIED_DOCS` |
| **P2** | **Finnhub** | `https://finnhub.io/docs/api` | 2026-11-25 | Paid Commercial | `VERIFIED_DOCS` |
| **P2** | **Alpha Vantage** | `https://www.alphavantage.co/documentation/` | 2026-11-25 | Paid Commercial | `VERIFIED_DOCS` |
| **P2** | **CoinGlass** | `https://coinglass.com/pricing` | 2026-11-25 | Paid Commercial | `VERIFIED_DOCS` |
| **P2** | **Trading Economics** | `https://docs.tradingeconomics.com/` | 2026-11-25 | Paid Commercial | `VERIFIED_DOCS` |
| **P2** | **EasyTrading / BeforePump** | `NOT_VERIFIED` | 2026-11-25 | `UNKNOWN` | `NOT_VERIFIED` |
| **P3** | **TradingView** | `https://www.tradingview.com/support/solutions/43000529348-about-webhooks/` | 2026-11-25 | User Webhook | `VERIFIED_DOCS` |
| **P3** | **Telegram** | `https://core.telegram.org/bots/api` | 2026-11-25 | Publisher-Auth Bot | `VERIFIED_DOCS` |
| **P3** | **Discord** | `https://discord.com/developers/docs/intro` | 2026-11-25 | Publisher-Auth Bot | `VERIFIED_DOCS` |
| **P3** | **MQL5 Signals** | `https://www.mql5.com/en/signals` | 2026-11-25 | End-User Only | `VERIFIED_DOCS` |

*Reviewer: AlphaForge Research Team (2026-11-25).*

---

## 2. Endpoint-Level Feasibility Matrix

| Provider | Endpoint / Channel | Access | Auth | Rate Limit | Status |
|---|---|---|---|---|---|
| **Binance** | `GET /api/v3/klines`, `/depth`, WS | Public | None (HMAC-SHA256 private) | Weight-based per IP/UID | `VERIFIED_DOCS` |
| **Kraken** | `GET /0/public/OHLC`, `/Trades`, WS | Public | None (HMAC-SHA512 private) | Counter-based decay | `VERIFIED_DOCS` |
| **Coinbase** | `GET /market/products`, WS | Public | None (JWT private) | Tiered per-endpoint | `VERIFIED_DOCS` |
| **FRED** | `GET /fred/series/observations` | Public | API Key | Documented per-key | `VERIFIED_DOCS` |
| **CFTC COT** | Socrata API / Weekly CSV | Public | None / App Token | Batch / Socrata | `VERIFIED_DOCS` |
| **OANDA** | `GET /v3/instruments/{inst}/candles` | Private | Bearer Token | Account-based | `VERIFIED_DOCS` |
| **TradingView** | Inbound Webhook (`POST`) | Push (Unauthenticated natively) | **AlphaForge Control:** Token-scoped URL / IP allowlist | **AlphaForge Policy:** 30 req/min | `VERIFIED_DOCS` |
| **Telegram** | Bot API / Webhook | Bot-scoped | Bot Token | Platform-enforced | `VERIFIED_DOCS` |
| **Discord** | Gateway / Bot API | Bot-scoped | Bot Token | Platform-enforced | `VERIFIED_DOCS` |
| **Twelve Data / Finnhub / Alpha Vantage / CoinGlass / Trading Economics** | Vendor REST/WS | Commercial | API Key | Plan-dependent | `DEFERRED_TO_COMMERCIAL_REVIEW` |
| **EntryPips / AlgoBot / EasyTrading / BeforePump / MQL5** | `N/A` | `N/A` | `N/A` | `N/A` | `DEFERRED_OR_BLOCKED` |

---

## 3. Commercial Rights & Licensing Register (Non-Compensable Gate)

**Vocabulary:** `PERMITTED` (cleared), `RESTRICTED` (limited), `PROHIBITED` (explicitly disallowed by ToS), `BLOCKED_UNVERIFIED` (blocked because commercial rights remain unverified), `PENDING` (under legal review), `UNKNOWN` (unverified), `DATASET_DEP` / `CONTRACT_DEP` (varies by dataset/MSA). `UNKNOWN`, `PENDING`, `PROHIBITED`, or `BLOCKED_UNVERIFIED` blocks that use case.

| Provider | Access | Storage | Analysis | Display | Redistribution | Derived Signals | Model Training | Post-Term Retention |
|---|---|---|---|---|---|---|---|---|
| **Binance** | `PERMITTED` | `PENDING` | `PENDING` | `PENDING` | `RESTRICTED` | `PENDING` | `UNKNOWN` | `UNKNOWN` |
| **Kraken** | `PERMITTED` | `PENDING` | `PENDING` | `PENDING` | `RESTRICTED` | `PENDING` | `UNKNOWN` | `UNKNOWN` |
| **Coinbase** | `PERMITTED` | `PENDING` | `PENDING` | `PENDING` | `RESTRICTED` | `PENDING` | `UNKNOWN` | `UNKNOWN` |
| **FRED** | `PERMITTED` | `PERMITTED` | `DATASET_DEP` | `DATASET_DEP` | `DATASET_DEP` | `DATASET_DEP` | `DATASET_DEP` | `DATASET_DEP` |
| **CFTC COT** | `PERMITTED` | `PERMITTED` | `PERMITTED` | `PERMITTED` | `PERMITTED` | `PERMITTED` | `PENDING` | `PERMITTED` |
| **OANDA** | `RESTRICTED` | `PENDING` | `PENDING` | `RESTRICTED` | `PROHIBITED` | `PENDING` | `UNKNOWN` | `UNKNOWN` |
| **Alternative.me** | `PERMITTED` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` | `UNKNOWN` |
| **Twelve Data / Finnhub / Alpha Vantage / CoinGlass / Trading Economics** | `CONTRACT_DEP` | `CONTRACT_DEP` | `CONTRACT_DEP` | `CONTRACT_DEP` | `RESTRICTED` | `CONTRACT_DEP` | `UNKNOWN` | `UNKNOWN` |
| **TradingView / Telegram / Discord** | `RESTRICTED` | `PENDING` | `PENDING` | `RESTRICTED` | `PROHIBITED` | `PENDING` | `UNKNOWN` | `UNKNOWN` |
| **MQL5 Signals** | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` | `PROHIBITED` |
| **EntryPips / AlgoBot / EasyTrading / BeforePump** | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` | `BLOCKED_UNVERIFIED` |

---

## 4. Independent Evaluation Methodology (Provisional)

Three dimensions are scored independently (0–100); licensing is excluded from scoring:
1. **Operational Reliability:** Uptime, ingestion latency, schema compliance, rate-limit adherence, payload integrity.
2. **Provider Integrity:** Immutable timestamping, absence of silent edits/deletions, source transparency.
3. **Predictive Performance:** Cost-adjusted expectancy, profit factor, Sharpe/Sortino, max drawdown, regime stability.

> **Provisional Thresholds:** `Operational >= 95%`, `Integrity >= 80%`, and `>= 100` signals are **provisional** only. Quant & Risk own statistical validation and sample-size justification.

---

## 5. Canonical Event, Idempotency & Immutable Revision Contract

> **Schema Validation Evidence:** Both examples below validate cleanly (`SCHEMA_VALIDATION_PASSED`) against [canonical_event.schema.json](./canonical_event.schema.json). All `rawEvidenceRef` and `rawPayloadHash` values are illustrative.

### Canonical Signal Event (`EXTERNAL_SIGNAL` — Illustrative Example)
```json
{
  "schemaVersion": "2.0.0",
  "eventType": "EXTERNAL_SIGNAL",
  "eventId": "af-uuid-v4",
  "eventVersion": 1,
  "sourceEventId": "tv-alert-9921",
  "providerId": "prov-tradingview",
  "providerSignalId": "sig-btc-4h-001",
  "providerRevision": 1,
  "supersedesEventId": null,
  "revisionType": "CREATE",
  "identityMethod": "NATIVE_SOURCE_ID",
  "identityConfidence": "NATIVE",
  "ingestionMethod": "WEBHOOK",
  "rawEvidenceRef": "example://af-evidence/raw/2026-11-25/af-uuid-v4.json",
  "rawPayloadHash": "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
  "assetSymbol": "BTCUSDT",
  "assetClass": "crypto",
  "direction": "LONG",
  "generatedAt": "2026-11-25T14:00:00Z",
  "receivedAt": "2026-11-25T14:00:01Z",
  "providerExpiresAt": "2026-11-25T18:00:00Z"
}
```

### Platform Governance Event (`PLATFORM_GOVERNANCE_EVENT` — Illustrative Example)
```json
{
  "schemaVersion": "2.0.0",
  "eventType": "PLATFORM_GOVERNANCE_EVENT",
  "eventId": "af-gov-uuid-v4",
  "targetEventId": "af-uuid-v4",
  "expiryActor": "PLATFORM",
  "expiryReason": "STALE_SIGNAL_WINDOW",
  "platformExpiresAt": "2026-11-25T16:00:00Z",
  "disposition": "EXPIRED"
}
```

### Identity, Revision & Fallback Semantics
- `eventId`: AlphaForge immutable journal identity (never used for source deduplication).
- `sourceEventId`: Provider's native event identifier (`(providerId, sourceEventId)` is primary source identity).
- `providerSignalId`: Signal lineage across updates (`(providerId, providerSignalId)`).
- `providerRevision`: Provider-issued revision metadata.
- `eventVersion`: AlphaForge's monotonic journal version within a signal lineage.
- `supersedesEventId`: Links to the preceding AlphaForge `eventId`.
- `rawPayloadHash`: 64-hex-char SHA-256 digest for payload integrity & duplicate-delivery support only.
- **Fallback Identity:** When `sourceEventId` is absent, set `identityMethod: "FALLBACK_FINGERPRINT"` and `identityConfidence: "FALLBACK_UNCERTAIN"` using canonicalized `(providerId, assetSymbol, generatedAt, rawPayloadHash)`. Because this tuple does **not** guarantee uniqueness, ambiguous events are **quarantined/escalated**, never silently merged.

---

## 6. Lifecycle & Supervisory Governance

- **Processing Lifecycle:** `RECEIVED` → `VALIDATED` → `EVALUATED`
- **Evaluation Disposition:** `APPROVED_FOR_PUBLICATION` | `REJECTED` | `EXPIRED` | `CONFLICT_UNRESOLVED` | `INSUFFICIENT_EVIDENCE`
- **Authoritative Journal:** Current signal state is derived from the immutable event history—never by mutating the original source event. Provider-issued expirations (`providerExpiresAt`) and platform-generated expirations (`PLATFORM_GOVERNANCE_EVENT`) both transition derived disposition to `EXPIRED`.
- **Conflict Resolution:** Majority voting is prohibited; historical performance never auto-determines current signal correctness.

---

## 7. Reference-Price Methodology (Provisional)

- **Crypto:** Liquidity-weighted median across qualified exchanges (Binance, Kraken, Coinbase). Stale-feed (`> 5s` lag, **provisional**), spread, divergence, and outlier thresholds remain provisional pending Quant & Risk validation.
- **FX:** **OANDA** provides a **broker-specific quote**, not an independent market reference; treated as a candidate FX source pending independent multi-venue validation.

---

## 8. Unresolved Decision Register

| Decision | Status | Owner | Required Evidence | Closure Condition |
|---|---|---|---|---|
| Statistical approval thresholds & sample size | `OPEN` | Quant & Risk | Power analysis, regime-coverage & OOS backtest | Formal Quant/Risk sign-off |
| Reference-price stale/spread/outlier thresholds | `OPEN` | Quant & Risk | Venue divergence & liquidity study | Thresholds ratified |
| Dataset-level & exchange commercial rights | `IN_REVIEW` | Legal | ToS/MSA review per use case | Written legal clearance |
| Post-termination retention & AI training boundaries | `BLOCKED` | Legal & Architecture | Contract retention clauses & data-isolation spec | Policy ratified |
| Ready-made signal providers (EntryPips/AlgoBot/etc.) | `BLOCKED` | Research | Official API docs & verifiable track record | Evidence submitted or retired |
