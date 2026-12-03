# AF-EXT-001: Consolidated Provider Directory

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

## A. Cryptocurrency Market Intelligence

| Provider | Website | Priority | Asset Coverage | Primary Data |
|---|---|---|---|---|
| **Binance** | binance.com | P0 | Crypto Spot, Futures, Options | OHLCV, order book, trades, funding rates, open interest |
| **Kraken** | kraken.com | P0 | Crypto Spot, Futures | OHLCV, order book, trades, ticker |
| **Coinbase Advanced Trade** | coinbase.com | P1 | Crypto Spot | OHLCV, order book, trades |
| **Alternative.me Fear & Greed** | alternative.me | P1 | Crypto Market Sentiment | Daily Fear & Greed Index (0–100) |
| **CoinGlass** | coinglass.com | P2 | Crypto Derivatives | Liquidations, OI, funding rates, long/short ratios |

## B. Forex, Equities, Commodities & Macro Intelligence

| Provider | Website | Priority | Asset Coverage | Primary Data |
|---|---|---|---|---|
| **OANDA** | oanda.com | P1 | Forex, CFDs (Commodities/Indices) | Streaming FX rates, historical candles |
| **FRED** | fred.stlouisfed.org | P1 | Macro (US & Global) | CPI, GDP, rates, employment, yields |
| **CFTC Commitments of Traders** | cftc.gov | P1 | Futures (FX, Commodities, Indices) | Weekly institutional/commercial positioning |
| **Twelve Data** | twelvedata.com | P2 | Equities, ETFs, FX, Crypto | OHLCV, technical indicators |
| **Alpha Vantage** | alphavantage.co | P2 | Equities, FX, Crypto, Commodities | OHLCV, fundamentals, macro |
| **Finnhub** | finnhub.io | P2 | Equities, FX, Crypto | Market data, news, earnings, filings |
| **Trading Economics** | tradingeconomics.com | P2 | Macro, FX, Commodities, Bonds | Economic calendar, macro indicators |

## C. Ready-Made External Signal Providers

| Provider | Website | Priority | Asset Coverage | Notes |
|---|---|---|---|---|
| **EntryPips** | `NOT VERIFIED` | P1 | Forex (primarily) | Signal structure & historical audit `NOT VERIFIED` |
| **AlgoBot** | `NOT VERIFIED` | P1 | Crypto / FX (`NOT VERIFIED`) | Automated signal service; API/terms `NOT VERIFIED` |
| **EasyTrading** | `NOT VERIFIED` | P2 | `NOT VERIFIED` | Signal structure & licensing `NOT VERIFIED` |
| **BeforePump** | `NOT VERIFIED` | P2 | Crypto (`NOT VERIFIED`) | Signal structure & licensing `NOT VERIFIED` |
| **MQL5 Signals** | mql5.com | P3 | Forex, CFDs, Futures | Marketplace reference; redistribution restricted |

## D. Community & Alternative Distribution Channels

| Channel | Priority | Role | Key Constraint |
|---|---|---|---|
| **Telegram Bot API** | P3 | Adapter for authorized publisher channels | Requires bot membership & publisher authorization |
| **Discord Developer API** | P3 | Adapter for authorized servers | Respects Discord ToS & server permissions |
| **TradingView** | P3 | Webhook / Pine Script alerts | Requires legal review for commercial/automated use |
| **Email-to-Webhook / RSS / CSV** | P3 | Fallback ingestion adapters | Publisher authorization & schema validation required |
