# AF-EXT-010: Prioritized Provider Qualification Recommendations

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY — GO/NO-GO RECOMMENDATIONS

## 1. Go / No-Go Summary

| Priority | Provider / Group | Recommendation | Rationale |
|---|---|---|---|
| **P0** | **Binance & Kraken (Public Market Data)** | **ADVANCE (Research)** | High technical feasibility, deep historical OHLCV; verify commercial ToS before production. |
| **P1** | **FRED & CFTC COT** | **ADVANCE (Research)** | Public domain / government data, zero licensing risk, ideal macro foundation. |
| **P1** | **Coinbase Adv. Trade, OANDA, Alternative.me** | **EVALUATE** | Technically feasible; verify commercial display/redistribution terms. |
| **P1** | **EntryPips, AlgoBot** | **DEFER** | Unverified APIs, unverified track records, unknown licensing. |
| **P2** | **Twelve Data, Finnhub, Alpha Vantage, CoinGlass, Trading Economics** | **EVALUATE (Commercial)** | Viable only under paid commercial plans; cost vs. value assessment needed. |
| **P2** | **EasyTrading, BeforePump** | **DEFER** | Unverified signal structure, evidence, and licensing. |
| **P3** | **TradingView, Telegram, Discord** | **EVALUATE (Legal Gate)** | Require explicit publisher authorization & legal ToS review before commercial ingestion. |
| **P3** | **MQL5 Signals** | **REJECT (Ingestion)** | Competitive/UX reference only; ToS prohibits automated commercial redistribution. |

## 2. Open Architecture Decisions (From Section 13)
The following remain **OPEN** for cross-team review before `AF-EXT-PROVIDERS-002`:
1. Individual vs. asset-specific provider trust profiles.
2. Separate scorecards for reliability vs. signal profitability.
3. Conflict resolution between competing external signals.
4. Independent reference price feeds for every supported asset.
5. Minimum historical evidence threshold (`>= 100` signals proposed).
6. Direct webhooks vs. intermediary gateway.
7. Handling provider edits, cancellations, and deletions in the journal.
8. Legal boundaries for AI/model training on external data.
9. Data retention after subscription termination.
10. Formal criteria for commercial provider approval.
