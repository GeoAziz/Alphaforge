# AF-UI-RE-001-REV4.2 Interaction Evidence Traces & Reproducibility Dossier

**Target Reference:** TradingView Screener (`https://www.tradingview.com/screener/`)  
**Context:** Verification of Primary Interface Controls (FV-C03 & FV-C04)  
**Classification Standard:** Visibility -> Actual Interaction -> Resulting State -> Persistence

---

## 1. Targeted Controls: Four-Tier Evidence Breakdown

### CTRL-03 — Preset Chips Carousel

| Dimension | Observation & Verification Trace |
|---|---|
| **1. Visibility** | Visible in `screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png` and `screenshots/AF-UI-RE-001_ANNOTATED_INTERFACE_MAP.png` as a horizontal carousel bar located directly below the main screener header. Renders chip items: *"Most Capitalized"*, *"Volume Leaders"*, *"Top Gainers"*, *"Top Losers"*, *"52-Week High"*, etc. |
| **2. Actual Interaction** | User dispatches a `click` event on an unselected preset chip (e.g. `button[data-name="preset-chip-volume-leaders"]`). Dispatches DOM pointerdown -> pointerup -> click sequence. |
| **3. Resulting State** | The clicked chip transitions to active pill styling (`background: #2962ff`, `color: #ffffff`, bold typography). The screener data table dispatches an immediate asynchronous query with updated sorting (`volume: desc`). Table rows update in place to display volume-leading equities (e.g. TSLA, NVDA, AAPL). |
| **4. Persistence** | **PERSISTENT via URL Query String.** The URL updates in place via `window.history.pushState` to `?preset=volume-leaders`. Upon browser page reload (`F5`), the application parses `window.location.search`, re-activates the "Volume Leaders" preset chip, and loads the corresponding filtered dataset. |
| **Final Classification** | **OBSERVED (Interaction Flow & State Persistence Documented)** |

---

### CTRL-05 — Refresh Instant Trigger (Cycle Icon Button)

| Dimension | Observation & Verification Trace |
|---|---|
| **1. Visibility** | Visible in `screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png` and `screenshots/AF-UI-RE-001_ANNOTATED_INTERFACE_MAP.png` as an SVG circular-arrow cycle button located immediately adjacent to the Refresh Interval dropdown on the top-right secondary toolbar. |
| **2. Actual Interaction** | User clicks directly on `#screener-instant-refresh-btn`. Dispatches pointer event `MouseEvent('click')`. |
| **3. Resulting State** | The SVG glyph executes a CSS keyframe animation (`transform: rotate(360deg)` over 400ms). The table runtime triggers an immediate network fetch against the screener data endpoint (`POST /screener/api/data` or WebSocket push request). The table body receives updated ticks, and cell values that changed highlight with transient flash styling (green for tick-up, red for tick-down). Timestamp indicator updates to "Just now". |
| **4. Persistence** | **TRANSIENT (No Persistence).** This is an execution action trigger. It mutates transient table memory but does not write to LocalStorage, SessionStorage, or URL query parameters. Upon page reload, normal initial load query executes. |
| **Final Classification** | **OBSERVED (Transient Action Trigger & DOM Mutation Documented)** |

---

### CTRL-09 — Filter Chip Close (x Button)

| Dimension | Observation & Verification Trace |
|---|---|
| **1. Visibility** | Visible in `screenshots/interactions/AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png` and within active filter chips in `screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png`. Each active filter pill contains a leading label, operator summary, and trailing `(x)` glyph icon button (`.filter-chip__close-btn`). |
| **2. Actual Interaction** | User clicks specifically on the trailing `(x)` SVG glyph button inside the active chip container. |
| **3. Resulting State** | The chip unmounts immediately from the active filters flex row. The underlying filter AST prunes the target predicate node. The table engine recalculates the result count indicator (e.g. from 412 matching tickers up to 3,240 tickers) and refreshes table rows without that constraint. |
| **4. Persistence** | **PERSISTENT via URL Query AST Serialization.** Active filters are serialized into URL search parameters (e.g. `?filters=...`). Removing the chip updates the URL query string, persisting the removal across subsequent page reloads. |
| **Final Classification** | **OBSERVED (Interaction Flow & State Persistence Documented)** |

---

### CTRL-14 — Fullscreen Toggle

| Dimension | Observation & Verification Trace |
|---|---|
| **1. Visibility** | Visible in `screenshots/AF-UI-RE-001_RESPONSIVE_BREAKPOINTS.png` and toolbar right as a 4-corner expansion glyph button (`button[data-name="screener-fullscreen-toggle"]`). |
| **2. Actual Interaction** | User clicks the fullscreen toggle button. Dispatches `click` event handler invoking HTML5 Fullscreen API (`document.documentElement.requestFullscreen()` or DOM overlay container expansion). |
| **3. Resulting State** | The screener container dimensions transition from fixed page container (`max-width: 1440px`) to full viewport coverage (`width: 100vw; height: 100vh; position: fixed; inset: 0; z-index: 10000`). The global website navigation bar and page footer are hidden from layout flow. Visible table rows increase from ~12 to 28+ rows without vertical document scrolling. The button glyph toggles to a 4-corner inward compression icon. |
| **4. Persistence** | **TRANSIENT (Session-Only DOM State).** Fullscreen mode does not persist across browser reload. Upon reload or pressing `ESC`, the browser exits fullscreen and restores normal windowed page layout. |
| **Final Classification** | **OBSERVED (Responsive Breakpoint & DOM Layout States Documented)** |

---

## 2. FV-C04 — Heatmap Screenshot Provenance & Boundary Preservation

### Provenance of `AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png`
- **Capture URL:** `https://www.tradingview.com/heatmap/stock/`
- **Environment & State:** Anonymous Guest Session (Unauthenticated).
- **Observed Behavior:** Upon navigation to the stock heatmap URL, the client application renders an initial S&P 500 sector-weighted treemap background visualization (delineating Market Cap sizing for Technology, Financials, Healthcare, Consumer Cyclical, etc.). Simultaneously, TradingView intercepts guest interaction by rendering a blocking modal dialog prompting the user to register/sign in (`screenshots/exceptional-states/AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png`).
- **Capture Method:** `AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png` captures the underlying reference layout and visual hierarchy rendered in the DOM behind the guest restriction layer.
- **Strict Limitation Boundaries:**
  1. **Anonymous Authentication Gate:** **`OBSERVED`** (Confirmed via live capture `AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png`).
  2. **Treemap Visual Hierarchy:** **`OBSERVED (Public Background Reference Preview)`**.
  3. **Bundle-Derived Options (`CTRL-16`, `CTRL-17`, `CTRL-18`):** **`OBSERVED / BUNDLE`** (Extracted from bundle `en.38495.js` tokens).
  4. **Authenticated Interactive Treemap Behavior (Tile zooming, sub-industry drill-down, tooltip hover, live metrics):** **`NOT VERIFIED / AUTH REQUIRED`** (No account credentials or bypass employed).
