# AF-EXT-002: Provider API & Technical Feasibility Matrix

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

| Provider | REST API | WebSocket | Webhooks | Auth Method | Rate Limits | Feasibility |
|---|---|---|---|---|---|---|
| **Binance** | Yes (Public + Signed) | Yes (Streams) | No | API Key + HMAC-SHA256 (for private) | Weight-based (e.g. 1200–6000/min, `VERIFY PER ENDPOINT`) | **High** |
| **Kraken** | Yes | Yes | No | API Key + HMAC-SHA512 (for private) | Counter-based decay | **High** |
| **Coinbase Adv. Trade** | Yes | Yes | No | JWT / Cloud API Key | Tiered (`NOT VERIFIED`) | **High** |
| **Alternative.me** | Yes (Public JSON) | No | No | None | `UNKNOWN` (low-frequency daily) | **High** |
| **CoinGlass** | Yes (Paid) | `UNKNOWN` | No | API Key | Plan-dependent | **Medium** |
| **OANDA** | Yes (v20 REST) | Yes (Streaming) | No | Bearer Token | Account-dependent | **High** |
| **FRED** | Yes | No | No | API Key (free) | `NOT VERIFIED` | **High** |
| **CFTC COT** | Yes (Socrata/CSV) | No | No | None / App Token | Weekly batch | **High** |
| **Twelve Data** | Yes | Yes (Paid) | No | API Key | Credits/min by tier | **High** |
| **Alpha Vantage** | Yes | No | No | API Key | 25 req/day (free), higher paid | **Medium** |
| **Finnhub** | Yes | Yes | Yes | API Key | 60 req/min (free) | **High** |
| **Trading Economics** | Yes (Paid) | Yes (Paid) | No | API Key | Plan-dependent | **Medium** |
| **EntryPips / AlgoBot / EasyTrading / BeforePump** | `NOT VERIFIED` | `NOT VERIFIED` | `NOT VERIFIED` | `NOT VERIFIED` | `NOT VERIFIED` | **Low / Pending** |
| **MQL5 Signals** | No public signal API | No | No | Platform-locked | N/A | **Low (Reference Only)** |
| **Telegram / Discord** | Yes (Bot API) | Yes (Gateway) | Yes (Telegram) | Bot Token | Platform rate limits | **Medium** |
| **TradingView** | No | No | Yes (Alert POST) | Shared secret / IP allowlist | N/A (push) | **Medium (Legal Gate)** |
