# AF-CHART-CURRENT-STATE-001 — AlphaForge Existing Chart Experience: Complete Functional & UX Audit

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Branch / Commit:** `feature/af-ai-initiative` @ `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Reference Baselines:** `TV-CHART-ANATOMY-001`, `TV-CHART-ANATOMY-002`  
**Status:** COMPLETE CURRENT-STATE AUDIT — AWAITING OWNER REVIEW  
**Implementation Authority:** NOT GRANTED

---

## D1 — Existing Chart Screen Anatomy (Five Workspace Zones)

1. **Z1 — Top Control System:** [top-toolbar.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/top-toolbar.tsx) — Symbol cycle/display, interval presets (`15m`, `30m`, `1h`, `2h`, `4h`, `1D`, `1W`), chart style selector, `Indicators` modal trigger, `Alert` modal trigger, `Replay` toggle, `Settings` modal trigger, `Fullscreen`, `Snapshot` (stub).
2. **Z2 — Left Drawing & Annotation System:** [drawing-toolbar.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/drawing-toolbar.tsx) + [drawing-engine.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/drawing-engine.ts) — 28-tool palette (cursors, trendlines, fib, shapes, text, patterns, measurement) rendered on an HTML5 `<canvas>` overlay.
3. **Z3 — Central Chart Canvas:** [supercharts-workstation.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/supercharts-workstation.tsx) + [multi-pane-orchestrator.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/multi-pane-orchestrator.ts) — Lightweight Charts (`IChartApi`) rendering candlesticks/bars/area/line/baseline/heikin-ashi, subtle bottom 15% volume histogram, [in-chart-legend.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/in-chart-legend.tsx), [quick-execution-widget.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/quick-execution-widget.tsx), and [canvas-context-menu.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/canvas-context-menu.tsx).
4. **Z4 — Right Workspace Dock:** [right-dock.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/right-dock/right-dock.tsx) — Collapsible 320px drawer (overlay on `<md` viewports) with `Watchlist`, `Alerts` (live create/toggle/delete), `Object Tree` (`OT`), `Pine Editor` (`PE`), `Market Screener` (`SC`), `News`, `Data Window`, `Hotlists`, and `Calendar`.
5. **Z5 — Bottom Analysis Workspace:** [bottom-time-bar.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/bottom-time-bar.tsx) + conditional `RSI (14)` sub-pane (`140px`) + `Bar Replay` control bar when active.

---

## D2 — Repository & Component Inventory

| Component / File | Responsibility | Classification |
|---|---|---|
| [page.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/chart/page.tsx) | `/chart` route entry with `<Suspense>` | Implemented and functional |
| [supercharts-workstation.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/supercharts-workstation.tsx) | Orchestrates chart, WS, API, persistence, modals | Implemented and functional |
| [multi-pane-orchestrator.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/multi-pane-orchestrator.ts) | Lightweight Charts main + RSI pane wrapper | Implemented and functional |
| [drawing-engine.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/drawing-engine.ts) | HTML5 canvas drawing overlay | Implemented, partially functional (no reload persistence) |
| [indicators-dialog.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/dialogs/indicators-dialog.tsx) | Searchable built-in indicator catalog | Implemented, partially functional (toggles `RSI` only) |
| [chart-settings-dialog.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/dialogs/chart-settings-dialog.tsx) | 5-tab Chart Settings + Dark/Light theme | Implemented and functional |
| [alert-dialog.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/dialogs/alert-dialog.tsx) | Price alert creator synced to Right Dock | Implemented and functional |
| [canvas-context-menu.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/canvas-context-menu.tsx) | Right-click canvas menu | Implemented and functional |
| [floating-drawing-toolbar.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/floating-drawing-toolbar.tsx) | Floating drawing style/lock/delete bar | Implemented, not yet wired to selection |
| [route.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/api/market/bars/route.ts) | `/api/market/bars` BFF + Python MDS proxy | Implemented and functional |

---

## D3 & D4 — Functional Interaction & Market Data Report

- **Market Data Classification:**
  - **Crypto (`*USDT` / `*BUSD`):** **LIVE DATA** via `/api/market/bars` (Binance public REST) + `wss://stream.binance.com:9443/ws/<sym>@kline_<iv>` (bucket-aligned `k.t`).
  - **Equities (`AAPL`, `NVDA`, `SPX`):** **SYNTHETIC DATA** (`INDICATIVE` badge, static at last bar) unless `ALPACA_API_KEY` or `BACKEND_URL` (`polygon`) is configured.
- **Persistence (`localStorage` `af_supercharts_state_v1`):** Persists `activeInterval`, `activeStyle`, `scaleMode`, `showRSI`, `alerts`, and `chartSettings` across reload. Drawings and multi-chart layouts do **not** yet persist.
- **Stubs Remaining:** `onTakeScreenshot` (`alert(...)`), `QuickExecutionWidget` paper-trade confirmation (`alert(...)`), `Bar Replay` UI bar (does not yet truncate historical bars in `orchestrator`), `Pine Editor` `Add to Chart` (toggles `RSI` instead of compiling Pine).

---

## D5 — Visual & UX Audit

- **Desktop (`1920 × 993`):** Dark `#131722` workstation with clear 5-zone hierarchy; volume histogram restricted to bottom 15% without obscuring candlesticks.
- **Mobile (`<md`):** `RightDock` drawer overlays cleanly (`fixed right-12 top-11 bottom-9`), preserving chart canvas width.

---

## D6 — TradingView Comparison Matrix

| Reference Capability | AlphaForge Current State | Classification | Gap |
|---|---|---|---|
| Symbol search | Cycles `INSTRUMENTS` array on click | **C — Partially implemented** | No searchable multi-asset Symbol Search modal |
| Compare symbols | Not implemented | **E — Not implemented** | No overlay comparison series |
| Timeframe controls | Quick presets + interval config | **B — Modified AlphaForge** | No custom-interval creator |
| Chart types | 6 styles (`candlestick`, `bar`, `area`, `line`, `baseline`, `heikin_ashi`) | **B — Modified AlphaForge** | No Renko/Kagi/P&F/Range |
| Indicators | `IndicatorsDialog` + `RSI` pane | **C — Partially implemented** | `SMA`/`EMA`/`MACD`/`BB`/`VWAP` not yet rendered |
| Alerts | `AlertDialog` + Right-Dock `Alerts` + `localStorage` | **B — Modified AlphaForge** | Client-side only; no server/webhook delivery |
| Bar Replay | `Replay` control bar UI | **D — Visual-only** | Does not truncate/step historical bars |
| Undo / Redo | Not in top toolbar | **E — Not implemented** | No action history stack |
| Layout management | `1-Chart` / `2-Split` toggle in Replay bar | **C — Partially implemented** | No 2–16 grid or cross-pane sync |
| Chart settings | 5-tab `ChartSettingsDialog` + `localStorage` | **B — Modified AlphaForge** | Missing `Alerts` & `Events` tabs |
| Snapshot | `alert(...)` stub | **D — Visual-only** | No PNG download/clipboard export |
| Drawing toolbar | 28-tool HTML5 canvas overlay | **C — Partially implemented** | No reload persistence or floating toolbar wiring |
| Watchlist & Right Dock | `Watchlist`, `Alerts`, `OT`, `PE`, `SC`, `News`, `Calendar` | **B — Modified AlphaForge** | `News`/`Calendar` use static sample items |

---

## D7 — AlphaForge Differentiation Assessment

AlphaForge's `QuickExecutionWidget` (bid/ask/spread), `INDICATIVE` vs `LIVE` feed-classification badge, and `MarketDataProvenance` contract (`AF-MARKET-DATA-004`) directly support quantitative signal supervision and research traceability, distinguishing it from a generic retail charting clone.

---

## D8 — Gap Register & Prioritization (`P0`–`P3`)

- **P0:** Wire `Symbol Search` modal; render `SMA`/`EMA`/`MACD`/`BB`/`VWAP` in `multi-pane-orchestrator.ts`; persist drawings in `localStorage`/backend.
- **P1:** Wire `Bar Replay` bar truncation; implement PNG `Snapshot` export; wire `FloatingDrawingToolbar` to selected drawing.
- **P2:** Multi-chart `2-Split`/`4-Split` with `Symbol`/`Interval`/`Crosshair` sync; `Undo/Redo` stack.
- **P3:** Pine Script compiler/runtime; broker live-execution integration.

---

## D9 & D10 — Executive Current-State Assessment

AlphaForge's `/chart` workstation (`feature/af-ai-initiative` @ `50ca7561`) has a **functional Lightweight Charts core**, **live Binance crypto REST + WebSocket streaming**, **real Settings/Alert/Indicators/Context-Menu modals**, and **localStorage workspace persistence**. Key remaining gaps are **Symbol Search**, **rendering non-RSI indicators**, **drawing persistence**, **functional Bar Replay truncation**, and **PNG Snapshot export**.

**Final Status:** AUDIT COMPLETE — AWAITING OWNER REVIEW.  
**Implementation Authority:** NOT GRANTED.
