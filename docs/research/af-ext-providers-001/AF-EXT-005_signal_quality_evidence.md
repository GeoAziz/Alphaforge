# AF-EXT-005: Signal Quality & Evidence Assessment

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

## 1. Proposed Evaluation Weights (Discussion Draft)

| Dimension | Weight | What It Measures |
|---|---:|---|
| Historical Performance | 25% | Expectancy, Profit Factor, Sharpe/Sortino, Max Drawdown |
| Signal Integrity | 20% | Immutable timestamps, no silent edits/deletions |
| Risk Specification | 15% | Presence of Entry, SL, TP, timeframe |
| Consistency | 15% | Regime stability, out-of-sample durability |
| Integration Reliability | 15% | Uptime, latency, schema stability |
| Source Transparency | 10% | Verifiable methodology & provenance |

## 2. Qualification Gate
- **Minimum Sample**: >= 100 independently recorded signals before preliminary judgment.
- **Asymmetric Risk**: High win rate without expectancy/profit factor is rejected.
- **Cost-Adjusted**: Must account for fees, slippage, and funding/borrowing costs.

## 3. Current Evidence Status
- **EntryPips, AlgoBot, EasyTrading, BeforePump**: `NOT VERIFIED` — no independently reconstructed track record available; advertised win rates are **not** accepted as evidence.
- **MQL5 Signals**: Platform-hosted metrics exist, but commercial ingestion is blocked.
- **Market-Data Providers (Binance, Kraken, FRED, CFTC)**: Evaluated for data integrity & latency, not signal win rate.
