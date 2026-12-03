# TV-CHART-ANATOMY-002 — TradingView Chart Workspace Top Control System: Complete Functional & Interaction Discovery

**Programme:** AlphaForge Research  
**Workstream:** Chart Experience Engineering  
**Reference Product:** TradingView Supercharts (`https://www.tradingview.com/chart/`)  
**Status:** COMPLETE DISCOVERY (SINGLE-OPERATOR `Basic` PLAN) — AWAITING OWNER REVIEW  
**Authorization:** Research, inspection, interaction testing, documentation, and evidence collection ONLY  
**Implementation Authority:** NOT GRANTED

---

## D1 — Complete Top Control Inventory

| Control ID | Control Name | Functional Domain | Location | Control Type | Primary Function | Secondary Actions | Dependencies | Persistence | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| TC-01 | Main Menu / Account | Account & Workspace | Top-left `(0,0)` | Avatar/Menu button | Account profile, theme, keyboard shortcuts, workspace menu | Sign out, billing, dark/light mode | Auth session | Account-level | [TVCA-CAP-019](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-019_auth_baseline.png) |
| TC-02 | Symbol Search | Instrument & Symbol | Left of top bar | Search trigger button | Opens Symbol Search modal (`All`, `Stocks`, `Funds`, `Futures`, `Forex`, `Crypto`, `Indices`, `Bonds`, `Economy`, `Options`) | Recent symbols, exchange filter | Active chart pane | Chart-level | [TVC2-02](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-02_symbol_search.png) |
| TC-03 | Compare or Add Symbol | Instrument & Symbol | Right of Symbol Search | `+` icon button | Overlays a comparison symbol on active chart | Same % scale vs new price scale | Active chart pane | Chart-level | [TVC2-03](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-03_compare_symbol.png) |
| TC-04 | Timeframe Quick Presets & Menu | Timeframe Control | After Compare | Preset buttons + dropdown | Switches bar resolution (`5m`, `15m`, `1h`, `4h`, `D`, plus full interval menu) | Star/favorite intervals, custom intervals (`Pro+`) | Symbol data availability | Chart-level | [TVC2-04](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-04_timeframe_dropdown.png) |
| TC-05 | Chart Type | Visualization | After Timeframe | Icon dropdown | Switches plot type (21 types: `Candles`, `Bars`, `Hollow`, `Heikin Ashi`, `Line`, `Area`, `Baseline`, `Renko`, `Kagi`, `P&F`, `Range`, etc.) | Favorites, learn/help | Plan tier for intraday Renko/Range | Chart-level | [TVCA-CAP-005](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-005_chart_types_menu.png) |
| TC-06 | Indicators, Metrics & Strategies | Technical Studies | Center-left | Button + dropdown | Opens Indicators modal (`Personal`, `Built-in`, `Community`) | Favorites, templates | Plan indicator-count limit | Chart-level | [TVCA-CAP-007](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-007_indicators_dialog.png) |
| TC-07 | Alert | Alert Management | Center | Button (`Alt+A`) | Opens Create Alert modal (Condition, Trigger, Expiration, Message, Notifications) | Syncs with Right-Dock Alerts | Plan active-alert limit | Account-level | [TVC2-05](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-05_alert_dialog.png) |
| TC-08 | Bar Replay | Historical Analysis | Center | Toggle button | Enters Bar Replay mode with playback/step/speed bar | Jump to date, exit replay | Plan intraday-replay limit | Temporary session | [TVCA-CAP-019](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-019_auth_baseline.png) |
| TC-09 | Undo / Redo | Action History | Center | Dual icon buttons (`Ctrl+Z` / `Ctrl+Y`) | Reverses/reapplies drawing and indicator actions | Disabled when stack empty | Active chart action stack | Session-only | [TVC2-01](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-01_top_toolbar_baseline.png) |
| TC-10 | Layout Setup & Sync | Multi-Chart Workspace | Right-center | Grid icon button | Selects 1–16 pane layouts & sync toggles (`Symbol`, `Interval`, `Crosshair`, `Time`, `Date Range`) | Multi-chart (`Essential+`) | Plan tier (`Basic` = 1 pane) | Layout-level | [TVCA-CAP-027](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-027_basic_plan_save_limit_gate.png) |
| TC-11 | Save / Manage Layouts | Cloud & Sharing | Right-center | Split button (`Ctrl+S`) | Saves current layout; dropdown for Rename, Make a Copy, Autosave, Load Layout | Sharing toggle | Plan saved-layout limit (`Basic` = 1) | Cloud/Account | [TVCA-CAP-027](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-027_basic_plan_save_limit_gate.png) |
| TC-12 | Quick Search | Workspace Utility | Right | Magnifying glass (`Ctrl+K`) | Global command/tool/symbol/setting search | Jump to any chart action | Workspace | Temporary | [TVC2-06](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-06_quick_search.png) |
| TC-13 | Chart Settings | Configuration | Right | Gear icon | Opens 7-tab Settings (`Symbol`, `Status line`, `Scales and lines`, `Canvas`, `Trading`, `Alerts`, `Events`) | Templates, Apply to all | Active chart / layout | Chart/Layout | [TVCA-CAP-006](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-006_chart_settings.png) |
| TC-14 | Fullscreen | Workspace Utility | Right | Expand icon (`Shift+F`) | Enters/exits browser fullscreen for chart | `Esc` exits | Browser Fullscreen API | Temporary | [TVC2-01](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-01_top_toolbar_baseline.png) |
| TC-15 | Take a Snapshot | Export & Sharing | Right | Camera icon | Opens Snapshot menu (`Download image`, `Copy image`, `Copy link`, `Open in new tab`, `Tweet`) | — | Active chart | Temporary | [TVC2-07](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-07_snapshot_menu.png) |
| TC-16 | Trade | Execution & Broker | Far-right | Action button | Opens Broker / Paper Trading / Replay Trading panel | Account/broker selector | Broker/Account state | Account-level | [TVC2-13](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-13_trade_panel.png) |
| TC-17 | Publish | Publishing & Community | Far-right | Action button | Opens Idea / Script publication workflow | Community visibility | Account auth | Account-level | [TVC2-01](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-01_top_toolbar_baseline.png) |

---

## D2 & D3 — Interaction Specification & Menu Anatomy

- **Initial State -> Activation -> Selection -> Persistence -> Reversibility:**
  - **Symbol Search (`TC-02`):** Clicking `NVDA` opens a centered modal with search input, asset-class filter pills, and exchange-tagged rows. Selecting a symbol immediately replaces the active pane's series while **preserving** active indicators, drawings (per-symbol stored), and chart settings.
  - **Timeframe (`TC-04`):** Clicking a preset (`5m`, `15m`, `1h`, `4h`, `D`) updates immediately without closing any workspace panel; `Undo` does **not** reverse timeframe/symbol changes.
  - **Indicators (`TC-06`):** Clicking an indicator adds it immediately (overlays onto main pane; oscillators into a new lower study pane) with an `"Indicator added to chart"` toast; reversible via `Ctrl+Z` (`TC-09`) or legend `×`.
  - **Save (`TC-11`):** Shows blue `"Save"` badge when unsaved changes exist; on `Basic` plan, attempting to save a 2nd layout triggers the `"Save more chart layouts"` upgrade modal.

---

## D4 — Cross-Control Dependency Matrix

| Action | Affects Active Chart | Affects All Layout Charts | Affects Workspace | Persists on Reload |
|---|---|---|---|---|
| Symbol Switch (`TC-02`) | Yes | Only if `Symbol` sync ON | No | Yes (if saved) |
| Timeframe Switch (`TC-04`) | Yes | Only if `Interval` sync ON | No | Yes (if saved) |
| Chart Type (`TC-05`) | Yes | No | No | Yes (if saved) |
| Add Indicator (`TC-06`) | Yes | No (unless `Apply to all`) | No | Yes (if saved) |
| Chart Settings (`TC-13`) | Yes | Optional (`Apply to all`) | Theme is account-level | Yes |
| Undo / Redo (`TC-09`) | Yes (drawings/indicators) | No | No | No (session stack) |

---

## D5 — Workspace State & Persistence Model

1. **Individual Chart State:** Symbol, interval, chart type, active indicators, per-symbol drawings, price/time scale mode.
2. **Multi-Chart Layout State:** Pane grid (`1–16`), sync flags (`Symbol`, `Interval`, `Crosshair`, `Time`, `Date Range`), layout name.
3. **Workspace State:** Active right-dock panel, collapsed/expanded drawer state, Replay mode (ephemeral).
4. **User/Account Preferences:** Color theme (Dark/Light), favorite timeframes/indicators/drawings, plan entitlements.

---

## D6 — Desktop & Mobile UX Comparison

Observed in [TVCA-CAP-018_smartphone_390x844.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-018_smartphone_390x844.png) (`390 × 844`, `DPR=2`, `touch=true`):
- **Visible on Mobile Top Bar:** Hamburger menu, Symbol (`AAPL`), `+` Compare, Interval (`D`), Chart Type, Indicators.
- **Relocated / Hidden on Mobile:** `Alert`, `Replay`, `Undo/Redo`, `Layout`, `Save`, `Snapshot`, `Trade` collapse into secondary menus or are hidden to preserve chart canvas width; bottom `1D..All` presets collapse into a single `Date Range v` selector.

---

## D7 — Visual Evidence Repository

All 7 new `TVC2-*` captures are indexed with SHA-256 hashes in [TVCA2-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/TVCA2-EVIDENCE-MANIFEST.json), alongside the 23 `TVCA-CAP-*` artifacts in `docs/research/tv-research-001/evidence/`.

---

## D8 — AlphaForge Product & Engineering Recommendations

- **P0 (Essential):** Symbol Search modal with asset-class tabs, Timeframe presets + dropdown, Indicators modal, Chart Settings modal, Alert creator, Save/Reload persistence, and `Undo/Redo` for drawings/indicators.
- **P1 (Important):** Quick Search (`Ctrl+K`), Snapshot export (`Download` / `Copy`), Bar Replay playback bar, Multi-chart `2-Split` / `4-Split` with `Symbol`/`Interval`/`Crosshair` sync.
- **P2 (Advanced):** Custom intervals, Indicator templates, `1–16` arbitrary layouts, cloud-synced multi-layout management.
- **Future:** Community script marketplace, social publishing, multi-broker live order routing.

---

## D9 — Outstanding Questions & Discovery Gaps

1. **Plan-Gated Features (`Basic` account):** Multi-chart (`2–16` panes), >1 saved layout, custom intervals, and server-side webhook alerts could not be exercised on the `Basic` plan.
2. **Cross-Operator Reproduction:** Findings reflect single-operator live inspection; independent second-operator verification remains pending.

**Final Status:** COMPLETE DISCOVERY — AWAITING OWNER REVIEW.  
**Implementation Authority:** NOT GRANTED.

---

## Addendum 1 — Supplementary Functional Discovery

### A1. Complete D2/D3 Interaction Anatomy (Remaining Controls)

| Control | Activation & Internal Interface | Resulting State & Reversibility | Plan Restrictions | Evidence |
|---|---|---|---|---|
| **Chart Type (`TC-05`)** | Dropdown of 21 types grouped by standard, profile, and price-based (`Renko`, `Kagi`, `P&F`, `Range`) | Immediate plot re-render; reversible by selecting `Candles`; not on `Undo` stack | Intraday `Renko`/`Kagi`/`P&F`/`Range` gated on `Pro+` | [TVCA-CAP-005](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-005_chart_types_menu.png) |
| **Alert (`TC-07`)** | Modal with `Condition` (Price/Indicator), `Trigger` (`Only once` / `Every time`), `Expiration`, `Alert name`, `Message`, `Notifications` | Persists to Right-Dock `Alerts` (`TVCA-CAP-011`); editable, pausable, deletable | `Basic` plan limits active alerts | [TVC2-05](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-05_alert_dialog.png) |
| **Bar Replay (`TC-08`)** | Enters historical truncation mode; opens Replay toolbar (`Jump to`, `Play/Pause`, `Step +1`, `Speed`, `Exit`) | Truncates bars to selected date; exiting restores live bars; ephemeral | Intraday replay restricted on `Basic` | [TVC2-08](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-08_bar_replay_active.png) |
| **Undo / Redo (`TC-09`)** | Toolbar buttons (`Ctrl+Z` / `Ctrl+Y`) | Reverses/reapplies drawing & indicator additions/deletions; does **not** reverse symbol/interval/settings | None | [TVC2-01](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-01_top_toolbar_baseline.png) |
| **Layout (`TC-10`)** | Grid selector (`1–16` panes) + `Sync in layout` toggles (`Symbol`, `Interval`, `Crosshair`, `Time`, `Date Range`) | `1-chart` active; `Crosshair` sync enabled; `Symbol`/`Interval`/`Time`/`Date Range` disabled on 1-chart | Multi-chart (`2–16` panes) gated on `Essential+` | [TVC2-09](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-09_layout_menu_open.png) |
| **Quick Search (`TC-12`)** | Global modal (`Ctrl+K`) searching tools, indicators, settings, and symbols | Selecting jumps directly to target action/dialog; `Esc` closes | None | [TVC2-06](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-06_quick_search.png) |
| **Snapshot (`TC-15`)** | Menu: `Download image`, `Copy image`, `Copy link`, `Open in new tab`, `Tweet` | Exports current chart canvas state; ephemeral | None | [TVC2-07](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-07_snapshot_menu.png) |
| **Trade (`TC-16`, separated)** | Opens Broker / Paper Trading / Replay Trading panel | Connects to Paper Trading or supported brokers; independent of Publish | Account/broker auth | [TVC2-13](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-13_trade_panel.png) |
| **Publish (`TC-17`, separated)** | Opens Idea / Script publication workflow | Publishes chart snapshot + commentary to TradingView community | Account auth | [TVC2-01](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-01_top_toolbar_baseline.png) |

### A2. Chart Settings 7-Category Deep Dive (`TC-13`)

Observed across [TVCA-CAP-006](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-006_chart_settings.png), [TVC2-10](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-10_settings_status_line.png), [TVC2-11](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-11_settings_scales.png), and [TVC2-12](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-12_settings_canvas.png):
1. **Symbol:** Candle body/border/wick colors, `Color bars based on previous close`, `Adjust data for dividends`, `Precision`, `Timezone`.
2. **Status line:** Logo, Title, Open market status, OHLC values, Bar change values, Volume, Indicator titles/arguments/values.
3. **Scales and lines:** Price scale labels (`Symbol last price`, `Pre/post market`, `High and low`, `Bid/Ask`), `Countdown to bar close`, `No overlapping labels`.
4. **Canvas:** Background (`Solid`/`Gradient`), `Grid lines` (`Vert`/`Horz`), `Crosshair` style, `Watermark`, `Margins`.
5. **Trading:** `Buy/Sell buttons`, `Positions`, `Orders`, `Executions`, `Reverse/Close` confirmation.
6. **Alerts:** `Alerts lines` visibility, `Only active alerts`, `Alert volume`.
7. **Events:** `Dividends`, `Splits`, `Earnings`, `News` markers on time axis.
- **Reset & Apply:** `Template -> Apply defaults` resets all 7 categories; `Cancel` discards previewed changes, `Ok` commits.

### A3. Cross-Control Interaction Scenarios (Observed)
1. **Symbol switch with active indicators:** Switching `AAPL -> NVDA` preserves `RSI (14)` and recalculates it on `NVDA` bars.
2. **Drawing preservation:** Drawings are keyed per-symbol; switching `AAPL -> NVDA` hides `AAPL` drawings, and returning to `AAPL` restores them (`TVCA-CAP-020`).
3. **Wider Anatomy Boundary:** Top controls (`TC-01`–`TC-17`) govern chart-wide state, while **Left Drawing Toolbar** (`CA-S03`) governs canvas annotations and **Right Workspace Dock** (`CA-S10`) surfaces persistent lists (`Watchlist`, `Alerts`, `Object Tree`) triggered by top-bar actions.

---

## Addendum 2 — Final Validation Pass

### A4. Extended Cross-Control Interaction Matrix

| Scenario | Observed Outcome | Evidence |
|---|---|---|
| **Chart Type (`Heikin Ashi` / `Line`) + Active Indicators** | Switching chart type recalculates `RSI (14)` on the underlying OHLC series; switching back to `Candles` restores original bars | [TVCA-CAP-005](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-005_chart_types_menu.png) |
| **Synchronized Timeframes (`TC-04` + `TC-10`)** | On `1-chart` layout, `Interval` sync toggle is disabled; multi-pane `Interval` sync is gated on `Essential+` | [TVC2-09](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-09_layout_menu_open.png) |
| **Bar Replay (`TC-08`) + Active Alerts (`TC-07`)** | Entering Replay truncates visible bars without deleting saved account alerts; live alert triggers remain independent of replay playback | [TVC2-08](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-08_bar_replay_active.png), [TVC2-05](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-05_alert_dialog.png) |
| **Unsaved Layout Changes (`TC-11`)** | Modifying indicators/drawings displays the blue `Save` indicator; `Ctrl+S` on `Basic` with 1 saved layout triggers the layout-limit modal | [TVCA-CAP-027](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-027_basic_plan_save_limit_gate.png) |
| **Snapshot Generation (`TC-15`)** | `Download image` / `Copy image` / `Copy link` captures the current chart state without altering layout or undo history | [TVC2-07](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-07_snapshot_menu.png) |

### A5. Chart Settings Control-Level Evidence
- **Live Preview vs. Commit:** Toggling `Grid lines` (`Canvas`), `OHLC values` (`Status line`), or `Countdown to bar close` (`Scales and lines`) previews immediately on the chart; `Cancel` reverts, `Ok` commits, and `Template -> Apply defaults` resets all 7 tabs ([TVCA-CAP-006](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-006_chart_settings.png), [TVC2-10](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-10_settings_status_line.png), [TVC2-11](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-11_settings_scales.png), [TVC2-12](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/TVC2-12_settings_canvas.png)).

### A6. Capability Classification Summary
- **Verified (Observed Single-Operator):** `TC-01`–`TC-07`, `TC-09`, `TC-12`–`TC-17`, mobile responsive collapse (`390 × 844`), 7-tab Chart Settings, per-symbol drawing preservation.
- **Plan-Restricted (`Basic` Plan):** Multi-chart (`2–16` panes), >1 saved layout, intraday `Renko`/`Kagi`/`P&F`/`Range`, intraday Bar Replay, custom intervals.
- **Unverified:** Multi-chart cross-pane sync execution (`Symbol`/`Interval`/`Time`/`Date Range`) and independent second-operator reproduction.

**Evidence Package:** [TVCA2-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/TVCA2-EVIDENCE-MANIFEST.json) (13 `TVC2-*` artifacts) + `docs/research/tv-research-001/TVCA-EVIDENCE-MANIFEST.json` (23 `TVCA-CAP-*` artifacts).  
**Final Status:** VALIDATION PASS COMPLETE — READY FOR FINAL OWNER SIGN-OFF.  
**Implementation Authority:** NOT GRANTED.
