# AlphaForge `/chart` Workstation — Implementation Roadmap

**Programme:** AlphaForge
**Workstream:** Chart Experience Engineering
**Status:** CONTRACTED; IMPLEMENTATION IN PHASES
**Authority:** Use R2 final closure and implementation R2 as controlling specifications

This roadmap is executable: a phase is complete only when all entry prerequisites,
implementation deliverables, automated proofs, and quality gates below pass. It does
not authorize repository changes by itself.

## Governing Specifications

- [Architecture target and capability specification](./AF-CHART-ARCHITECTURE-001_TARGET_SPECIFICATION.md)
- [R1 architecture revisions](./AF-CHART-ARCHITECTURE-001-R1_REVISION.md)
- [R2 final technical closure](./AF-CHART-ARCHITECTURE-001-R2_FINAL_CLOSURE.md)
- [Drawing implementation R2](./AF-CHART-DRAWING-IMPLEMENTATION-001-R2.md)

## Phase 0 — Contract Freeze & Repository Baseline

**Prerequisites**

- Resolve DR-04 and confirm backend workspace schema ownership.
- Resolve DR-05 or explicitly defer equities beyond configured providers.
- Freeze the canonical bar, timestamp adapter, provenance, signal, drawing, sticker,
  workspace, and replay contracts.

**Deliverables**

- Canonical `(provider_id, canonical_instrument_id, interval, time_utc_ms)` candle identity.
- Millisecond-to-`UTCTimestamp` conversion only at the rendering boundary.
- Server-derived tenant/user authorization contract.
- Replay and snapshot metadata schemas.
- 33-member drawing inventory contract: 5 non-persisted interaction modes (`Cross`, `Dot`, `Arrow`, `Demonstration`, `Eraser`) and
  28 persistent drawing/annotation tools.
- Shared ownership boundaries for chart panes, canvases, subscriptions, indicators,
  and workspace persistence.

**Exit Criteria**

- Contract schemas validate and reject invalid values.
- No client-supplied tenant/user identity is accepted for workspace operations.
- Contract tests pass; no implementation phase begins against a conflicting duplicate
  type or schema.

## Phase 1 — Professional Foundation

**Deliverables**

- Symbol search with Stocks, Crypto, Indices, and Forex resolution to
  `canonical_instrument_id`.
- 14-control header behavior and R2 interaction matrix:
  Symbol, Compare, Timeframe, Chart Type, Indicators, Alert, Replay, Undo/Redo,
  Layout, Save, Settings, Fullscreen, Snapshot, and Feed Provenance.
- Core presets and chart styles; defer custom intervals to 1B.
- Five chart settings tabs: Symbol, Status line, Scales, Canvas, and Trading.
- Compare/secondary-series support.
- Indicators: SMA, EMA, RSI, MACD, Bollinger Bands, and VWAP.
- Snapshot PNG download and clipboard copy with success/error feedback.
- Local and backend workspace draft storage integrated behind one service interface.

**Drawing lifecycle**

- Wire `CanvasDrawingEngine` selection and mutation callbacks to the floating
  toolbar, Object Tree, and `CommandStack`.
- Enforce stay-in-drawing, lock-all, and hide-all without mutating individual
  entity flags.
- Implement 50-entry undo/redo history per `(layout_id, pane_id)`.
- Persist `ChartDrawingEntity[]` and stickers per
  `(tenant_id, layout_id, pane_id, canonical_instrument_id)`.
- Restore drawings when switching instruments and re-project their anchors across
  timeframe and viewport changes.
- Preserve individual visibility/lock state and reset session-wide overrides on reload.

**Exit Criteria**

- Numerical fixtures pass at `1e-6` tolerance for SMA, EMA, RSI, MACD, Bollinger
  Bands, and VWAP.
- All 11 command types undo and redo correctly.
- Global override tests prove individual flags are never mutated.
- Instrument, timeframe, reload, and cross-pane isolation tests pass.
- Header states, keyboard shortcuts, dismissal behavior, and `<768px` overflow pass.
- `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build`, and focused
  chart integration tests pass.

## Phase 1B — Core Tool and Interaction Completion

**Deliverables**

- Complete implementation and geometry for the 28 persistent tools:
  7 lines/rays, 4 Gann/Fibonacci tools, 6 shapes, 4 text/annotation tools,
  3 patterns, and 4 forecasting/measurement tools.
- Implement and verify the complete left-panel registry and behavior stories below.
- Category flyouts with last-used primary icons, chevrons, favorites, and keyboard/Esc dismissal.
- Desktop, tablet, and mobile interaction contracts.
- Magnet Weak/Strong behavior, crosshair/dot/arrow/eraser modes, and demonstration mode.
- Unified Object Tree for drawings and stickers; AIRange listed separately.
- Sticker picker with sanitized inline SVG/Unicode assets and unknown-asset fallback.
- Custom interval builder.
- Chart alerts and alert/event settings tabs.

### Canonical Left Drawing Panel Stories

The stories below apply to every sub-tool unless a row says otherwise. A tool is
not complete until the user can activate it, place/adjust its anchors, preview,
commit, select, edit, lock, hide, delete, persist, re-project, and undo/redo it.
Mouse, keyboard, touch, stay-in-drawing, magnet, and pane-instrument ownership
behavior are governed by the R2 drawing implementation contract.

#### 1. Cursors

- **As a chart user**, I can select Cross, Dot, Arrow, Demonstration, or Eraser.
- **Cross** provides normal crosshair navigation.
- **Dot** uses a dot/click-oriented cursor.
- **Arrow** exposes a conventional pointer cursor.
- **Demonstration** isolates a cursor presentation mode and is never serialized as a drawing.
- **Eraser** removes drawings by direct selection rather than mutating the chart series.
- **As a touch/chart user**, I can toggle Values tooltip on long press; pressing for
  500 ms shows the values tooltip and dragging/relocation follows the platform contract.
- Every cursor mode is session state, never a persisted `ChartDrawingEntity`.

#### 2. Trend Tools

- **As a chart analyst**, I can place the core line/ray tools: Trendline (`Alt+T`),
  Ray, Info line, Extended line, Trend angle, Horizontal line (`Alt+H`),
  Horizontal ray (`Alt+J`), Vertical line (`Alt+V`), and Crossline (`Alt+C`).
- **As a channel analyst**, I can create Parallel channel, Regression trend,
  Flat top/bottom, and Disjoint channel with the required valid anchor count.
- **As a Fibonacci/pitchfork analyst**, I can create Pitchfork, Schiff pitchfork,
  Modified Schiff pitchfork, and Inside pitchfork.
- Each line/ray/channel/pitchfork stores `(time, price)` anchors, re-projects on
  pan/zoom/timeframe changes, shows a live preview, supports selection editing,
  lock/hide/delete, and participates in undo/redo and persistence.

#### 3. Gann and Fibonacci Tools

- **As a Fibonacci analyst**, I can create Fib retracement (`Alt+F`),
  Trend-based fib extension, Fib channel, Fib time zone, Fib speed resistance fan,
  Trend-based fib time, Fib circles, Fib spiral, Fib speed resistance arcs,
  Fib wedge, and Pitchfan.
- **As a Gann analyst**, I can create Gann box, Gann square fixed, Gann square,
  and Gann fan.
- Anchor placement follows tool-specific geometry; invalid/partial geometry never
  commits or silently fabricates values.
- Fib levels, time subdivisions, fan angles, circles, arcs, wedges, and Gann grids
  remain data-space definitions and re-project consistently after viewport changes.

#### 4. Patterns

- **As a pattern analyst**, I can create XABCD, Cypher, Head and shoulders,
  ABCD, Triangle, and Three drives.
- **As an Elliott analyst**, I can create Impulse (12345), Correction (ABC),
  Triangle (ABCDE), Double combo (WXY), and Triple combo (WXYXZ).
- **As a cycle analyst**, I can create Cyclic lines, Time cycles, and Sine line.
- Pattern labels, segment counts, X/Y/Z legs, phase annotations, and anchor handles
  are tool-specific; each pattern is editable and persisted as a typed drawing.

#### 5. Forecasting and Measurement Tools

- **As a risk analyst**, I can create Long position and Short position forecasts
  with entry, stop-loss, target, and risk/reward visualization.
- **As a projection analyst**, I can create Position forecast, Bars pattern,
  Ghost feed, and Sector.
- **As a volume analyst**, I can create Anchored VWAP and fixed or anchored
  volume profiles; anchored variants respect their user-selected anchor and reset
  rules, while fixed profiles use their selected time/price range.
- **As a measurer**, I can create Price range, Date range, and Date and price range.
- Values and labels update after anchor or viewport changes and are replay-safe:
  no future bar or hidden signal may affect historical geometry.

#### 6. Geometric Shapes

- **As a chart annotator**, I can use Brush and Highlighter freehand paths.
- **As a marker user**, I can place Arrow marker, Arrow, Arrow mark up,
  and Arrow mark down.
- **As a shape user**, I can create Rectangle (`Alt+Shift+R`), Rotated rectangle,
  Path, Circle, Ellipse, Polyline, Triangle, Arc, Curve, and Double curve.
- Shapes support live preview, minimum valid anchor counts, resize/rotation/edit
  handles where applicable, fill/line styles, lock/hide/delete, persistence,
  and undo/redo.

#### 7. Annotation Tools

- **As a chart annotator**, I can create Text, Note, Price note, Pin, Table,
  Callout, Comment, Price label, Signpost, and Flag mark.
- **As a content user**, I can add `Image` content (approved/sanitized asset contract); social `Post` and `Idea` tools remain **Excluded / Future** unless social publishing is explicitly scoped.
- Text and rich annotation editors support inline editing, cancellation, escape
  dismissal, color/style properties, selection, lock/hide/delete, and persistence.
- Pin, note, and price-linked annotations retain their anchors during pan, zoom,
  timeframe changes, and replay.
- External media, URLs, scripts, and untrusted markup are not loaded or executed;
  Image support must use an approved asset/source contract.

#### 8. Icons

- **As a chart annotator**, I can open the 3-tab Emojis | Stickers | Icons picker.
- I can search or browse each tab, preview an asset, place it on the chart, scale or
  move it, persist it, and delete or undo/redo it.
- Sticker assets are versioned and sanitized; unknown assets fall back to `◆`.
- Picker state is responsive and follows the flyout interaction contract.

#### 9. AI Range

- **As a chart user**, I can toggle a read-only 20-bar Donchian/ATR volatility,
  trend/range regime overlay.
- The overlay requires at least 20 visible bars and reports
  `INSUFFICIENT_DATA` below warm-up.
- It never executes trades, is never treated as a drawing, and exposes its
  provenance, calculation time, replay availability, snapshot, and dataset hash.
- Hide/show, cross-pane visibility, replay cursor isolation, and Object Tree
  registration are covered separately.

#### 10. Measure and Zoom

- **As a chart user**, I can select Measure/Ruler and obtain price, date, and
  date-and-price measurements as applicable.
- **As a chart user**, I can Zoom In and Zoom Out from the panel and restore the
  normal chart navigation by selection or Escape.
- Zoom operations preserve crosshair state and synchronized panes where SyncBus
  synchronization is enabled.

#### 11. Global Utilities

- **As a chart user**, I can choose Weak or Strong Magnet and control whether
  placed anchors snap to bars, prices, or strong price/time boundaries.
- **As a chart user**, I can toggle Stay in Drawing Mode, Lock drawings,
  Lock indicators, Lock all, Hide drawings, Hide indicators,
  Hide positions and orders, and Hide all.
- Lock/hide override state is session-only and does not mutate individual entity flags.
- New drawings created while hide-all is active remain visible in underlying entity
  state and display a notification; reload resets all session-wide overrides.
- **As a chart user**, Remove offers Remove drawings, Remove indicators, and Remove all,
  with destructive confirmation where required and complete undo/redo behavior.

**Prioritization**

1. Trend lines/rays, Fibonacci, and core annotation tools used in existing workflows.
2. Shapes, patterns, text, prediction, and measurement tools.
3. Elliott, Gann, pitchfork, volume-profile, icons, and advanced annotation parity.

**Exit Criteria**

- No non-implemented persistent tool remains exposed without an explicit disabled state.
- Every implemented tool supports activate, preview, commit, select, edit, lock/hide,
  delete, persist, and undo/redo behavior.
- Touch drag handles meet the 24px hit target and long-press tooltip behavior.
- Sticker assets contain no external URLs or script content.

## Phase 2 — Replay & Research Integrity

**Deliverables**

- Replay controller with jump, step, configurable 1x/2x/5x play, pause, and exit.
- Strict visible-bar slicing before chart, indicators, signals, and AI overlays receive data.
- Buffer or ignore live WebSocket updates during replay.
- REST gap backfill and WS recovery on replay exit.
- Reconciled forming/final candle handling and append-only correction events.
- Degraded, disconnected, stale, and connected health states.
- Replay session metadata and dataset reproducibility records.
- Signal availability-time isolation separate from signal event/bar time.
- Read-only AIRange overlay with the 20-bar warm-up and insufficient-data state.

**Exit Criteria**

- `max(renderedBar.time_utc_ms) <= replay_cursor_utc_ms` across every pane,
  indicator, and signal.
- No signal is visible before `available_at_utc_ms`.
- Missing or invalid replay metadata is flagged `REPRODUCIBILITY_INCOMPLETE`.
- Live reconnect requires REST reconciliation and never uses raw WS open as connected.
- Automated replay tests cover start, step, play/pause, jump, exit, stale feed,
  backfill gap, and late correction.

## Phase 3 — Workspace Persistence & Synchronization

**Deliverables**

- Backend workspace layout API using PostgreSQL JSONB and optimistic `version`.
- Server-derived `tenant_id`/`user_id`; cross-tenant reads, writes, and deletes fail closed.
- `localStorage` as offline draft/preferences cache only.
- 409 conflict resolution: fetch server state, preserve draft, diff changes, and prompt
  Keep Mine or Load Server.
- Autosave debounce, retries at 2s/4s/8s, offline-draft state, reconnect reconciliation,
  and re-authentication recovery.
- 1-pane, 2-split, and 4-grid layouts.
- Shared 6-field `MarketDataSubscriptionManager` contract and ref-counted lifecycle.
- SyncBus for symbol, interval, crosshair, time, and date range with loop prevention.
- Cross-interval nearest-bar crosshair mapping.
- Pane/layout cleanup that destroys chart instances and releases subscriptions.

**Exit Criteria**

- Server authorization tests cover missing/expired credentials and cross-tenant access.
- 409, repeated failure, reconnect, and concurrent save cases preserve data.
- Workspace deletion cascades only to owned drawings and workspace-scoped alerts.
- 20 repeated symbol/layout switches leak zero chart or subscription resources.
- Two matching panes share one stream; removal of the last pane closes it.
- SyncBus does not emit loops or cross-pane symbol/timeframe leakage.

## Phase 4 — AlphaForge Intelligence Integration

**Deliverables**

- `SignalOverlayAdapter` consumes signal evaluations without coupling Layer A to AI providers.
- Entry, stop-loss, take-profit, confidence, regime, and supervisory overlays.
- `MarketSnapshotRef` traceability from chart to signal intelligence and data window.
- Historical visibility uses `available_at_utc_ms`, never future decision availability.
- AIRange and signal overlays remain read-only and expose provenance.
- Missing snapshot, dataset, or evaluation metadata is visibly incomplete.

**Exit Criteria**

- Signal rendering is isolated from replay and live future bars.
- Every signal links to snapshot and evaluation metadata.
- AI content never grants execution authority or silently overwrites chart data.
- No-look-ahead integration tests pass across the chart, indicators, replay, and signals.

## Tool Parity Tiers

| Tier | Scope | Requirement |
|---|---|---|
| Core | 28 existing persistent tools, 5 cursor modes | Complete lifecycle and persistence |
| Extended trend | Ray, extended/cross line, regression, channels, pitchfork variants | Geometry, selection, undo/redo, persistence |
| Extended Gann/Fib | Pitchfan, speed fan, time, circles, spiral, arcs, wedge, Gann tools | Fixtures and anchor/re-project behavior |
| Patterns | Elliott, XABCD, Cypher, ABCD, Three Drives, cyclic/time/sine tools | Geometry and replay-safe persistence |
| Forecast/shapes/text | Position forecasts, bars/ghost/sector, rotated shapes, circles, polylines, arcs, notes, tables, flags | Valid anchor counts and responsive editing |
| Volume/icons/zoom | Anchored/fixed volume profiles, VWAP, 3-tab icons, zoom | Asset validation, session anchoring, zoom controls |

Advanced tools may ship only after their MVP tier and test coverage are complete.

## Verification Matrix

Run before declaring implementation complete:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Additional acceptance thresholds:

- 60 fps pan/zoom with 1,000+ bars.
- Indicator recalculation below 50 ms for the normal test fixture.
- No look-ahead bars in replay.
- 403 fail-closed behavior for unentitled feeds.
- No cross-tenant workspace resource enumeration.
- 20x layout/symbol switching without resource leakage.
- 24px minimum touch drag target below 768px.
- Esc/outside-click closes non-destructive overlays and preserves entered drafts as specified.

## Decision Register

| ID | Decision | State | Release Impact |
|---|---|---|---|
| DR-04 | Backend workspace PostgreSQL/JSONB schema ownership | Resolved: backend-owned PostgreSQL JSONB persistence with server-derived personal tenant scope | Enables Phase 3 persistence; remaining Phase 3 exit criteria still apply |
| DR-05 | Alpaca API key vs. Polygon provisioning | External | Blocks/limits equities feed |

DR-03 (shared subscription/ref-count architecture) is an approved R2 contract once
its implementation is complete. DR-01 and DR-02 are confirmed.
