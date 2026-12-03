# AF-CHART-ARCHITECTURE-001 — AlphaForge Chart Workstation: Target Architecture & Complete Capability Specification

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Baseline:** `feature/af-ai-initiative` @ `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Reference Baselines:** `TV-CHART-ANATOMY-001`, `TV-CHART-ANATOMY-002`, `AF-CHART-CURRENT-STATE-001`, `AF-MARKET-DATA-004`  
**Status:** TARGET ARCHITECTURE SPECIFICATION — AWAITING OWNER REVIEW  
**Implementation Authority:** NOT GRANTED (Research & Architecture Specification Only)

---

## D1 — Existing Architecture & Component Dependency Map

```mermaid
flowchart TB
    Page["/chart (page.tsx)"] --> WS["SuperchartsWorkstation (supercharts-workstation.tsx)"]
    WS --> Top["TopToolbar"]
    WS --> Left["DrawingToolbar (28 tools)"]
    WS --> Orch["SuperchartMultiPaneOrchestrator (Lightweight Charts)"]
    WS --> Draw["CanvasDrawingEngine (HTML5 <canvas>)"]
    WS --> Dock["RightDock (Watchlist, Alerts, OT, PE, SC, News, Cal)"]
    WS --> Bot["BottomTimeBar"]
    WS --> Modals["IndicatorsDialog / ChartSettingsDialog / AlertDialog / CanvasContextMenu"]
    WS -->|"REST + WS"| API["/api/market/bars + Binance WS"]
```

- **Retained as-is (`REUSE`):** `page.tsx`, `BottomTimeBar`, `ChartSettingsDialog`, `AlertDialog`, `CanvasContextMenu`, `InChartLegend`, `QuickExecutionWidget`.
- **Requires extension (`EXTEND`):** `SuperchartsWorkstation`, `SuperchartMultiPaneOrchestrator`, `CanvasDrawingEngine`, `IndicatorsDialog`, `RightDock`, `/api/market/bars`.
- **Requires new capability (`NEW`):** `SymbolSearchDialog`, `ReplayController` (data truncation + look-ahead guard), `WorkspacePersistenceService` (backend sync), `SignalOverlayAdapter` (Layer B).

---

## D2 — Target Workstation Architecture (3-Layer Model)

1. **Layer A — Professional Charting Foundation:** Lightweight Charts multi-pane rendering, 28-tool drawing engine, symbol search, timeframes, indicators, alerts, layouts, settings. Independent of any AI/signal provider.
2. **Layer B — AlphaForge Intelligence:** Quantitative signal markers, confidence bands, entry/SL/TP overlays, regime tags, risk/supervisory decisions, AI explanations. Consumes Layer A's overlay API without coupling Layer A to AI models.
3. **Layer C — Research Integrity:** `MarketDataProvenance` (`AF-MARKET-DATA-004`), deterministic `ReplayController` (no future-data leakage), `MarketSnapshotRef` (`dataset_sha256`), and `SIMULATED` isolation.

---

## D3 — Complete Functional Capability Specification

| Capability | Action | Current Status |
|---|---|---|
| Symbol Search & Instrument Mgmt | **NEW** | `SymbolSearchDialog` with asset-class tabs (`Stocks`, `Crypto`, `Indices`, `Forex`) |
| Timeframe & Chart-Type Mgmt | **EXTEND** | `TopToolbar` + `interval-config.ts` (add custom intervals & `Hollow`/`Area` parity) |
| Multi-Pane Indicators | **EXTEND** | `SuperchartMultiPaneOrchestrator` + `IndicatorsDialog` (`SMA`, `EMA`, `MACD`, `BB`, `VWAP`, `RSI`) |
| Drawing & Annotation Engine | **EXTEND** | `CanvasDrawingEngine` + `FloatingDrawingToolbar` + per-symbol persistence |
| Alerts & Event Mgmt | **EXTEND** | `AlertDialog` + `RightDock` Alerts + backend webhook/notification sync |
| Historical Replay | **NEW** | `ReplayController` truncating `CanonicalBar[]` at `replay_cursor_utc_ms` |
| Multi-Chart Layouts & Sync | **NEW** | `1`, `2-Split`, `4-Grid` with `Symbol`/`Interval`/`Crosshair`/`Time` sync |
| Workspace Persistence | **EXTEND** | `localStorage` (transient/local) + Backend Workspace API (multi-device) |

---

## D4 — Market-Data & Chart-Rendering Integration Design

- **REST Backfill (`EXTEND`):** `/api/market/bars` proxies to Python `MarketDataService` (`BACKEND_URL`) with `bff_direct_dev` fallback, validating `high >= low`, monotonic `time_utc_ms`, and `is_final` flags.
- **WebSocket Lifecycle (`EXTEND`):** Bucket-aligned updates (`time_utc_ms`), exponential backoff reconnect, mandatory REST gap backfill on reconnect (`AF-MARKET-DATA-004`), and stale-feed detection (`> 2 × interval` during active session).
- **Provenance Preservation:** `MarketDataProvenance` flows from `MarketDataService` -> `/api/market/bars` -> `InChartLegend` badge (`LIVE` vs `INDICATIVE` / `SIMULATED`).

---

## D5 — Drawing & Annotation Engine Specification

- **Object Identity & Lifecycle (`EXTEND`):** `ChartDrawingEntity` keyed by `(id, canonical_instrument_id)` with `anchors: { time: UTCTimestamp, price: number }[]`, `locked`, `visible`, `zIndex`.
- **Coordinate Transformation:** Anchors stored in `(time, price)` data-space, projected to pixel-space on pan/zoom/resize via `chart.timeScale().timeToCoordinate()` and `series.priceToCoordinate()`.
- **Toolbar & Persistence (`EXTEND`):** Wire `CanvasDrawingEngine` selection callback to `FloatingDrawingToolbar` (`color`, `lock`, `visible`, `delete`) and persist `ChartDrawingEntity[]` per `canonical_instrument_id` in `localStorage` + backend workspace API.
- **Undo/Redo (`NEW`):** Command-pattern stack (`DrawCommand`, `DeleteCommand`, `ModifyCommand`) bound to `Ctrl+Z` / `Ctrl+Y`.

---

## D6 — Indicator & Multi-Pane Architecture

- **Overlay Indicators (`paneIndex: 0`, `EXTEND`):** `SMA`, `EMA`, `BB` (upper/middle/lower), `VWAP` rendered on `mainChart` via `addLineSeries`.
- **Separate-Pane Indicators (`paneIndex >= 1`, `EXTEND`):** `RSI`, `MACD` (histogram + signal + MACD line) rendered in synchronized sub-panes with `timeScale` sync.
- **Lifecycle & Recalculation:** Parameterized `IndicatorInstance[]` recalculated deterministically from the **same** `CanonicalBar[]` array (or truncated `Replay` slice) on symbol/timeframe/replay-cursor change.

---

## D7 — Historical Replay & Research Integrity Specification

- **Deterministic Replay Cursor (`NEW`):** `ReplayController` holds `fullBars: CanonicalBar[]` and `cursorIndex: number`.
- **Zero Look-Ahead Guarantee:** `orchestrator.setData(fullBars.slice(0, cursorIndex + 1))` and all indicators/signals compute **strictly** on `fullBars.slice(0, cursorIndex + 1)`—future bars are never passed to the chart or indicator/signal engines.
- **Controls:** `Jump to bar`, `Play/Pause` (configurable speed `1x`, `2x`, `5x`), `Step +1`, `Exit Replay` (restores full live series + WS stream).

---

## D8 — Workspace State & Persistence Design

| State Category | Examples | Storage Tier |
|---|---|---|
| **Transient UI State** | Crosshair position, open modal, `Replay` cursor | In-memory React state only |
| **Local Device Preferences** | `theme` (Dark/Light), `RightDock` collapsed state | `localStorage` (`af_supercharts_state_v1`) |
| **Persistent Workspace State** | Saved layouts, multi-chart sync flags, `ChartDrawingEntity[]`, `IndicatorInstance[]`, `ChartAlertItem[]` | Backend Workspace API (PostgreSQL/JSONB) with `localStorage` cache |

---

## D9 — AlphaForge Intelligence Integration Specification (Layer B)

- **Signal Overlays (`NEW`):** `SignalOverlayAdapter` maps AlphaForge `SignalEvaluation` (`entry`, `stop_loss`, `take_profit`, `confidence`, `regime`, `supervisory_decision`) to Lightweight Charts `createPriceLine` + `setMarkers` without modifying Layer A core.
- **Research Traceability:** Every displayed signal links to its `MarketSnapshotRef` (`market_data_snapshot_id`, `dataset_sha256`) and opens in `RightDock` Signal Intelligence / Data Window.

---

## D10 — TradingView Capability Mapping & Justified Deviations

- **Adopted:** 5-zone workspace, `CA-S01`–`CA-S12` geometry, per-symbol drawing preservation, 7-tab Settings, `Object Tree`, `Bar Replay` truncation.
- **Justified Deviations:**
  - **No Social/Broker Execution:** TradingView `Publish` idea-sharing and live broker order routing are **excluded** (AlphaForge is a quantitative research & signal supervision workstation; `QuickExecutionWidget` remains paper/simulated only).
  - **Explicit `SIMULATED` / `LIVE` Provenance:** AlphaForge surfaces `MarketDataProvenance` prominently in `InChartLegend`.

---

## D11 — Engineering Dependency Map & Phased Roadmap

1. **Phase 1 (Foundation):** `SymbolSearchDialog` (`NEW`) + `Overlay/Pane Indicators` (`SMA`, `EMA`, `MACD`, `BB`, `VWAP` in `EXTEND`) + `FloatingDrawingToolbar` selection wiring (`EXTEND`).
2. **Phase 2 (Research Integrity):** `ReplayController` with look-ahead guard (`NEW`) + `Undo/Redo` stack (`NEW`) + PNG `Snapshot` export (`EXTEND`).
3. **Phase 3 (Persistence & Multi-Chart):** Backend Workspace Persistence API (`NEW`) + `2-Split`/`4-Grid` synchronized layouts (`NEW`).
4. **Phase 4 (Layer B Intelligence):** `SignalOverlayAdapter` (`NEW`) + `MarketSnapshotRef` traceability (`EXTEND`).

---

## D12 — Technical Risks, Decisions Required & Acceptance Criteria

- **Risks:** Lightweight Charts memory leaks on rapid symbol/pane recreation (mitigate via strict `destroy()` lifecycle); `localStorage` quota limits for heavy drawing sets (mitigate via Backend Workspace API).
- **Decisions Required:** Confirm Backend Workspace API schema ownership; confirm `ALPACA_API_KEY` vs `POLYGON` provisioning for non-crypto equities.
- **Acceptance Criteria:** `0` look-ahead bars exposed during `Replay`; `100%` of `SMA`/`EMA`/`MACD`/`BB`/`VWAP`/`RSI` recalculated on symbol/timeframe/replay change; `100%` drawing & layout restoration across reload; `0` TypeScript/build errors.

---

## D13 — Complete Header Architecture & TradingView Comparison

| Header Control | Action | Target Behavior | TV Parity |
|---|---|---|---|
| Symbol Search | **NEW** | Modal with asset-class tabs, exchange badge, `canonical_instrument_id` resolution | Equivalent |
| Compare | **NEW** | Overlay secondary series (`%` or new price scale) | Equivalent |
| Intervals + Custom | **EXTEND** | Quick presets + dropdown + custom interval builder | Equivalent |
| Indicators | **EXTEND** | `SMA`, `EMA`, `MACD`, `BB`, `VWAP`, `RSI` | Core parity |
| Alerts | **EXTEND** | `AlertDialog` + backend webhook/notification persistence | Equivalent |
| Bar Replay | **NEW** | `ReplayController` with zero-look-ahead truncation | Equivalent |
| Undo / Redo | **NEW** | Command stack (`Ctrl+Z` / `Ctrl+Y`) for drawings & indicators | Equivalent |
| Layout & Save Status | **NEW** | `1`/`2-Split`/`4-Grid` + dirty-state `Save` badge + autosave | Equivalent |
| Snapshot | **EXTEND** | PNG download + clipboard copy | Equivalent |
| Settings & Fullscreen | **REUSE** | 7-tab `ChartSettingsDialog` + browser Fullscreen API | Equivalent |

---

## D14 — 28-Tool Drawing Functional Matrix

All 28 tools in `DrawingToolType` (`src/lib/charting/types.ts`) follow a unified lifecycle: `Activate -> Anchor Placement -> Live Preview -> Commit -> Select (FloatingToolbar) -> Drag/Edit -> Lock/Hide -> Delete -> Persist -> Undo/Redo`.

- **Cursors (4):** `cursor_crosshair`, `cursor_dot`, `cursor_arrow`, `cursor_eraser` (instant mode switch / click-to-delete).
- **Lines & Rays (7):** `trendline`, `info_line`, `trend_angle`, `horizontal_line` (1-anchor), `horizontal_ray`, `vertical_line` (1-anchor), `parallel_channel` (3-anchor).
- **Gann & Fib (4):** `fib_retracement`, `fib_extension` (3-anchor), `fib_channel` (3-anchor), `fib_timezone`.
- **Shapes (6):** `brush`, `highlighter` (freehand polyline), `rectangle`, `ellipse`, `path`, `curve` (multi-anchor).
- **Text (4):** `text`, `anchored_text`, `callout`, `price_label` (1-anchor + inline text edit).
- **Patterns (3):** `head_and_shoulders`, `elliott_wave_15`, `triangle_pattern` (multi-anchor).
- **Prediction & Measurement (4):** `long_position`, `short_position` (entry/SL/TP risk-reward), `price_range_ruler`, `date_range_ruler`.

---

## D15 — Canonical Instrument, Timestamp & Market-Data Contracts

- **Timestamp Contract:** All backend/storage/API bars use `time_utc_ms` (epoch milliseconds, bar open time). Conversion to Lightweight Charts `UTCTimestamp` (seconds) occurs **strictly** at the rendering boundary: `Math.floor(time_utc_ms / 1000) as UTCTimestamp` (never passing milliseconds directly to `setData`).
- **Provenance & Freshness:** Every bar carries `MarketDataProvenance` (`provider_id`, `source_authority`, `delivery_path`, `feed_entitlement`, `operational_freshness`, `market_session_state`).

---

## D16 — Replay Isolation & Zero-Look-Ahead Verification

- **Hard Isolation:** `ReplayController` slices `fullBars.slice(0, cursorIndex + 1)` **before** passing data to `orchestrator.setData()`, indicator calculators, or `SignalOverlayAdapter`.
- **Cache & WS Isolation:** While `replayActive === true`, live WebSocket `update()` calls are buffered/ignored and never appended to the chart until `Exit Replay`.
- **Verification:** Automated test asserts `max(renderedBar.time_utc_ms) <= replay_cursor_utc_ms` across all panes, indicators, and signals.

---

## D17 — Workspace Persistence API & Schema

- **Endpoints:** `GET /api/v1/workspace/layouts`, `PUT /api/v1/workspace/layouts/{layout_id}` (optimistic concurrency via `version: number`, returning `409 Conflict` on stale write).
- **Schema:** `{ layout_id, tenant_id, name, version, updated_at_utc_ms, grid_mode, sync_flags, panes: [{ pane_id, canonical_instrument_id, interval, chart_style, indicators, drawings }] }`.
- **Autosave:** Debounced `2,000 ms` after drawing/indicator/settings mutation; `localStorage` serves as offline draft cache.

---

## D18 — Multi-Chart Lifecycle & Synchronization

- **Resource Management:** Each pane owns an isolated `SuperchartMultiPaneOrchestrator` + `CanvasDrawingEngine`; `useEffect` cleanup **must** call `orchestrator.destroy()` and close WS subscriptions to prevent memory leaks.
- **Sync Bus:** Workspace-level `SyncBus` broadcasts `symbol`, `interval`, `crosshair` (`time_utc_ms`), `time`, and `date_range` events to subscribed panes based on `sync_flags`.

---

## D19 — Indicator Calculation & Validation Specification

- **Deterministic Pure Functions:** `computeSMA`, `computeEMA`, `computeMACD`, `computeBollingerBands`, `computeVWAP`, `computeRSI` operate on `CanonicalBar[]` with explicit parameter validation (`period >= 1`, `stdDev > 0`).
- **Recalculation:** Triggered deterministically on `bars` change, parameter change, or `Replay` cursor step.

---

## D20 — Signal Overlay Contract & Historical Visibility

- **Contract:** `SignalOverlay { signal_id, canonical_instrument_id, time_utc_ms, direction, entry, stop_loss, take_profit, confidence, supervisory_decision, market_data_snapshot_id }`.
- **Historical Visibility:** Signals are rendered **only** when `signal.time_utc_ms <= visible_or_replay_max_time_utc_ms`.

---

## D21 — Performance, Reliability & Security Acceptance Criteria

- **Performance:** `60 fps` pan/zoom on `1,000+` bars; `< 50 ms` indicator recalculation.
- **Reliability:** `0` memory leaks on 20x symbol/layout switches; `0` look-ahead bars in Replay.
- **Security:** `403` fail-closed on unentitled feeds; `tenant_id` scoped workspace persistence.
- **Build Gate:** `npx tsc --noEmit`, `npm run lint`, `npm run build`, and automated unit/integration tests must pass.

---

## Revised Engineering Sequence (Phase 0–Phase 4)

- **Phase 0 — Architecture Contracts:** Freeze `CanonicalBar`, `UTCTimestamp` adapter, `MarketDataProvenance`, `SignalOverlay`, and Workspace schema.
- **Phase 1 — Professional Charting Foundation:** `SymbolSearchDialog`, `Compare`, `Indicators` (`SMA`/`EMA`/`MACD`/`BB`/`VWAP`), `FloatingDrawingToolbar`, `Undo/Redo`, `Snapshot`.
- **Phase 2 — Research Integrity & Historical Replay:** `ReplayController` with zero-look-ahead guard & WS isolation.
- **Phase 3 — Workspace Persistence & Multi-Chart Infrastructure:** Backend Workspace API (`version` conflict handling) + `2-Split`/`4-Grid` `SyncBus`.
- **Phase 4 — AlphaForge Intelligence Integration:** `SignalOverlayAdapter` + `MarketSnapshotRef` traceability.

**Final Status:** CONSOLIDATED REVISION COMPLETE — AWAITING OWNER APPROVAL.  
**Implementation Authority:** NOT GRANTED.
