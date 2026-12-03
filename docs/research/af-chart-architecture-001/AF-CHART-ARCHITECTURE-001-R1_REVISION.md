# AF-CHART-ARCHITECTURE-001-R1 — Architecture Corrections, Header Specification & Research Integrity Closure

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Baseline:** `feature/af-ai-initiative` @ `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Amends:** [AF-CHART-ARCHITECTURE-001_TARGET_SPECIFICATION.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/af-chart-architecture-001/AF-CHART-ARCHITECTURE-001_TARGET_SPECIFICATION.md) (D1–D21 preserved)  
**Status:** TARGETED REVISION R1 COMPLETE — AWAITING FINAL OWNER REVIEW  
**Implementation Authority:** NOT GRANTED (Research & Architecture Specification Only)

---

## 1. Drawing Tool Inventory Reconciliation (Amends D14)

Verified against `DrawingToolType` in [types.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/types.ts#L46-L61): the union contains **32 members** comprising **4 cursor/interaction modes** (non-persisted) and **28 persistent drawing/annotation tools**:

| Category | Count | Type | Verified Members |
|---|---:|---|---|
| **Cursors** | 4 | Interaction modes (not persisted) | `cursor_crosshair`, `cursor_dot`, `cursor_arrow`, `cursor_eraser` |
| **Lines & Rays** | 7 | Persistent tools | `trendline`, `info_line`, `trend_angle`, `horizontal_line`, `horizontal_ray`, `vertical_line`, `parallel_channel` |
| **Gann & Fib** | 4 | Persistent tools | `fib_retracement`, `fib_extension`, `fib_channel`, `fib_timezone` |
| **Shapes** | 6 | Persistent tools | `brush`, `highlighter`, `rectangle`, `ellipse`, `path`, `curve` |
| **Text** | 4 | Persistent tools | `text`, `anchored_text`, `callout`, `price_label` |
| **Patterns** | 3 | Persistent tools | `head_and_shoulders`, `elliott_wave_15`, `triangle_pattern` |
| **Prediction & Measurement** | 4 | Persistent tools | `long_position`, `short_position`, `price_range_ruler`, `date_range_ruler` |
| **Total** | **32** | **4 modes + 28 tools** | Exact 1:1 match with `DrawingToolType` |

---

## 2. Complete Header Functional & UX Specification (Amends D13)

- **Desktop Geometry & Grouping (left-to-right, `38–44px` height):**
  1. **Instrument Group:** `Symbol Search` (`Ctrl+K` / click) + `Compare` (`+`, secondary `%` or new scale).
  2. **Time & Style Group:** Quick presets (`15m`, `30m`, `1h`, `2h`, `4h`, `1D`, `1W`) + `Interval Dropdown` (with custom interval builder) + `Chart Type` (`Candles`, `Bars`, `Line`, `Area`, `Baseline`, `Heikin Ashi`).
  3. **Analysis Group:** `Indicators` (search + active count badge) + `Alert` (`Alt+A`) + `Bar Replay` (active/inactive toggle) + `Undo` (`Ctrl+Z`) / `Redo` (`Ctrl+Y`, disabled when stack empty).
  4. **Workspace & Export Group:** `Layout` (`1`, `2-Split`, `4-Grid`) + `Save` (`Ctrl+S` + dirty indicator) + `Settings` (gear) + `Fullscreen` (`Shift+F`) + `Snapshot` (PNG download/clipboard + toast error handling).
  5. **AlphaForge Group:** `Feed Provenance` pill (`LIVE` / `INDICATIVE` / `SIMULATED`).
- **Responsive Overflow (`<768px`):** Retains `Symbol`, `Interval`, `Chart Type`, `Indicators`; collapses `Compare`, `Alert`, `Replay`, `Undo/Redo`, `Layout`, `Save`, `Snapshot` into an overflow `...` menu.

---

## 3. Replay Integrity & Live Recovery (Amends D16)

- **Live Recovery on Exit Replay:** Exiting Replay **must** re-establish the WebSocket subscription, execute REST gap backfill for `[last_final_time_utc_ms .. now]`, deduplicate by `(provider_id, canonical_instrument_id, interval, time_utc_ms, sequence_id)`, and only then mark `ws_connection_health: "connected"`.
- **Signal Event Time vs. Availability Time:** `SignalOverlay` distinguishes `event_time_utc_ms` (bar time) from `available_at_utc_ms` (decision/publish time). Replay renders signals **only** when `available_at_utc_ms <= replay_cursor_utc_ms`.
- **Reproducibility:** Replay sessions record `market_data_snapshot_id`, `dataset_sha256`, `model_version`, `strategy_config_hash`, and `indicator_params`.

---

## 4. Indicator Calculation Standards & Validation Vectors (Amends D19)

| Indicator | Mathematical Convention | Warm-up & Edge Cases | Reference Vector |
|---|---|---|---|
| **SMA(N)** | Arithmetic mean of last `N` closes | `null` for `index < N - 1` | `[10, 11, 12], N=3 -> 11.0` |
| **EMA(N)** | `k = 2 / (N + 1)`; seeded with `SMA(N)` at index `N - 1` | `null` for `index < N - 1` | `SMA` seed + recursive `EMA` |
| **RSI(N)** | Wilder's smoothing (`alpha = 1 / N`) on gains/losses | `100` if avgLoss `== 0`; `null` for `index < N` | `N=14`, Wilder's |
| **MACD(12,26,9)** | `EMA(12) - EMA(26)`; Signal = `EMA(9)` of MACD; Hist = `MACD - Signal` | `null` until `26 + 9 - 2` | Standard `12,26,9` |
| **BB(20,2)** | `SMA(20) ± 2 * population_stddev(20)` (`ddof=0`) | `null` for `index < 19` | `ddof=0` |
| **VWAP** | `sum(typical_price * volume) / sum(volume)` anchored to UTC/session open | Skip/carry-forward if `volume == 0` | Session-anchored |

---

## 5. Workspace Persistence & Authorization (Amends D17)

- **Server-Derived Ownership:** `tenant_id` and `user_id` are extracted **exclusively** from the verified server session/JWT—client-supplied tenant IDs are rejected (`403`).
- **Conflict & Retry:** `PUT /api/v1/workspace/layouts/{id}` enforces `version` optimistic concurrency (`409 Conflict` on stale write); failed autosaves retry with exponential backoff (`2s`, `4s`, `8s`) while preserving an offline draft in `localStorage`.

---

## 6. Multi-Chart Resource Architecture (Amends D18)

- **Shared Market-Data Subscriptions:** A single `MarketDataSubscriptionManager` reference-counts `(canonical_instrument_id, interval)` streams across panes—two panes viewing `BTCUSDT 15m` share **one** WebSocket/REST subscription.
- **SyncBus Loop Prevention:** `SyncBus` tags every emitted event with `source_pane_id`; receiving panes ignore events where `event.source_pane_id === pane_id`.
- **Cross-Interval Crosshair:** Maps pointer `time_utc_ms` to the nearest bar `<= time_utc_ms` on panes with different intervals.

---

## 7. Internal Consistency Reconciliations
- **Chart Settings:** Standardized on **5 core tabs** (`Symbol`, `Status line`, `Scales`, `Canvas`, `Trading`) in Phase 1, with `Alerts` and `Events` tabs deferred to Phase 3.
- **Custom Intervals:** Deferred to Phase 1B (after core presets).
- **Persistence Authority:** Backend Workspace API is authoritative; `localStorage` is strictly an offline draft/preference cache.

---

## 8. Decision Register

| ID | Decision / Question | Status |
|---|---|---|
| **DR-01** | 3-Layer Architecture (`Layer A/B/C`) + Lightweight Charts retention | **CONFIRMED** |
| **DR-02** | `4` cursor modes + `28` persistent tools = `32` `DrawingToolType` members | **CONFIRMED** |
| **DR-03** | Shared `MarketDataSubscriptionManager` with ref-counting | **PROPOSED (Awaiting Owner Approval)** |
| **DR-04** | Backend Workspace API PostgreSQL JSONB schema ownership | **OPEN QUESTION** |
| **DR-05** | `ALPACA_API_KEY` vs `POLYGON` provisioning for non-crypto equities | **EXTERNAL PROVISIONING** |
