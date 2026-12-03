# AF-CHART-ARCHITECTURE-001-R2 — Final Technical Closure & Acceptance Evidence

**Programme:** AlphaForge  
**Workstream:** Chart Experience Engineering  
**Baseline:** `feature/af-ai-initiative` @ `50ca7561281430ac4df9ed58e509d80a2c244998`  
**Amends:** `AF-CHART-ARCHITECTURE-001`, `AF-CHART-ARCHITECTURE-001-R1`  
**Status:** R2 FINAL TECHNICAL CLOSURE — AWAITING FINAL OWNER ACCEPTANCE  
**Execution Authority:** RESEARCH & ARCHITECTURE SPECIFICATION ONLY (`Implementation Authority: NOT GRANTED`)

---

## R2-01 — Replay Recovery, Candle Identity & Reconciliation

- **Canonical Candle Identity:** `(provider_id, canonical_instrument_id, interval, time_utc_ms)` — `sequence_id` is **not** part of canonical identity.
- **Event Ordering & Revision Handling:**
  - Order events by `(sequence_id ?? ingested_at_utc_ms)`.
  - While `is_final: false`, newer updates overwrite the forming candle.
  - Once `is_final: true`, the candle is immutable in the primary series; conflicting late updates emit an append-only `CandleCorrectionEvent` (`AF-MARKET-DATA-004`).

```mermaid
sequenceDiagram
    participant RC as ReplayController
    participant WS as WebSocket Stream
    participant REST as REST Backfill
    participant Store as Reconciled Stream
    RC->>WS: 1. Initiate WS subscription (buffer incoming)
    RC->>REST: 2. Backfill [last_final_time_utc_ms .. now]
    REST-->>Store: 3. Merge & dedupe by (provider_id, id, interval, time_utc_ms)
    WS-->>Store: 4. Apply buffered WS events (reconcile is_final)
    Store-->>RC: 5. Validate continuity & freshness -> status = connected
```

- **Failure States:** Incomplete backfill -> `degraded_backfill`; provider unreachable -> `disconnected`; stale tick (`> 2 × interval` in active session) -> `stale`. A raw WS open event **never** marks the stream `connected`.

---

## R2-02 — `MarketDataSubscriptionManager` Compatibility Contract

Two panes share a single underlying subscription **only** when all 6 contract fields match:
`(canonical_instrument_id, interval, provider_id, source_authority, feed_entitlement, delivery_path)`.

- **Ref-Counting Lifecycle:** `acquire(contract)` reuses matching stream (`refCount++`) or opens new (`refCount = 1`); `release(contract)` decrements `refCount` and closes the underlying WS/poll **only** when `refCount === 0`.
- **Ownership Boundaries:**
  1. `MarketDataSubscriptionManager`: WS/REST stream lifecycle & ref-counting.
  2. `SuperchartMultiPaneOrchestrator`: per-pane Lightweight Charts instance (`destroy()` on unmount).
  3. `CanvasDrawingEngine`: per-pane HTML5 `<canvas>` overlay.
  4. Indicator Engine: pure computation over `CanonicalBar[]` per pane.

---

## R2-03 — Indicator Numerical Reference Fixtures

Tolerance for all floating-point comparisons: `|actual - expected| <= 1e-6`.

1. **SMA(3):** Input `[10, 11, 12, 13]` -> `[null, null, 11.0, 12.0]` (warm-up `index < N - 1`).
2. **EMA(3):** `k = 2 / (3 + 1) = 0.5`; Input `[10, 11, 12, 14]` -> `[null, null, 11.0 (SMA seed), 12.5]`.
3. **RSI(14):** Wilder's smoothing (`alpha = 1/14`).
   - Flat market (`avgGain == 0 && avgLoss == 0`) -> `50.0`.
   - `avgLoss == 0 && avgGain > 0` -> `100.0`.
   - `avgGain == 0 && avgLoss > 0` -> `0.0`.
   - Warm-up: `null` for `index < 14`.
4. **MACD(12, 26, 9):**
   - First valid `MACD` line at `index = 25` (`EMA(26)` seed).
   - First valid `Signal` (`EMA(9)` of MACD) & `Histogram` (`MACD - Signal`) at `index = 25 + 9 - 1 = 33`; `null` before `33`.
5. **Bollinger Bands(3, 2, `ddof=0`):** Input `[10, 12, 14]` -> `mid = 12.0`, `std = sqrt((( -2)^2 + 0 + 2^2)/3) = 1.632993`, `upper = 15.265986`, `lower = 8.734014`. Zero-variance (`[10, 10, 10]`) -> `upper = mid = lower = 10.0`.
6. **VWAP:** `sum(typical_price * volume) / sum(volume)` anchored to `00:00 UTC` (24/7 crypto) or exchange session open (equities). Resets at anchor boundary. Zero/invalid-volume bars: `volume` treated as `0`, carry-forward previous valid VWAP (or `null` if no prior valid volume in session).

---

## R2-04 — Workspace Persistence, Conflict Resolution & Authorization

- **Authorization:** `tenant_id` and `user_id` derived exclusively from verified server session/JWT; cross-tenant reads/writes/deletes return `404`/`403` without resource enumeration. Expired auth during autosave pauses retries, preserves local draft, and prompts re-auth.
- **Optimistic Concurrency (`409 Conflict`):** On `409`, client fetches latest server version, preserves unsaved local draft in `localStorage`, diffs pane/drawing changes, and prompts user (`Keep Mine` / `Load Server`).
- **Autosave & Deletion:** Retries `2s -> 4s -> 8s`; after 3 failures, marks `offline_draft` in `localStorage` and reconciles on reconnect without silently overwriting newer server `version`. Deleting a workspace cascades to its child drawings and workspace-scoped alerts.

---

## R2-05 — Replay Reproducibility Contract

Every replay session persists a `ReplaySessionRecord`:
`{ market_data_snapshot_id, dataset_sha256, canonical_instrument_id, interval, replay_cursor_utc_ms, model_version, signal_evaluation_version, strategy_config_hash, indicator_params, replay_engine_version }`.
Missing metadata or invalidated datasets are **explicitly flagged** (`REPRODUCIBILITY_INCOMPLETE`) and never silently substituted.

---

## R2-06 — Header Control-State & Interaction Matrix

All 14 header controls (`Symbol Search`, `Compare`, `Timeframe`, `Chart Type`, `Indicators`, `Alert`, `Bar Replay`, `Undo/Redo`, `Layout`, `Save`, `Settings`, `Fullscreen`, `Snapshot`, `Feed Provenance`) define `Default`, `Active`, `Disabled`, `Loading`, `Error`, `Click/Keyboard` (`Ctrl+K`, `Ctrl+S`, `Ctrl+Z`, `Shift+F` scoped to workstation focus), `Dismissal` (`Esc`/outside-click), `Persistence`, and `<768px` overflow menu behavior.

---

## 3. Repository Evidence Appendix

- **Drawing Inventory (`4 + 28 = 32`):** Verified in [types.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/lib/charting/types.ts#L46-L61) (`4` cursor modes + `28` persistent tools).
- **Settings & Roadmap:** Confirmed **5 core tabs** (`Symbol`, `Status line`, `Scales`, `Canvas`, `Trading`) in [chart-settings-dialog.tsx](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/components/supercharts/dialogs/chart-settings-dialog.tsx); `Alerts`/`Events` deferred to Phase 3; custom intervals in Phase 1B.
- **Live Data Proxy:** Verified in [route.ts](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/src/app/api/market/bars/route.ts) (`binance_public` + `alpaca_iex` + `BACKEND_URL` proxy).

---

## 4. Acceptance Matrix & Decision Register

| Domain | Proof Required | Current Status |
|---|---|---|
| Drawing system | `32`-member inventory + lifecycle + persistence contract | **Contract Closed** (impl pending) |
| Header | 14-control state/interaction matrix | **Contract Closed** (impl pending) |
| Replay | No-look-ahead + REST/WS recovery tests | **Contract Closed** (impl pending) |
| Indicators | 6 numerical reference fixtures (`1e-6` tol) | **Fixtures Closed** (impl pending) |
| Workspace | Server-derived auth + `409` conflict + offline draft | **Contract Closed** (impl pending) |
| Multi-chart | 6-field compatibility + ref-counting | **Contract Closed** (impl pending) |
| Engineering quality | `npx tsc --noEmit` (passed `0` errors); `lint`/`build`/multi-pane perf | **TS Verified**; multi-pane perf pending impl |

**Unresolved Owner Decisions:** `DR-04` (Backend Workspace PostgreSQL JSONB schema ownership), `DR-05` (`ALPACA_API_KEY` vs `POLYGON` provisioning).

**Final Status:** R2 TECHNICAL CLOSURE COMPLETE — READY FOR FINAL OWNER ACCEPTANCE.  
**Implementation Authority:** NOT GRANTED.
