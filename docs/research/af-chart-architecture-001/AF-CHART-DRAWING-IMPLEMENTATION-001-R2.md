# AF-CHART-DRAWING-IMPLEMENTATION-001-R2 — Technical Closure & Implementation Plan

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Amends:** [AF-CHART-DRAWING-IMPLEMENTATION-001-R1.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/af-chart-architecture-001/AF-CHART-DRAWING-IMPLEMENTATION-001-R1.md)  
**Aligns With:** `AF-CHART-ARCHITECTURE-001-R2`  
**Status:** REVISION R2 COMPLETE — AWAITING FINAL IMPLEMENTATION APPROVAL (`NOT AUTHORIZED TO MODIFY REPOSITORY`)

---

## 1. Type & Serialization Contract
- **`ChartInteractionMode` (5, non-serializable):** `'cursor_crosshair' | 'cursor_dot' | 'cursor_arrow' | 'cursor_demonstration' | 'cursor_eraser'`. Never persisted as a drawing entity; schema validator rejects any entity whose `type` is a `ChartInteractionMode`.
- **`DrawingToolType` (28 persistent geometric/text/pattern/measurement tools):** Strictly separated from `ChartInteractionMode` and `StickerEntity`.

---

## 2. Global Lock & Visibility Overrides
- `globalLockAll` and `globalHideAll` are **session-only UI overrides** (`effectiveLocked = entity.locked || globalLockAll`, `effectiveVisible = entity.visible && !globalHideAll`).
- Individual `entity.locked` and `entity.visible` flags are **never mutated** by global toggles.
- **New drawings while override active:** Created with `locked: false, visible: true`; if `globalHideAll` is active, a toast notifies the user (`"Drawing created while Hide All is active"`). On page reload, `globalLockAll` and `globalHideAll` reset to `false`.

---

## 3. Complete Undo/Redo Command Coverage
`CommandStack` (50-entry cap per `(layout_id, pane_id)`):
- **Covered Operations:** `CreateEntity`, `DeleteEntity`, `ModifyEntity` (anchors/properties), `RenameEntity`, `GroupEntities`, `DuplicateEntity`, `ReorderZIndex`, `CreateSticker`, `ModifySticker` (anchor/scale), `DeleteSticker`, `BatchVisibilityLock`.
- **State Snapshot:** Every command stores full `beforeState` and `afterState` entity snapshots.
- **History Boundaries:** Cleared on workspace/layout switch or page reload; preserved per-pane when switching between panes in a multi-chart layout.

---

## 4. `AIRangeOverlay` Technical Definition (Layer B, Read-Only)
- **Methodology & Inputs:** Computes `[range_low, range_high]` (20-bar Donchian/ATR regime band + volatility-regime classification `trending | ranging | volatile`) strictly over `visibleBars` (`time_utc_ms <= replay_cursor_utc_ms`).
- **Warm-up & Insufficient Data:** Requires `>= 20` bars; if `< 20` bars, renders `AIRangeStatus: "INSUFFICIENT_DATA"` without fabricating bands.
- **Provenance & Replay:** Carries `calculated_at_utc_ms`, `available_at_utc_ms`, `market_data_snapshot_id`, `dataset_sha256`, and `evaluation_version: "1.0.0"`. Read-only; zero execution authority.

---

## 5. Sticker & Object Tree Contracts
- **Shared `ManageableCanvasObject` Interface:** Both `ChartDrawingEntity` and `StickerEntity` implement `{ id, name, group_id?, zIndex, visible, locked }` for unified `Object Tree` management (rename, group, reorder, hide, lock, delete).
- **`AIRangeOverlay`:** Listed separately under **Intelligence Overlays** in `Object Tree` (read-only toggle, never editable/groupable with user drawings).
- **Sticker Assets:** Versioned (`asset_pack_version: "1.0.0"`), sanitized inline SVG/Unicode only (no external URLs or `<script>`), with fallback glyph (`◆`) if `asset_id` is unknown.

---

## 6. Persistence & Ownership Semantics
- **Ownership Key:** Drawings and stickers are owned by `(tenant_id, layout_id, pane_id, canonical_instrument_id)`.
- **Switching Behavior:**
  - **Timeframe switch:** Same `(pane_id, canonical_instrument_id)` -> drawings remain visible and re-project to new bar timestamps.
  - **Instrument switch:** Drawings for the previous `canonical_instrument_id` are preserved in workspace state and restored when switching back.
  - **Pane/Layout switch:** Stable `pane_id` prevents cross-pane leakage; deleting a pane cascades to its pane-scoped drawings.

---

## 7. Responsive Behavior (Explicit Breakpoints)
- **Desktop (`>= 1024px`):** Full left rail (`52px`), hover/click flyouts, `FloatingDrawingToolbar` above selection, `RightDock` (`320px`) `Object Tree`.
- **Tablet (`768px–1023px`):** Left rail (`48px`), tap-to-open flyouts, `FloatingDrawingToolbar` docked top-center, `Object Tree` in overlay drawer.
- **Mobile (`< 768px`):** Compact left rail (`40px`), tap-to-open flyouts, `FloatingDrawingToolbar` pinned bottom-above-timebar, touch drag handles (`24px` hit target), long-press (`500ms`) values tooltip.

---

## 8. Verification Coverage & Remaining Dependencies
- **Automated Tests (`vitest`):** Interaction-mode non-serialization, global override non-mutation, full 11-command `CommandStack` undo/redo, `AIRangeOverlay` `< 20` bar insufficient-data & Replay cursor isolation, cross-pane isolation, sticker unknown-asset fallback, `npx tsc --noEmit`, and `npm run build`.
- **Remaining Architectural Dependencies:** Backend Workspace PostgreSQL JSONB schema (`DR-04`); `StickerEntity` curated SVG asset pack approval.

---

## 9. Left Drawing Toolbar Category Flyout Audit & Canonical Registry

### 9.1 Flyout Interaction Model (Observed in TradingView)
- **Trigger:** Each primary category slot on the left rail displays the **last-used sub-tool icon** plus a small **right-edge chevron (`>`)** on hover. Clicking the main icon activates the current sub-tool; hovering/clicking the chevron (or long-pressing on touch) opens the **category flyout** immediately to the right (`x = 54px`) without shifting the chart canvas.
- **Pointer-Transition & Switching:** Moving the pointer vertically to another category's chevron switches the open flyout seamlessly; moving into the chart canvas or pressing `Esc` dismisses it.
- **Favorites & Primary-Icon State:** Each sub-tool row has a **star (`★`)** to pin to the floating Favorites Drawing Toolbar. Selecting a sub-tool updates the primary rail icon to that sub-tool and closes the flyout.
- **Responsive:** Desktop (`>=1024px`) hover/click chevron; Tablet (`768–1023px`) & Mobile (`<768px`, `TVCA-CAP-018`) tap-to-open flyout + scrollable list.

### 9.2 Canonical Category → Flyout → Sub-Tool Registry

| Category Slot | Flyout Sub-Tools (TradingView) | AlphaForge Status |
|---|---|---|
| **1. Cursors** | `Cross`, `Dot`, `Arrow`, `Demonstration`, `Eraser`, `Values tooltip on long press` toggle | `Cross`/`Dot`/`Arrow`/`Eraser` in `types.ts`; `Demonstration` mode added in `types.ts` |
| **2. Trend Line Tools** | `Trend Line`, `Ray`, `Info Line`, `Extended Line`, `Trend Angle`, `Horizontal Line`, `Horizontal Ray`, `Vertical Line`, `Cross Line`, `Parallel Channel`, `Regression Trend`, `Flat Top/Bottom`, `Disjoint Channel`, `Pitchfork`, `Schiff Pitchfork`, `Modified Schiff`, `Inside Pitchfork` | `7` core tools in `DrawingToolType` (`trendline`, `info_line`, `trend_angle`, `horizontal_line`, `horizontal_ray`, `vertical_line`, `parallel_channel`) |
| **3. Gann & Fibonacci Tools** | `Fib Retracement`, `Trend-Based Fib Extension`, `Pitchfan`, `Fib Channel`, `Fib Time Zone`, `Fib Speed Resistance Fan`, `Trend-Based Fib Time`, `Fib Circles`, `Fib Spiral`, `Fib Speed Resistance Arcs`, `Fib Wedge`, `Gann Box`, `Gann Square Fixed`, `Gann Square`, `Gann Fan` | `4` core tools in `DrawingToolType` (`fib_retracement`, `fib_extension`, `fib_channel`, `fib_timezone`) |
| **4. Patterns** | `XABCD Pattern`, `Cypher Pattern`, `Head and Shoulders`, `ABCD Pattern`, `Triangle Pattern`, `Three Drives Pattern`, `Elliott Impulse Wave (12345)`, `Elliott Correction Wave (ABC)`, `Elliott Triangle Wave (ABCDE)`, `Elliott Double Combo`, `Elliott Triple Combo`, `Cyclic Lines`, `Time Cycles`, `Sine Line` | `3` core tools in `DrawingToolType` (`head_and_shoulders`, `elliott_wave_15`, `triangle_pattern`) |
| **5. Forecasting & Measurement** | `Long position`, `Short position`, `Position forecast`, `Bars pattern`, `Ghost feed`, `Sector`; **Volume-Based:** `Anchored VWAP`, `Fixed range volume profile`, `Anchored volume profile`; **Measurers:** `Price range`, `Date range`, `Date and price range` | `4` core tools in `DrawingToolType` (`long_position`, `short_position`, `price_range_ruler`, `date_range_ruler`) |
| **6. Geometric Shapes** | **Brushes:** `Brush`, `Highlighter`; **Arrows:** `Arrow marker`, `Arrow`, `Arrow mark up`, `Arrow mark down`; **Shapes:** `Rectangle` (`Alt+Shift+R`), `Rotated rectangle`, `Path`, `Circle`, `Ellipse`, `Polyline`, `Triangle`, `Arc`, `Curve`, `Double curve` | `6` core tools in `DrawingToolType` (`brush`, `highlighter`, `rectangle`, `ellipse`, `path`, `curve`) |
| **7. Annotation / Text** | `Text`, `Note`, `Price note`, `Pin`, `Table`, `Callout`, `Comment`, `Price label`, `Signpost`, `Flag mark`; **Content:** `Image`, `Post`, `Idea` | `4` core tools in `DrawingToolType` (`text`, `anchored_text`, `callout`, `price_label`) |
| **8. Icons** | 3-tab picker: `Emojis`, `Stickers`, `Icons` with category tabs | `StickerEntity` contract defined in `types.ts` |
| **9. AI Range** | Auto-range highlight | `AIRangeOverlay` (`ai-range.ts`) implemented |
| **10. Measure & Zoom** | `Measure`, `Zoom In` / `Zoom Out` | `price_range_ruler` / `date_range_ruler` + chart zoom |
| **11. Global Utilities** | `Magnet` (`Weak`/`Strong`), `Stay in Drawing Mode`, `Lock` (`Lock drawings`, `Lock indicators`, `Lock all`), `Hide` (`Hide drawings`, `Hide indicators`, `Hide positions and orders`, `Hide all`), `Remove` | `Magnet` + `Delete` + `Clear` in `drawing-toolbar.tsx`; `Stay`/`Lock`/`Hide` specified in R2 |

**Live Flyout Evidence:** [flyout_2_Trend_tools.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_2_Trend_tools.png), [flyout_4_Gann_and_Fibonacci_tools.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_4_Gann_and_Fibonacci_tools.png), [flyout_6_Patterns.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_6_Patterns.png), [flyout_8_Forecasting_and_measurement_tools.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_8_Forecasting_and_measurement_tools.png), [flyout_10_Geometric_shapes.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_10_Geometric_shapes.png), [flyout_12_Annotation_tools.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_12_Annotation_tools.png), [flyout_14_Icons.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_14_Icons.png), [flyout_20_Hide_options.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_20_Hide_options.png), [flyout_22_Remove_options.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/tv-research-002/evidence/left_flyouts/flyout_22_Remove_options.png).
