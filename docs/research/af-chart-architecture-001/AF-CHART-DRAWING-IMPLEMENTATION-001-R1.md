# AF-CHART-DRAWING-IMPLEMENTATION-001-R1 — Complete Functional Scope, Architecture & Verification Plan

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Amends:** `left_drawing_panel_parity_plan.md`  
**Aligns With:** `AF-CHART-ARCHITECTURE-001-R2`  
**Status:** REVISION R1 — AWAITING IMPLEMENTATION APPROVAL (`NOT AUTHORIZED TO MODIFY REPOSITORY`)

---

## 1. Complete Tool Inventory (4 Distinct Classifications)

1. **Interaction Modes (Non-Persisted, 5):** `cursor_crosshair`, `cursor_dot`, `cursor_arrow`, `cursor_demonstration` (laser/spotlight pointer, ephemeral, no entity created), `cursor_eraser` (click-to-delete).
2. **Persistent Drawing Entities (28):** Verified `DrawingToolType` members in `src/lib/charting/types.ts` (7 Lines & Rays, 4 Gann & Fib, 6 Shapes, 4 Text, 3 Patterns, 4 Prediction & Measurement).
3. **Icon / Sticker Assets (`StickerEntity`, 1 family):** Curated SVG/Unicode marker library (`arrow_up`, `arrow_down`, `star`, `flag`, `check`, `warning`), anchored at `(time_utc_ms, price)` with `scale: number`, persisted separately from geometric drawings.
4. **AlphaForge Intelligence Overlays (`AIRangeOverlay`, Layer B):** Read-only statistical/regime range highlight computed strictly over `visibleBars` (`<= replay_cursor_utc_ms`), carrying `market_data_snapshot_id` & `dataset_sha256`—no predictive or execution authority.

---

## 2. Component & Dependency Map

`DrawingToolbar` (flyouts, tooltips, `Stay in Drawing Mode`, `Lock All`, `Hide All`) -> `SuperchartsWorkstation` (state + `CommandStack` + `ReplayController` guard) -> `CanvasDrawingEngine` (per-pane `<canvas>`, `timeToCoordinate`/`priceToCoordinate` projection) <-> `FloatingDrawingToolbar` + `RightDock` (`Object Tree`) -> `WorkspacePersistenceService` (Backend API authoritative, `localStorage` offline draft).

---

## 3. Drawing Entity Contracts

- `ChartDrawingEntity`: `{ id, canonical_instrument_id, pane_id, type, anchors: { time_utc_ms, price }[], properties: { color, lineWidth, lineStyle, opacity, text }, locked, visible, zIndex, group_id?, name? }`.
- `StickerEntity`: `{ id, canonical_instrument_id, pane_id, asset_id, anchor: { time_utc_ms, price }, scale, locked, visible }`.

---

## 4. Tool-Specific Interaction Matrix

- **1-Anchor:** `horizontal_line`, `vertical_line`, `text`, `anchored_text`, `price_label`, `StickerEntity`.
- **2-Anchor:** `trendline`, `info_line`, `trend_angle`, `horizontal_ray`, `fib_retracement`, `rectangle`, `ellipse`, `long_position`, `short_position`, `price_range_ruler`, `date_range_ruler`.
- **3+ Anchor / Freehand:** `parallel_channel` (3), `fib_extension` (3), `fib_channel` (3), `head_and_shoulders` (5), `elliott_wave_15` (6), `triangle_pattern` (4), `brush` / `highlighter` / `path` / `curve` (N).
- **Global Toggles:** `Stay in Drawing Mode` keeps active tool selected after commit; `Lock All` / `Hide All` store previous per-entity states so toggling off restores prior individual lock/visibility.

---

## 5. Floating Toolbar & Object Tree Specifications

- **`FloatingDrawingToolbar`:** Appears above selected entity; renders applicable controls by type (Color, Line Width `1–4px`, Line Style, Opacity, Duplicate, Lock/Unlock, Hide/Show, Delete, Properties).
- **`Object Tree` (`RightDock`):** Bidirectional selection sync with chart canvas; supports visibility toggle, lock toggle, inline rename, grouping, and delete.

---

## 6. Undo/Redo Command Matrix

`CommandStack` (max 50 entries, scoped to active pane & session):
- `CreateEntityCommand` (undo = remove, redo = restore)
- `DeleteEntityCommand` (undo = restore with exact `id`/`anchors`/`zIndex`)
- `ModifyEntityCommand` (undo = restore prior `anchors`/`properties`)
- `BatchVisibilityLockCommand` (undo = restore prior states)
- **Keyboard Focus:** `Ctrl+Z` / `Ctrl+Y` active only when chart workstation has focus and no `<input>`/`<textarea>` is focused.

---

## 7. Persistence, Chart Integration & Responsive Behavior

- **Persistence (`AF-CHART-ARCHITECTURE-001-R2`):** Keyed by `(tenant_id, layout_id, pane_id, canonical_instrument_id)` in Backend Workspace API (`version` optimistic concurrency); `localStorage` used strictly as offline draft cache.
- **Chart Integration:** Anchors in `(time_utc_ms, price)` project cleanly across zoom/pan/resize/timeframe changes; multi-pane drawings are isolated per `pane_id`.
- **Responsive UX:** Desktop (`>=1024px`) full left rail + hover/click flyouts; Tablet/Mobile (`<1024px`) compact rail + tap-to-open flyout + touch drag handles + long-press (`500ms`) for values tooltip.

---

## 8. Acceptance Criteria & Unresolved Dependencies

- **Automated:** `vitest` suites covering all 28 persistent tools, `StickerEntity`, `AIRangeOverlay` (zero look-ahead in Replay), `CommandStack` undo/redo, `Object Tree` sync, `409` conflict recovery, and `npx tsc --noEmit` + `npm run build`.
- **Unresolved Dependencies:** Backend Workspace API PostgreSQL JSONB schema (`DR-04`); `StickerEntity` SVG asset pack selection.
