# TV-CHART-ANATOMY-001 - Complete Chart Screen Anatomy & Interaction Audit

**Programme:** AlphaForge Research  
**Directive:** TradingView chart-screen product anatomy and interaction research  
**Status:** AUDIT IN PROGRESS - NOT REVIEWED OR COMPLETE  
**Authorization:** Research and documentation only  
**Implementation Authority:** NOT GRANTED

## 1. Scope and Completion Boundary

This audit evaluates the complete TradingView Supercharts chart-screen experience. It is not an implementation specification and does not compare private TradingView architecture.

The chart screen is complete for review only after:

- the desktop anatomy is mapped;
- controls and states are exercised;
- interactions are independently reproduced;
- account-gated behavior is verified;
- desktop/tablet/smartphone transformations are captured;
- the discrepancy and outstanding evidence registers are reconciled.

## 2. Live Evidence Basis

Visual evidence `TVCA-CAP-001` was captured via Chrome DevTools Protocol (`Page.captureScreenshot`) from a live desktop session on `2026-12-02T11:38:42.845Z`:

- URL: `https://www.tradingview.com/chart/`
- Symbol: AAPL
- Exchange label: NASDAQ (`Indicative data`, `Pre-market` pill visible)
- Interval: 1 day (`1D`)
- Chart type: Candles
- Actual captured image dimensions (`TVCA-CAP-001`): `1920 × 993` image pixels ([TVCA-CAP-001_original.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_original.png), SHA-256: `e6ea833673d512cd61c3d321246b45dd92e4ae9a873d831b55d893bef96f2ea5`)
- Annotated screenshot (`TVCA-CAP-001-ANN`): `1920 × 993` image pixels ([TVCA-CAP-001_annotated.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_annotated.png), SHA-256: `b96290acd418082c7eb3984abc07bfeb7a623b7811462a35382020d1393ab9fe`)
- Browser CSS viewport: `1920 × 993` CSS px (`window.innerWidth × window.innerHeight`; outer browser window `1920 × 1080`)
- Device pixel ratio (`devicePixelRatio`): `1`
- Browser zoom: `100%` (`visualViewport.scale = 1`)
- Separate desktop viewports still pending capture (`TVCA-019`): `1366 × 768` and `1280 × 720`
- Browser & OS: Chrome `158.0.8127.107`, Linux `x86_64`
- Account visible: unauthenticated/guest chart session; no personal account identifier or broker credentials retained
- Account tier: guest/unauthenticated (paid/authenticated tier behavior not confirmed)
- Evidence manifest: [TVCA-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/TVCA-EVIDENCE-MANIFEST.json)

The desktop screenshot is a visual capture (`OBSERVED` layout only), not a reproducible multi-operator evidence package under the TV-EVID catalogue. Image-space coordinates derived from `TVCA-CAP-001` are **screenshot measurements only** and must not be treated as instrumented DOM geometry (`getBoundingClientRect()`).

## 3. Desktop Chart-Screen Structure

### 3.1 High-level regions

In the `1920 × 993` image-space desktop capture (`TVCA-CAP-001`; CSS viewport `1920 × 993`, `devicePixelRatio: 1`, `100%` zoom; `1366 × 768` and `1280 × 720` desktop viewports still pending capture):

| Region | Stable ID | Image-space location | Image-space size | Purpose |
|---|---|---|---|---|
| Account/profile or main menu control | CA-S02 | top-left corner `(0, 0)` | 52 × 40 px | Main menu / account entry (guest menu icon in `TVCA-CAP-001`) |
| Main chart header / top toolbar | CA-S01 | top, right of `CA-S02` `(52, 0)` | 1868 × 40 px | Symbol, interval, chart type, indicators, alerts, replay, layout, save, utilities, share, trade |
| Left drawing toolbar | CA-S03 | left edge below top toolbar `(0, 40)` | 54 × 953 px | Cursor and drawing tool families, AI range, measure, zoom, magnet, lock, hide, delete |
| Main chart canvas | CA-S04 | below header, between `CA-S03` and `CA-S10` `(54, 40)` | 1517 × 914 px | Price/time plotting (`CA-S06`), symbol header (`CA-S05`), volume pane (`CA-S11`), price scale (`CA-S07`), time scale (`CA-S08`) |
| Symbol header | CA-S05 | within chart canvas, top-left `(54, 40)` | 860 × 118 px | Symbol, exchange, market state, OHLC, bid/ask (`SELL`/`BUY`), volume summary |
| Price scale | CA-S07 | right edge of chart canvas `(1509, 40)` | 62 × 886 px | Current/last/pre-market price labels and vertical scale |
| Time scale | CA-S08 | bottom edge of chart canvas `(54, 926)` | 1517 × 28 px | Horizontal date/time axis labels |
| Right sidebar/dock | CA-S10 | right workspace region `(1571, 40)` (separate from `CA-S04`) | 349 × 953 px | Watchlist, symbol details, alerts, object tree, AI, screeners, Pine, calendars, community, notifications, chats, products, help |
| Bottom time range/navigation | CA-S09 | below chart canvas and time scale `(54, 954)` | 1346 × 39 px | `1D`/`5D`/`1M`/`3M`/`6M`/`YTD`/`1Y`/`5Y`/`All`, `Go to` date control |
| Bottom status strip | CA-S12 | bottom-right below time scale `(1400, 954)` | 171 × 39 px | Timezone (`11:38:42 UTC`), adjusted data (`ADJ`) |
| Overlays/dialogs | — | contextual over workspace | variable | Menus, settings, alert creators, Pine Editor, account manager |

Dimensions are screenshot image-space measurements, not instrumented DOM geometry; exact CSS/browser geometry (`window.innerWidth × window.innerHeight`, `devicePixelRatio`, zoom, and DOM `getBoundingClientRect()`) must be recorded in a reproducible desktop evidence package.

### 3.2 Main chart canvas anatomy

The main chart canvas (`CA-S04`) contains only chart-surface elements:

- symbol/OHLC header (`CA-S05`);
- plot/grid area (`CA-S06`) with candle/bar series, active indicators, drawings/handles, crosshair, and bid/ask or trade overlays;
- study panes, including the lower volume pane (`CA-S11`);
- price scale (`CA-S07`);
- time scale (`CA-S08`) along the bottom edge of the canvas.

The right sidebar (`CA-S10`), bottom range navigation (`CA-S09`), bottom status strip (`CA-S12`), and contextual workspace overlays/dialogs are **separate workspace regions** outside the chart plotting surface (`CA-S04`).

Default behavior observed:

- candle chart selected;
- 1-day interval selected;
- volume is visible;
- UTC timezone label is present;
- adjusted-data control is present;
- watchlist/detail panel is open;
- crosshair/cursors mode is active.

## 4. Top Toolbar Audit

### 4.1 Symbol and search region

Controls observed:

- menu button;
- symbol button;
- switch data type;
- compare symbols;
- interval presets;
- chart interval dropdown;
- chart-type control;
- indicators, metrics, and strategies;
- favorites indicators;
- alerts;
- replay;
- undo;
- redo;
- layout setup;
- save;
- manage layouts;
- quick search;
- settings;
- fullscreen;
- snapshot;
- share idea;
- trade;
- promotional action.

Expected state dimensions and interaction:

| Component | Default | Hover/active | Result |
|---|---|---|---|
| Symbol | text and exchange context | tooltip/popover | Symbol search or current-symbol information |
| Interval preset | one checked preset | hover highlight | changes chart interval |
| Interval dropdown | current interval | expanded grid/menu | ticks, seconds, minutes, hours, days, months, ranges, custom interval |
| Chart type | Candles in baseline | expanded menu | changes plot representation |
| Indicators | accessible button | expanded dialog | search and add indicators, metrics, strategies |
| Alert | accessible button | expanded AI/manual dialog | create alert |
| Replay | toggle-style button | pressed, replay toolbar | enter/exit historical replay |
| Layout | menu button | layout grid | switch 1-16 panel arrangements |
| Save | button/dropdown | save state | save layout or layout variants |
| Settings | button | dialog | configure symbol/status/scales/canvas/trading/alerts/events |
| Fullscreen | toggle | changes viewport | enter/exit fullscreen |
| Snapshot | button | capture action | open snapshot workflow |
| Trade | button | account-manager dialog | choose Paper, Replay, or broker |

## 5. Symbol Header, OHLC and Scales

### 5.1 Symbol header

Observed elements:

- Apple Inc name;
- exchange label;
- interval label;
- pre-market/indicative-data state;
- bid/ask or sell/buy values;
- spread;
- data-source information;
- flag-symbol and options controls.

Contextual conditions:

- pre-market and regular-market data may alter header;
- primary-feed entitlement may expose a data upgrade action;
- exchange and session availability affect displayed values;
- indicative-data state differs from primary feed.

### 5.2 OHLC and quote state

Observed:

- open;
- high;
- low;
- close;
- absolute and percentage change;
- last update time;
- volume;
- dividend-adjusted state;
- timezone.

Exact hover/crosshair OHLC behavior is outstanding.

### 5.3 Price scale

Observed components:

- vertical price labels;
- latest-price line;
- sell/buy/last labels;
- percentage scale context;
- currency labels;
- scale interaction and settings affordances.

Outstanding evidence:

- right/left scale placement;
- log/linear switching;
- percent/price switching;
- auto/visible-range/percentage scaling;
- scale width and text wrapping;
- drag behavior and scale reset.

### 5.4 Time scale

Observed components:

- date labels;
- bottom 1D/5D/1M/3M/6M/YTD/1Y/5Y/All navigation;
- Go to date control;
- timezone;
- dividend adjustment.

Outstanding evidence:

- time scale drag;
- range zoom;
- date range picker;
- regular/extended hours;
- time-scale formatting menu.

## 6. Chart Types and Configuration

The live chart-type menu exposed:

Bars, Candles, Hollow candles, Volume candles, Line, Line with markers, Area, HLC area, Baseline, Columns, High-low, Volume footprint, Time price opportunity, Session volume profile, Heikin Ashi, Renko, Line break, Kagi, Point & figure, and Range.

Available per chart type:

- selected state;
- favorites;
- help/learn action;
- chart-specific settings;
- chart-specific subscription gates.

The subscription-gate state is not fully audited. Entitlement and locked states must be captured for every gated type.

## 7. Drawing Toolbar

### 7.1 Primary tool families

- Cross
- Cursors
- Trendline
- Trend tools
- Fib retracement
- Gann and Fibonacci tools
- XABCD pattern
- Patterns
- Long position
- Forecasting and measurement tools
- Brush
- Geometric shapes
- Text
- Annotation tools
- Icon
- Icons
- AI range
- Measure
- Zoom in

### 7.2 Tool behavior model

For each tool, the audit must capture:

1. toolbar state before activation;
2. active cursor appearance;
3. first click/anchor behavior;
4. drag/preview behavior;
5. second point completion;
6. object handles;
7. hover state;
8. right-click context menu;
9. settings dialog;
10. duplicate/delete/lock/hide behavior;
11. keyboard modifiers;
12. persistence after save/reload;
13. synchronization across multi-chart layouts;
14. mobile/touch transformations.

Observed Trendline behavior:

- Trendline activation was attempted;
- the browser entered a drawing/tool context;
- no completed trendline, property edit, or deletion lifecycle was captured.

Only open tool activation is not sufficient evidence.

### 7.3 Drawing properties to verify

- coordinates and relative/absolute price mode;
- visibility and date-range scope;
- style and line type;
- width and color;
- fill and transparency;
- text and font;
- labels and coordinates;
- alerts and conditions;
- mirroring and extension;
- price/percentage labels;
- lock and hide;
- delete and duplicate;
- templates and favorites;
- undo/redo.

## 8. Right Sidebar

Panels observed:

| Panel | Visible behavior | Required audit |
|---|---|---|
| Watchlist/details/news | Watchlist open, symbol details and key facts visible | Tabs, add/remove symbols, sorting, filters, expanded detail, news |
| Alerts | dock button | alert list, create/edit/delete/enable/disable states |
| Object tree/data window | dock button | object hierarchy, selection, visibility, settings, delete |
| AI Copilot | dock button | prompt, response, restrictions, context, loading/empty/error |
| Screeners | dock button | launcher, filters, layouts, exported state |
| Pine Screener | dock button | configuration and Pine expression context |
| Pine Editor | split/fullscreen/overlay panel | add/save/publish/collapse/close states |
| Calendars | dock button | economic/calendar states and date context |
| Community | dock button | ideas and community content context |
| Notifications | dock button | read/unread/menu/empty/loading states |
| Chats | dock button | workspace chat states |
| Products | dock button | product navigation |
| Help | dock button | support/help states |

## 9. Bottom and Context-Dependent Panels

Observed:

- bottom date range/navigation row;
- time zone;
- adjusted-data control;
- chart status text;
- replay controls;
- volume study controls;
- replay trading toolbar;
- Pine editor split panel.

Pending:

- bottom panel collapse/resize/restore;
- Replay start/play/forward/speed controls;
- strategy tester/`Strategy Tester` availability;
- log panel and data panels;
- volume hide/settings/remove/more state;
- contextual toolbar changes while replay or Pine Editor is open.

## 10. Crosshair and Canvas Interaction

Verified as visible controls:

- Cross and Cursors controls;
- navigation zoom in/out;
- scroll left/right;
- time scale navigation;
- scale and canvas settings.

Not yet verified:

- crosshair movement;
- OHLC tooltip at pointer position;
- snap behavior;
- magnet/lock/hide toggles;
- mouse-wheel zoom;
- drag pan;
- trackpad pan;
- keyboard pan;
- left/right drag behavior;
- shift-drag 45-degree constraint;
- scale drag;
- price-scale/ time-scale drag;
- zoom range selection;
- auto-scale reset;
- context menu result;
- hover tooltip timing.

## 11. Context Menus and Keyboard Shortcuts

Required capture:

- chart canvas context menu;
- symbol-header context menu;
- scale context menu;
- time-scale context menu;
- drawing object context menu;
- indicator context menu;
- volume-study context menu;
- right-sidebar context menu;
- layout context menu;
- menu keyboard navigation;
- Escape close behavior;
- Ctrl/Alt/Shift modifiers;
- chart-type shortcut;
- interval shortcuts;
- undo/redo shortcuts;
- crosshair/drawing shortcuts;
- fullscreen and snapshot shortcuts;
- account/tooltip interaction.

Visible evidence:

- Escape closed opened menus, dialogs and replay/editor contexts;
- account menu includes keyboard-sensitive profile tree;
- Pine accessibility hint identifies Alt+F1 for accessibility options;
- Layout menu supports keyboard radio/menu structure.

## 12. Multi-Chart Layout and Synchronization

Observed layouts:

- 1 through 16 chart groups;
- horizontal, vertical, squared, mixed, and composite arrangements.

The 1-chart layout showed Crosshair synchronization checked and Symbol, Interval, Time, Date Range disabled.

Required tests:

- add a second chart;
- select each symbol in sync modes;
- change interval in sync mode;
- toggle crosshair, time, date range;
- change one chart outside sync;
- remove/add chart panes;
- resize split panes;
- reload and verify persistence;
- switch layout while chart objects exist;
- synchronize/reconcile drawings.

## 13. Persistence and Workspace State

Outstanding evidence:

- layout save;
- layout rename/duplicate/delete;
- layout reload;
- symbol persistence;
- interval persistence;
- chart-type persistence;
- indicator persistence;
- drawing persistence;
- right-sidebar state persistence;
- chart settings persistence;
- timezone/dividend setting persistence;
- account/logout/login persistence;
- unsaved-change behavior;
- duplicate layouts;
- private versus public layout state.

No changes to layout or workspace state should be declared verified unless independent reload evidence is recorded.

## 14. Responsive Requirements

Desktop capture exists only as partial evidence.

Required tablet and smartphone captures:

| Viewport | Required evidence |
|---|---|
| Desktop | 1920x1080 baseline, additional 1366x768, 1280x720 if reproducible |
| Tablet | portrait and landscape; toolbar wrapping; sidebar collapse; touch crosshair; drawing touch behavior |
| Smartphone | portrait and landscape; canvas-first layout; top toolbar; right-dock transformation; bottom controls; scale/time labels |

Capture browser/device name, OS, viewport CSS pixels, device pixel ratio, touch capability, browser zoom, and date/time.

## 15. Interaction Catalogue

| ID | Component | Interaction | Result observed | Classification | Status |
|---|---|---|---|---|---|
| C-001 | Chart type control | open menu | 20 chart types plus favorites/help | OBSERVED | Partial |
| C-002 | Interval control | open menu | tick/second/minute/hour/day/month/range menu | OBSERVED | Partial |
| C-003 | Indicators control | open dialog | category and search dialog | OBSERVED | Partial |
| C-004 | Alert control | open dialog | AI/manual alert dialog | OBSERVED | Partial |
| C-005 | Replay control | activate/exit | replay toolbar and trading toolbar | OBSERVED | Partial |
| C-006 | Layout setup | open menu | 1-16 and mixed layouts; sync rows | OBSERVED | Partial |
| C-007 | Chart settings | open/close | seven tabs and symbol controls | OBSERVED | Partial |
| C-008 | Pine Editor | open/close | split editor, v6 sample, add/save/publish | OBSERVED | Partial |
| C-009 | Trade | open/close | Paper, Replay, broker directory | OBSERVED | Partial |
| C-010 | Trendline | activate and Escape | tool entered/left active context | OBSERVED | Not complete |
| C-011 | Cursors/Cross | visible state | cross/cursors pair and active cursor | OBSERVED | Partial |
| C-012 | Watchlist | visible/open | grouped assets and symbol detail | OBSERVED | Partial |
| C-013 | Right dock | visible controls | all 12+ panel controls visible | OBSERVED | Partial |
| C-014 | Crosshair movement | move pointer | not captured as reproducible evidence | NOT TESTED | Blocked |
| C-015 | Draw object lifecycle | create/edit/delete | not captured | NOT TESTED | Outstanding |
| C-016 | Chart synchronization | change linked chart state | single chart state only | NOT TESTED | Outstanding |
| C-017 | Layout persistence | save/reload | not captured | NOT TESTED | Outstanding |
| C-018 | Drawing persistence | save/reload | not captured | NOT TESTED | Outstanding |
| C-019 | Multi-chart desktop | switch layout | menu only | NOT TESTED | Outstanding |
| C-020 | Tablet | viewport and touch | not captured | BLOCKED | Outstanding |
| C-021 | Smartphone | viewport and touch | not captured | BLOCKED | Outstanding |
| C-022 | Paid chart gates | open/select gated types | not exhausted | BLOCKED | Outstanding |
| C-023 | Account tier | account menu | identity visible, tier not confirmed | BLOCKED | Outstanding |
| C-024 | Webhook behavior | no live execution | outside test scope | BLOCKED | Outstanding |

## 16. Outstanding Evidence Register

| Evidence ID | Item | Required capture | Priority | Blocking owner |
|---|---|---|---|---|
| TVCA-001 | Exact desktop geometry | viewport, region bounds, percentages, browser zoom | P0 | Evidence Custodian |
| TVCA-002 | Chart canvas interactions | crosshair, pan, zoom, scroll, drag | P0 | Verification Operator |
| TVCA-003 | Context menu inventory | chart, scale, time, drawing, indicator, study | P0 | Verification Operator |
| TVCA-004 | Drawing lifecycle | create/edit/delete/lock/hide/duplicate/undo/redo | P0 | Verification Operator |
| TVCA-005 | Drawing property matrix | style, visibility, coordinates, text, alerts | P0 | Verification Operator |
| TVCA-006 | Chart-type gates | each locked/available type and entitlement | P0 | Account/Tier Owner |
| TVCA-007 | Interval behavior | switch, custom interval, data availability | P0 | Verification Operator |
| TVCA-008 | Indicator lifecycle | add/configure/remove/reload | P0 | Verification Operator |
| TVCA-009 | Pine execution | compile/run/add to chart/save | P1 | Account/Tier Owner |
| TVCA-010 | Strategy backtest | approved synthetic strategy lifecycle | P1 | Account/Tier Owner |
| TVCA-011 | Alert lifecycle | create/edit/delete/enable/delivery | P0 | Verification Operator |
| TVCA-012 | Replay lifecycle | start/play/forward/speed/exit | P0 | Verification Operator |
| TVCA-013 | Multi-chart synchronization | symbol/interval/crosshair/time/date | P0 | Verification Operator |
| TVCA-014 | Layout persistence | save/rename/reload/duplicate/delete | P0 | Evidence Custodian |
| TVCA-015 | Drawing persistence | reload layout and account session | P0 | Evidence Custodian |
| TVCA-016 | Chart settings persistence | apply/reset/template/reload | P0 | Verification Operator |
| TVCA-017 | Right-sidebar expanded states | each panel and empty/loading/error state | P1 | Verification Operator |
| TVCA-018 | Bottom panel states | replay, volume, strategy, split panes | P1 | Verification Operator |
| TVCA-019 | Desktop responsive variants | 1920, 1366, 1280 viewports | P1 | Environment Owner |
| TVCA-020 | Tablet viewport | portrait and landscape | P1 | Environment Owner |
| TVCA-021 | Smartphone viewport | portrait and landscape | P1 | Environment Owner |
| TVCA-022 | Touch interactions | tap/long press/pan/pinch/drawing | P1 | Verification Operator |
| TVCA-023 | Keyboard shortcuts | complete chart-page shortcut matrix | P1 | Verification Operator |
| TVCA-024 | Subscription entitlements | tier evidence and plan restrictions | P0 | Account/Tier Owner |
| TVCA-025 | Independent reproduction | two operators reproduce critical interactions | P0 | Evidence Reviewer |

## 17. Discrepancy Register

No discrepancy has been assigned to this chart-screen audit yet. Potential discrepancies must be logged using:

- discrepancy ID;
- claim or interaction ID;
- observed first/second result;
- environment;
- operator;
- evidence package;
- proposed classification;
- owner;
- severity;
- resolution;
- closure evidence.

## 18. Review and Acceptance Criteria

The dedicated chart-screen audit is reviewable only when:

- all P0 outstanding evidence items have a final test result or explicit owner-approved block;
- exact desktop geometry is recorded;
- component inventory is tied to captured states;
- independent reproduction exists for critical behavior;
- account-gated behavior is entitlement-specific;
- desktop/tablet/smartphone evidence is recorded;
- discrepancy register is reconciled;
- no private implementation or live trading claim has been inferred;
- the evidence reviewer and architecture reconciler approve the status.

The audit remains **IN PROGRESS** and does not imply TradingView chart-screen research completion.

## 19. Targeted Revision - Annotated Desktop Anatomy

**Revision status:** VISUAL ARTIFACTS ATTACHED (`TVCA-CAP-001`, `TVCA-CAP-001-ANN`) — INTERACTION EXECUTION & DOM GEOMETRY PENDING  
**Capture provenance:** CDP `Page.captureScreenshot` on Chrome `158.0.8127.107` / Linux `x86_64`, URL `https://www.tradingview.com/chart/`, capture timestamp `2026-12-02T11:38:42.845Z`, operator Antigravity Research Agent, guest/unauthenticated session (no personal account identifier retained).  
**Evidence manifest:** [TVCA-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/TVCA-EVIDENCE-MANIFEST.json)  
**Original unmodified screenshot:** [TVCA-CAP-001_original.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_original.png) (SHA-256: `e6ea833673d512cd61c3d321246b45dd92e4ae9a873d831b55d893bef96f2ea5`)  
**Annotated screenshot (`CA-S01`–`CA-S12`):** [TVCA-CAP-001_annotated.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_annotated.png) (SHA-256: `b96290acd418082c7eb3984abc07bfeb7a623b7811462a35382020d1393ab9fe`)

**Viewport and image-space distinction:**
- **Actual captured image dimensions:** `1920 × 993` image pixels.
- **Browser CSS viewport:** `1920 × 993` CSS px (`window.innerWidth × window.innerHeight`; outer window `1920 × 1080`).
- **Device pixel ratio (`devicePixelRatio`):** `1`.
- **Browser zoom:** `100%` (`visualViewport.scale = 1`).
- **Separate desktop viewports still pending capture (`TVCA-019`):** `1366 × 768` and `1280 × 720`.

The following geometry uses **image-space screenshot measurements** from the `1920 × 993` desktop capture (`TVCA-CAP-001`). They are classified strictly as screenshot measurements, **not** instrumented DOM geometry. Exact browser DOM geometry (`getBoundingClientRect()`) remains a P0 evidence requirement (`TVCA-001`).

| Stable ID | Component | Workspace role / parent | Image-space bounding box (x, y, w, h) | Adjacent relationships | Captured state | Evidence |
|---|---|---|---|---|---|---|
| CA-S01 | Top toolbar | Top-level workspace region | (52, 0, 1868, 40) | spans right of `CA-S02` above canvas and right sidebar | default, active controls visible | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S02 | Account/profile or main menu control | Top-level workspace region | (0, 0, 52, 40) | left of top toolbar (`CA-S01`) | guest main menu icon visible | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S03 | Left drawing toolbar | Top-level workspace region | (0, 40, 54, 953) | left of canvas (`CA-S04`) and `CA-S09`; below `CA-S02` | Crosshair selected; drawing tools visible | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S04 | Chart canvas | Top-level workspace region (plotting surface) | (54, 40, 1517, 914) | right of `CA-S03`; left of `CA-S10`; below `CA-S01`; above `CA-S09`/`CA-S12` | Candles, 1D, AAPL, volume histogram visible | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S05 | Symbol header | Child of `CA-S04` (Chart canvas) | (54, 40, 860, 118) | top-left of canvas | Apple Inc, 1D, NASDAQ, Pre-market, Indicative data, SELL/BUY, Vol 38.47 M | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S06 | Plot/grid area | Child of `CA-S04` (Chart canvas) | (54, 158, 1455, 768) | below symbol header (`CA-S05`); left of price scale (`CA-S07`) | candle grid and lower volume histogram | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S07 | Price scale | Child of `CA-S04` (Chart canvas) | (1509, 40, 62, 886) | right of plot area (`CA-S06`); left of `CA-S10` | absolute prices, Pre 353.74, Last 351.19 | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S08 | Time scale | Child of `CA-S04` (Chart canvas) | (54, 926, 1517, 28) | bottom edge of chart canvas; above `CA-S09` and `CA-S12` | horizontal date labels (`2026`, `Feb`..`Dec`) | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S09 | Bottom range/navigation | Top-level workspace region (below `CA-S04`) | (54, 954, 1346, 39) | below time scale (`CA-S08`); left of `CA-S12` | 1D, 5D, 1M, 3M, 6M, YTD, 1Y, 5Y, All, Go to | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S10 | Right sidebar dock | Top-level workspace region (separate from `CA-S04`) | (1571, 40, 349, 953) | right of `CA-S04`, `CA-S09`, and `CA-S12` | Watchlist and AAPL detail expanded; right dock icons visible | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S11 | Volume pane | Child of `CA-S04` (Study overlay/pane within plot area) | (54, 720, 1455, 206) | lower plot region above time scale (`CA-S08`) | volume bars and `38.47 M` label displayed | TVCA-CAP-001 / TVCA-CAP-001-ANN |
| CA-S12 | Bottom status strip | Top-level workspace region (below `CA-S08`) | (1400, 954, 171, 39) | right of `CA-S09`; left of `CA-S10` | `11:38:42 UTC`, `ADJ` | TVCA-CAP-001 / TVCA-CAP-001-ANN |

Bounding boxes above are image-space screenshot measurements only, not DOM-verified dimensions. Instrumented DOM `getBoundingClientRect()` measurements captured in the same `1920 × 993` (`DPR = 1`, `100%` zoom) session are recorded separately below and in [TVCA-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/TVCA-EVIDENCE-MANIFEST.json):

| DOM container selector | `getBoundingClientRect()` (x, y, w, h) | Notes |
|---|---|---|
| `.layout__area--top` | (52, 0, 1868, 38) | Top toolbar (`CA-S01`) |
| `.layout__area--left` | (0, 42, 52, 951) | Left drawing toolbar (`CA-S03`) |
| `.layout__area--center` | (56, 42, 1514, 951) | Center chart & bottom area (`CA-S04` + `CA-S09` + `CA-S12`) |
| `.layout__area--right` | (1574, 42, 346, 951) | Right sidebar (`CA-S10`), sibling of `.layout__area--center` |
| `.price-axis` | (1508, 42, 62, 884) | Price scale (`CA-S07`) |
| `.time-axis` | (56, 926, 1452, 28) | Time scale (`CA-S08`) |

## 20. Component Hierarchy Catalogue

```text
Chart Screen
├── Account/Profile Control [CA-S02]
├── Top Toolbar [CA-S01]
│   ├── Symbol/Switch Data/Compare
│   ├── Interval Presets and Interval Menu
│   ├── Chart-Type Menu
│   ├── Indicators/Metrics/Strategies
│   ├── Alert and Replay
│   ├── Undo/Redo
│   ├── Layout/Save/Manage Layout
│   ├── Search/Settings/Fullscreen/Snapshot
│   ├── Share and Trade
│   └── Promotional action
├── Left Drawing Toolbar [CA-S03]
│   ├── Cursor family
│   ├── Trendline and trend tools
│   ├── Fibonacci/Gann tools
│   ├── Patterns
│   ├── Position/forecast tools
│   ├── Brush/geometric tools
│   ├── Text/annotation/icon tools
│   └── AI range/measure/zoom
├── Main Chart Canvas [CA-S04] (plotting surface only)
│   ├── Symbol Header / OHLC / Market-Session Header [CA-S05]
│   ├── Plot/Grid [CA-S06]
│   │   ├── Price Series (Candles/Bars/etc.)
│   │   ├── Overlay Indicators
│   │   ├── Drawings and Handles
│   │   └── Crosshair
│   ├── Study Panes
│   │   └── Volume Pane [CA-S11]
│   ├── Price Scale [CA-S07]
│   └── Time Scale [CA-S08]
├── Bottom Range Navigation [CA-S09] (1D..All, Go to)
├── Bottom Status Strip [CA-S12] (timezone, adjusted data, status context)
├── Right Sidebar [CA-S10] (separate workspace region)
│   ├── Watchlist
│   ├── Alerts
│   ├── Object Tree/Data Window
│   ├── AI Copilot
│   ├── Screeners
│   ├── Pine Screener
│   ├── Pine Editor
│   ├── Calendars
│   ├── Community
│   ├── Notifications
│   ├── Chats
│   ├── Products
│   └── Help
└── Contextual Overlays
    ├── Menus
    ├── Dialogs
    ├── Popovers
    ├── Replay controls
    ├── Trading panel
    └── Settings
```

## 21. Expanded Canvas Evidence Matrix

| Test ID | Required behavior | Evidence required | Current status |
|---|---|---|---|
| CC-001 | Overlay indicators | add multiple overlays, inspect legend and settings, hide/remove | NOT TESTED |
| CC-002 | Multiple indicator panes | add pane, resize, remove, independent scale | NOT TESTED |
| CC-003 | Volume pane | volume show/hide/settings/remove/more; pane resize | NOT TESTED |
| CC-004 | Price scale | left/right, log/auto, price/percent, scale dragging | NOT TESTED |
| CC-005 | Regular versus extended session | switch session and record plot/header change | NOT TESTED |
| CC-006 | Corporate action/adjustment | dividend adjustment on/off and corporate-action presentation | NOT TESTED |
| CC-007 | Historical crosshair/OHLC | move crosshair across historical bars and inspect OHLC | NOT TESTED |
| CC-008 | Multiple panes | add/remove/resize panes; pane-specific settings | NOT TESTED |
| CC-009 | Loading state | network/symbol reload and loading indicator | NOT TESTED |
| CC-010 | Empty state | unavailable/no-series symbol and no-data session | NOT TESTED |
| CC-011 | Error state | data source/feed error and recovery | NOT TESTED |
| CC-012 | Crosshair/pan/zoom | pointer, wheel, drag, keyboard, trackpad behavior | NOT TESTED |
| CC-013 | Scale interactions | drag price/time scale, reset, context menu | NOT TESTED |

## 22. Representative Drawing Workflows

The audit requires repeatable workflows for all representative families:

| Drawing family | Creation | Editing | Formatting | Selection/visibility | Persistence |
|---|---|---|---|---|---|
| Cursor/Cross | activate mode | crosshair settings | visible axes/crosshair style | mode exit | session state |
| Trendline | two anchor clicks/drag | move anchors and object | style, width, line, extend | lock/hide/duplicate/delete | save/reload |
| Fibonacci | anchor points | levels and endpoints | levels, labels, fill, visibility | lock/hide/duplicate/delete | save/reload |
| Geometric | rectangle/pattern anchors | resize/rotate/move | fill/border/transparency | lock/hide/duplicate/delete | save/reload |
| Text/annotation | place and enter text | move/edit text | font, size, color, box | lock/hide/duplicate/delete | save/reload |
| Measurement | anchor start/end | adjust endpoints | price/time/percent units | lock/hide/duplicate/delete | save/reload |
| Position tool | place entry/target/stop | move and resize risk points | colors/labels/risk | lock/hide/duplicate/delete | save/reload |

Undo/redo, keyboard cancellation, Escape behavior, object-tree visibility and multi-chart behavior must be captured for each representative workflow.

## 23. Representative Right-Sidebar Workflows

| Panel | Open/expanded | Available actions | Required context states | Status |
|---|---|---|---|---|
| Watchlist | dock open; add-symbol visible | add/sort/filter/open symbol/remove | loading, empty, authenticated, symbol detail | PARTIAL |
| Alerts | create-alert entry | create/edit/delete/enable/disable/filter | loading, empty, validation, delivery | NOT TESTED |
| Object Tree | open dock | select/hide/lock/settings/delete | empty, selected, multi-object | NOT TESTED |
| Screeners | open launcher/panel | view/filter/preset/open result | loading, empty, error, entitlement | NOT TESTED |
| Pine Screener | open panel | configure screen expression/results | loading, empty, invalid expression, result | NOT TESTED |
| Pine Editor | open split/fullscreen/overlay | add/save/publish/more/collapse/close | untitled/editing/error/compile/published | PARTIAL |

Pine execution, strategy backtesting and publication remain under TV-RESEARCH-001 work packages and are not duplicated here.

## 24. TVCA-to-TV-EVID Traceability

Existing TV-EVID IDs are preserved. Because the controlled `TV-EVID-01` through `TV-EVID-18` catalogue is not present in this workspace, all mappings below are **provisional cross-references** marked `PENDING CATALOGUE REVIEW` and must not be treated as verified evidence relationships.

| TVCA ID | TV-EVID mapping | Relationship | Catalogue verification |
|---|---|---|---|
| TVCA-001 | TV-EVID-01, TV-EVID-08 | Desktop workspace geometry and screenshot anatomy | PENDING CATALOGUE REVIEW |
| TVCA-002 | TV-EVID-01, TV-EVID-08 | Canvas navigation and crosshair | PENDING CATALOGUE REVIEW |
| TVCA-003 | TV-EVID-01, TV-EVID-08 | Context and hover menus | PENDING CATALOGUE REVIEW |
| TVCA-004 | TV-EVID-03 | Drawing create/edit/delete lifecycle | PENDING CATALOGUE REVIEW |
| TVCA-005 | TV-EVID-03 | Drawing formatting and properties | PENDING CATALOGUE REVIEW |
| TVCA-006 | TV-EVID-02 | Chart-type and entitlement gates | PENDING CATALOGUE REVIEW |
| TVCA-007 | TV-EVID-01, TV-EVID-02 | Interval and chart configuration | PENDING CATALOGUE REVIEW |
| TVCA-008 | TV-EVID-01, TV-EVID-03 | Indicator add/remove/configuration | PENDING CATALOGUE REVIEW |
| TVCA-009 | TV-EVID-04 | Pine Editor execution UI | PENDING CATALOGUE REVIEW |
| TVCA-010 | TV-EVID-04 | Strategy/backtest cross-reference | PENDING CATALOGUE REVIEW |
| TVCA-011 | TV-EVID-05 | Alert lifecycle and conditions | PENDING CATALOGUE REVIEW |
| TVCA-012 | TV-EVID-05 | Replay lifecycle | PENDING CATALOGUE REVIEW |
| TVCA-013 | TV-EVID-07, TV-EVID-08 | Layout and synchronization | PENDING CATALOGUE REVIEW |
| TVCA-014 | TV-EVID-07, TV-EVID-08 | Layout persistence | PENDING CATALOGUE REVIEW |
| TVCA-015 | TV-EVID-03, TV-EVID-07 | Drawing persistence | PENDING CATALOGUE REVIEW |
| TVCA-016 | TV-EVID-07 | Chart settings and workspace persistence | PENDING CATALOGUE REVIEW |
| TVCA-017 | TV-EVID-07 | Right-sidebar panel workflows | PENDING CATALOGUE REVIEW |
| TVCA-018 | TV-EVID-01, TV-EVID-05, TV-EVID-08 | Bottom and replay-dependent contexts | PENDING CATALOGUE REVIEW |
| TVCA-019 | TV-EVID-08 | Desktop responsive variants (`1920×1080`, `1366×768`, `1280×720`) | PENDING CATALOGUE REVIEW |
| TVCA-020 | TV-EVID-08 | Tablet experience | PENDING CATALOGUE REVIEW |
| TVCA-021 | TV-EVID-08 | Smartphone experience | PENDING CATALOGUE REVIEW |
| TVCA-022 | TV-EVID-08 | Touch interaction | PENDING CATALOGUE REVIEW |
| TVCA-023 | TV-EVID-01, TV-EVID-08 | Keyboard shortcut catalogue | PENDING CATALOGUE REVIEW |
| TVCA-024 | TV-EVID-02 | Subscription entitlements | PENDING CATALOGUE REVIEW |

### 24.1 TVCA-025 Independent Reproduction Breakdown

Rather than relying on a blanket `TV-EVID-01` through `TV-EVID-18` mapping, `TVCA-025` requires two independent operators to reproduce the following specific critical interactions and attach their corresponding evidence packages:

| Reproduction slice | Critical interaction to reproduce | Required evidence packages | Catalogue verification |
|---|---|---|---|
| TVCA-025-A | Desktop workspace geometry, `CA-S01`–`CA-S12` bounds, CSS viewport, DPR, and zoom | TV-EVID-01, TV-EVID-08 | PENDING CATALOGUE REVIEW |
| TVCA-025-B | Canvas interaction lifecycle (crosshair/OHLC, pan, wheel/drag zoom, price/time scale drag & reset) | TV-EVID-01, TV-EVID-08 | PENDING CATALOGUE REVIEW |
| TVCA-025-C | Chart-type & interval switching, plus subscription-gate verification | TV-EVID-01, TV-EVID-02 | PENDING CATALOGUE REVIEW |
| TVCA-025-D | Indicator & study-pane lifecycle (add, configure, resize, hide, remove, reload) | TV-EVID-01, TV-EVID-03 | PENDING CATALOGUE REVIEW |
| TVCA-025-E | Drawing lifecycle & persistence (create, edit, format, lock/hide/delete, undo/redo, save/reload) | TV-EVID-03, TV-EVID-07 | PENDING CATALOGUE REVIEW |
| TVCA-025-F | Alert & Replay lifecycles (create/edit/delete/toggle alert; start/play/step/exit replay) | TV-EVID-05 | PENDING CATALOGUE REVIEW |
| TVCA-025-G | Right-sidebar representative workflows (Watchlist, Alerts, Object Tree, Screeners, Pine Editor) | TV-EVID-04, TV-EVID-07 | PENDING CATALOGUE REVIEW |
| TVCA-025-H | Multi-chart layout synchronization (2+ panes: symbol, interval, crosshair, time, date range) & persistence | TV-EVID-07, TV-EVID-08 | PENDING CATALOGUE REVIEW |
| TVCA-025-I | Desktop (`1920×1080`, `1366×768`, `1280×720`), tablet, and smartphone responsive transformations | TV-EVID-08 | PENDING CATALOGUE REVIEW |

New evidence IDs may be added after TV-EVID-18 only through the evidence catalogue owner. They must not replace or renumber existing TV-EVID-01 through TV-EVID-18 packages.

## 25. Platform-Workflow Scope Separation

The following items remain linked, separate work packages:

- Pine execution and strategy backtesting: TV-RESEARCH-001 TV-EVID-04.
- Alert delivery and webhook behavior: TV-RESEARCH-001 TV-EVID-05.
- Replay trading and Paper Trading: TV-RESEARCH-001 TV-EVID-06.
- Multi-panel workspace persistence: TV-RESEARCH-001 TV-EVID-07.
- Private architecture reconciliation: TV-RESEARCH-001 architecture work package.

This audit records only their visible chart-screen entry points and contextual UI states.

## 26. Evidence Provenance and Protection

Every retained observation must record:

- stable observation ID;
- TVCA and TV-EVID mapping;
- capture environment;
- browser/device details;
- viewport and device pixel ratio;
- capture timestamp in UTC;
- operator;
- account or entitlement tier status;
- redaction status;
- artifact reference/hash;
- evidence classification;
- independent reviewer;
- review status.

The named account identifier is removed from this circulated baseline. No credential, account session, personal symbol list or private broker information may be retained unless explicitly authorized.

## 27. Updated Discrepancy Register

| Discrepancy ID | Observation | Impact | Proposed classification | Owner | Status |
|---|---|---|---|---|---|
| TVCA-D-001 | Prior revision mixed `1920×1080` prose with `1280×720` image-space measurements without CSS viewport/DPR/zoom | Geometry evidence | RESOLVED IN BASELINE CAPTURE (`1920×993` image & CSS viewport, `DPR=1`, `100%` zoom, outer `1920×1080`; `1366×768` & `1280×720` pending) | Evidence Custodian | Visual baseline reconciled; DOM `getBoundingClientRect()` pending |
| TVCA-D-002 | Trendline activation was not a completed drawing lifecycle | Interaction evidence | OBSERVED activation only; lifecycle NOT TESTED | Verification Operator | Open |
| TVCA-D-003 | Account tier was not confirmed (`TVCA-CAP-001` captured in guest/unauthenticated session) | Entitlement evidence | BLOCKED / NOT CONFIRMED | Account/Tier Owner | Open |
| TVCA-D-004 | Named account appeared in prior records | Privacy control | REDACTED (guest capture contains no account identifier) | Evidence Custodian | Corrected |
| TVCA-D-005 | Prior `TVCA-CAP-001` referenced without attached PNG or manifest | Visual evidence | RESOLVED BY LIVE CAPTURE (`TVCA-CAP-001_original.png`, `TVCA-CAP-001_annotated.png`, `TVCA-EVIDENCE-MANIFEST.json`) | Evidence Custodian | Attached (single desktop capture; multi-operator reproduction pending) |

## 28. Revised Acceptance Gate

The audit framework and `TVCA-CAP-001` visual baseline are attached, but interaction execution and independent reproduction remain gated. All expanded canvas (`CC-001`–`CC-013`), drawing, and right-sidebar matrices remain `NOT TESTED` or `PARTIAL` and are **not** promoted to `OBSERVED` or `VERIFIED`.

| Gate | Current result |
|---|---|
| Desktop anatomy inventory | OBSERVED (single-operator) — `1920×993` image-space (`CA-S01`–`CA-S12`) & instrumented DOM `getBoundingClientRect()` attached; second-operator reproduction pending |
| Annotated screenshot & manifest | ATTACHED (23 artifacts) — [TVCA-CAP-001_original.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_original.png), [TVCA-CAP-001_annotated.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/evidence/TVCA-CAP-001_annotated.png), [TVCA-EVIDENCE-MANIFEST.json](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-001/TVCA-EVIDENCE-MANIFEST.json) |
| Canvas interaction lifecycle | PARTIAL — crosshair hover (`002`), wheel zoom (`003`), authenticated canvas right-click context menu (`004`), and loading state (`028`) captured; pan/scale drag & empty/error states pending |
| Indicator and study-pane lifecycle | OBSERVED (single-operator, partial) — Indicators dialog (`007`) and `RSI 14 close` separate study pane (`022`, `026`) captured; pane resize/settings/reload persistence pending |
| Drawing creation/editing/deletion | OBSERVED (single-operator, partial) — two-point Trendline creation, anchor handles, and floating style toolbar captured (`020`); property editing, full deletion confirmation & other drawing families pending |
| Drawing persistence | PARTIAL / BLOCKED ON PLAN LIMIT — `Basic` plan 1-saved-layout gate captured (`027`); saved `"Unnamed"` layout reload captured (`029`); drawing persistence on new layout requires `Essential+` or overwriting the single saved slot |
| Right-sidebar representative workflows | PARTIAL — Watchlist (`001`), Alerts (`011`), Object Tree (`012`), and collapsed sidebar state (`026`) captured; interactive create/edit workflows NOT TESTED |
| Multi-chart synchronization | BLOCKED ON PLAN TIER (`Basic` plan) / NOT TESTED |
| Traceability matrix | UPDATED — unresolved mappings marked `PENDING CATALOGUE REVIEW`; `TVCA-025` decomposed |
| Account redaction | COMPLETE (no personal account name, email, or credentials retained) |
| Evidence provenance | ATTACHED for 23 single-operator captures; pending for `Essential+` tier features & independent reproduction |
| Desktop/tablet/smartphone transformation | OBSERVED (single-operator CDP emulation) — `1366×768` (`014`), `1280×720` (`015`), `768×1024` (`016`), `1024×768` (`017`), `390×844` (`018`); physical touch & second operator pending |
| Independent reproduction | NOT TESTED |
| Final audit acceptance | NOT ACCEPTED |

**Revised decision:** TARGETED STRUCTURAL & VISUAL BASELINE ATTACHED — INTERACTION COVERAGE & RESEARCH COMPLETION NOT ACCEPTED; IMPLEMENTATION AUTHORITY NOT GRANTED.
