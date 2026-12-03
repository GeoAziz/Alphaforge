# AF-MARKET-DATA-001 — Consolidated Market Data Architecture V2

**Programme:** AlphaForge Platform Architecture  
**Status:** ARCHITECTURE REVIEW — DISCOVERY & DOCUMENTATION ONLY  
**Execution Boundary:** No code modifications, environment changes, migrations, or deployment authorized.

---

## 1. Current-State Implementation Map

AlphaForge currently has **two independent market-data pathways**:

| Layer | Current Implementation | Data Sources | Caching | Consumers |
|---|---|---|---|---|
| **Frontend / Next.js BFF** | [route.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/api/market/bars/route.ts) (`GET /api/market/bars`) | Binance public REST (`*USDT`/`*BUSD`), Alpaca IEX v2 (if `ALPACA_*` env set) | 30s in-memory `Map` | `/chart` ([supercharts-workstation.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/supercharts-workstation.tsx)) |
| **Frontend Fallback** | `generateHistoricalBars()` in [supercharts-workstation.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/supercharts-workstation.tsx) | In-memory random walk | None | `/chart` when `/api/market/bars` returns empty |
| **Python Backend** | [market_data.py](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/backend/services/market_data.py) (`MarketDataService`) + [source_orchestrator.py](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/backend/services/data_sources/source_orchestrator.py) | `binance_source.py`, `bybit_source.py`, `okx_source.py`, `bitget_source.py`, `coingecko_source.py`, `polygon_source.py` | `InMemoryCache` / `RedisCache` + `last_known_prices` | Signals, Analytics, Backtesting, Research |
| **Python Streaming** | [binance_websocket.py](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/backend/services/binance_websocket.py) | Binance WebSocket | In-memory stream state | Backend streaming consumers |

---

## 2. Target-State Architecture (Market Data Authority)

`Python MarketDataService` is established as the **canonical market-data authority**. Next.js (`/api/market/bars`, `/api/market/stream`) acts strictly as a **frontend-facing BFF** (auth/session termination, short-lived edge/BFF caching, and protocol adaptation), **not** an independent data-sourcing engine.

```mermaid
flowchart LR
    UI["Supercharts / Signals / Analytics"] -->|"REST + SSE/WS"| BFF["Next.js BFF (/api/market/*)"]
    BFF -->|"Internal HTTP / WS (with BFF cache)"| Auth["Python MarketDataService (Canonical Authority)"]
    Auth -->|"L1/L2 Cache"| Cache["InMemoryCache + RedisCache"]
    Auth -->|"Crypto"| Crypto["Binance / Bybit / OKX / Bitget / CoinGecko"]
    Auth -->|"Equities / FX"| Eq["Polygon / Alpaca / Licensed Feed"]
    Auth -->|"Explicitly Isolated"| Sim["Simulated / Research Fixtures (Never mixed with live)"]
```

### Deployment & Latency Implications
- **Co-located / Private VPC:** Next.js BFF to Python `MarketDataService` adds ~1–5 ms internal hop; acceptable for REST backfill and SSE/WS fan-out.
- **Standalone Dev Mode:** When `BACKEND_URL` is unset in local dev, Next.js BFF may retain a clearly labeled `bff_direct_dev` fallback for Binance public klines, but production must route exclusively through `MarketDataService`.

---

## 3. Unified Data Contracts

All market-data consumers (Supercharts, Signals, Analytics, Research) must consume a single canonical contract:

- **Canonical Instrument Identity:**
  - `instrument_id`: `{asset_class}:{venue}:{symbol}` (e.g., `crypto:binance:BTCUSDT`, `equity:nasdaq:AAPL`).
  - `symbol`, `exchange`, `asset_class` (`crypto | equity | index | forex | futures`), `price_precision`, `min_move`.
- **Normalized OHLCV Bar (`CanonicalBar`):**
  - `time_utc_ms` (epoch milliseconds, **bar open time** in UTC).
  - `open`, `high`, `low`, `close`, `volume` (finite `number`s; `high >= max(open, close)`, `low <= min(open, close)`, `volume >= 0`).
  - `is_final`: `boolean` (`true` for closed historical bars; `false` for the currently forming candle).
  - `provider_meta`: `{ provider: string, feed_tier: string, ingested_at_utc_ms: number, latency_ms?: number }`.

---

## 4. Feed Classification

Every displayed series must surface its **actual source** and **four-dimensional classification** (expanding beyond `live | delayed_15m | indicative`):

| Dimension | Allowed Values |
|---|---|
| **Transport** | `websocket` \| `rest_poll` \| `cached_snapshot` \| `synthetic` |
| **Feed Quality** | `consolidated_sip` \| `single_exchange_iex` \| `exchange_direct` \| `aggregated_index` \| `simulated` |
| **Source Authority** | `python_market_data_service` \| `bff_direct_dev` \| `offline_fallback` |
| **Freshness** | `realtime` (< 2s) \| `near_realtime` (2–30s) \| `delayed_15m` \| `stale` (> threshold) |

---

## 5. Provider Authority & Failover Policies

1. **Provider Priority:**
   - **Crypto:** `binance` (primary) -> `bybit` (secondary) -> `okx` -> `bitget` -> `coingecko` (last-resort reference).
   - **Equities:** `polygon` (if licensed & enabled) -> `alpaca_iex` (if configured) -> `unavailable` (explicitly surfaced; **never** silently substituted with random-walk data).
2. **Data-Quality Validation:** Reject bars with `NaN`, non-monotonic timestamps, `high < low`, or zero/negative prices.
3. **Stale-Data Detection:** Mark feed `stale` if no tick/bar update arrives within `2 × interval` (or `> 15s` for active WebSocket streams).
4. **Series Integrity Rule:** **Provider switching must never silently splice bars from two different venues/feeds into the same historical series** without resetting/re-fetching the series and updating `provider_meta.provider`.

---

## 6. Historical & Streaming Infrastructure

- **REST Historical Backfill:** `MarketDataService.get_bars(instrument_id, interval, limit, end_time_ms)` serves L1 (`InMemoryCache`) -> L2 (`RedisCache`) -> upstream REST.
- **WebSocket Lifecycle:** Managed in `MarketDataService` (`binance_websocket.py` + future equity WS), with exponential backoff reconnect (`1s -> 2s -> 4s -> max 30s`), ping/pong heartbeat monitoring (`15s` interval, `5s` timeout), and incremental candle aggregation (`is_final: false` until bar close, then `is_final: true`).
- **Cache Policies:**
  - Closed historical bars (`is_final: true`): long TTL (e.g., 5–60 min).
  - Forming bar / latest quote: short TTL (`1–5s` or bypassed via WS).

---

## 7. Provider & Licensing Matrix

> [!CAUTION]
> **API accessibility ≠ commercial redistribution rights.** Free public/developer APIs must not be assumed licensed for subscriber-facing commercial display or storage.

| Provider | Asset Class | API Access | Commercial Display / Redistribution | Recommended Role |
|---|---|---|---|---|
| **Binance / Bybit / OKX** | Crypto | Free public REST/WS | Exchange-permitted public market data (verify ToS for commercial redistribution) | Primary Crypto |
| **Alpaca (Free IEX)** | US Equities | Free API key | Personal/dev use; commercial redistribution requires paid/brokerage agreement | Dev/Staging Equities |
| **Polygon.io** | US Equities / FX | Paid plans | Commercial display/redistribution available on Business/Enterprise tiers | Production Equities |
| **Yahoo Finance (`yfinance`)** | Equities / Indices | Unofficial | **Not licensed** for commercial display or redistribution | Offline Research Only |
| **Synthetic (`generateHistoricalBars`)** | Any | Local CPU | Internal demo/test only | Isolated Fallback (`SIMULATED` badge) |

---

## 8. Cache & Observability Strategy

- **Metrics to Emit:** `md_freshness_lag_ms`, `md_provider_error_rate`, `md_cache_hit_ratio`, `md_ws_reconnect_count`, `md_stale_series_count`.
- **Simulated-Data Isolation:** Any series sourced from `generateHistoricalBars()` or `backend/tests/qualification/fixtures/` must carry `feed_quality: "simulated"` and render a visible `SIMULATED` badge—never labeled `live`.

---

## 9. Identified Gaps & Risks

1. **Dual-path divergence:** `/api/market/bars` currently bypasses Python `MarketDataService`.
2. **Simulated tick loop:** `supercharts-workstation.tsx` still runs a `setInterval` random-tick simulator instead of consuming real WS ticks.
3. **Silent fallback risk:** If `/api/market/bars` returns `[]`, `supercharts-workstation.tsx` silently retains random-walk bars without visibly flagging `SIMULATED`.
4. **Equities licensing:** No commercial US equities license is currently provisioned.

---

## 10. Phased Implementation Plan & Acceptance Criteria

- **Phase A (Contracts & Visibility):** Add `CanonicalBar` + 4D `FeedClassification` + visible `provider_meta` badge in `InChartLegend`; isolate `SIMULATED` fallback with explicit UI badge.
- **Phase B (Authority Consolidation):** Add `/api/v1/market/bars` on Python `MarketDataService` and route Next.js `/api/market/bars` to it when `BACKEND_URL` is set.
- **Phase C (Streaming & Observability):** Wire WebSocket/SSE live-candle updates (`is_final` transitions), heartbeat/stale detection, and freshness/latency metrics.

### Acceptance Criteria
- **Freshness:** Active WS crypto series lag `< 2,000 ms` p95.
- **Integrity:** `0` non-monotonic timestamps, `0` `high < low` bars, `0` silent cross-provider splices.
- **Isolation:** `100%` of synthetic/fallback series visibly labeled `SIMULATED`.
- **Failover:** Primary provider failure switches to secondary within `< 5s` with `provider_meta` updated.
