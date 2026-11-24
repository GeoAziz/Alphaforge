# AF-UI-RE-001 — REV4.2 Final Verification Decision Response & Discrepancy Register

**Programme:** AlphaForge Multi-Asset Screener  
**Directive Reference:** `AF-UI-RE-001 — REV4.2 Final Independent Verification Decision`  
**Target Reference:** TradingView Screener (`https://www.tradingview.com/screener/`)  
**Repository Working Baseline:** Commit `e21343c715046998556215f1bab9b08c95eba3a0` (Branch: `feature/af-ai-initiative`)  
**Cryptographic Tree Signature (SHA-256):** `18cbe1b213d685c3589df9e0f03222f7b2adcfc418b6f555dcc3f5949cfe025e`  
**Submission Date:** 2026-11-23  
**Status:** D1 Pending Independent Artifact Verification; D2 WITHHELD (Reverse-Engineering Specification Only)

---

## Executive Summary & Scope Clarification

This response closes the six specific verification requirements (**FV-C01 through FV-C06**) issued in the *REV4.2 Final Independent Verification Decision*. 

In direct accordance with **FV-C02**, the scope of the automated audit has been formally revised: the automated verification engine verifies structural consistency, schema boundaries, placement counts, foreign-key resolution, and cryptographic disk integrity. It does **not** assert independent empirical verification of unobserved live runtime states. All empirical claims are anchored directly in the physical evidence archive and classified under the strict 4-tier framework.

---

## 1. FV-C01 — Actual Verification Artifacts Index

All verification artifacts reside directly in the AlphaForge repository under `docs/evidence/AF-UI-RE-001/REV4.2/`. The submitted baseline is identified by repository commit **`e21343c715046998556215f1bab9b08c95eba3a0`**.

### 1.1 Canonical Registries & Specification Matrices (8 Files)
1. **Asset Class Coverage Registry:** [asset-coverage.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/asset-coverage.csv) (7 screener experiences: 6 in standalone pill + Forex separate navigation route)
2. **Canonical Preset Registry:** [preset-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/preset-registry.csv) (36 presets across 7 asset classes)
3. **Filter Metric Registry:** [filter-metric-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/filter-metric-registry.csv) (46 total defined metrics: 42 core multi-asset + 4 specialized extensions)
4. **Operator Evaluation Registry:** [operator-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/operator-registry.csv) (10 evaluation operators)
5. **Control-to-Interaction Matrix:** [control-to-interaction-matrix.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/control-to-interaction-matrix.csv) (18 primary interface controls)
6. **Pre-built View Registry:** [view-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/view-registry.csv) (12 views with 91 column placements)
7. **Master Column Registry:** [column-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/column-registry.csv) (71 canonical columns: 63 placed in views + 8 specialized unplaced columns)
8. **Metric-to-Operator Compatibility Matrix:** [metric-to-operator-compatibility-matrix.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/metric-to-operator-compatibility-matrix.csv) (Complete 46-row specification covering 42 core + 4 specialized fields)

### 1.2 Verification Engine & Evidence Manifest
- **Automated Verification Script:** [verify_registries_and_manifest.py](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/verify_registries_and_manifest.py)
- **Master Evidence Manifest:** [evidence-manifest.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/manifest/evidence-manifest.csv) (30 entries with byte sizes and 64-char SHA-256 hashes)
- **Interaction Evidence Traces Dossier:** [interaction-evidence-traces.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/interaction-evidence-traces.md)

### 1.3 Physical Evidence Screenshot Archive (22 Image Files)
- **Interface Maps & Responsive Layouts:**
  - [AF-UI-RE-001_ANNOTATED_INTERFACE_MAP.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/AF-UI-RE-001_ANNOTATED_INTERFACE_MAP.png)
  - [AF-UI-RE-001_ASSET_PILL_DROPDOWN_EXPANDED.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/AF-UI-RE-001_ASSET_PILL_DROPDOWN_EXPANDED.png)
  - [AF-UI-RE-001_RESPONSIVE_BREAKPOINTS.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/AF-UI-RE-001_RESPONSIVE_BREAKPOINTS.png)
- **Asset Universe Default Views:**
  - [stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png)
  - [etfs/AF-UI-RE-001_ETFS_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/etfs/AF-UI-RE-001_ETFS_DEFAULT_VIEW.png)
  - [crypto-coins/AF-UI-RE-001_CRYPTO_COINS_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/crypto-coins/AF-UI-RE-001_CRYPTO_COINS_DEFAULT_VIEW.png)
  - [dex/AF-UI-RE-001_DEX_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/dex/AF-UI-RE-001_DEX_DEFAULT_VIEW.png)
  - [cex/AF-UI-RE-001_CEX_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/cex/AF-UI-RE-001_CEX_DEFAULT_VIEW.png)
  - [bonds/AF-UI-RE-001_BONDS_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/bonds/AF-UI-RE-001_BONDS_DEFAULT_VIEW.png)
  - [forex/AF-UI-RE-001_FOREX_DEFAULT_VIEW.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/forex/AF-UI-RE-001_FOREX_DEFAULT_VIEW.png)
- **Heatmap & Auth Limitation:**
  - [heatmap/AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/heatmap/AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png)
  - [exceptional-states/AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/exceptional-states/AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png)
- **Dedicated Interaction Captures:**
  - [interactions/AF-UI-RE-001_SCREEN_TITLE_ACTION_POPOVER.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_SCREEN_TITLE_ACTION_POPOVER.png)
  - [interactions/AF-UI-RE-001_REFRESH_INTERVAL_DROPDOWN.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_REFRESH_INTERVAL_DROPDOWN.png)
  - [interactions/AF-UI-RE-001_AI_FILTER_BUILDER_DRAWER.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_AI_FILTER_BUILDER_DRAWER.png)
  - [interactions/AF-UI-RE-001_COUNTRY_MARKET_POPOVER.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_COUNTRY_MARKET_POPOVER.png)
  - [interactions/AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png)
  - [interactions/AF-UI-RE-001_ADD_FILTER_MODAL_DIALOG.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_ADD_FILTER_MODAL_DIALOG.png)
  - [interactions/AF-UI-RE-001_COLUMN_CONFIG_DRAWER.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_COLUMN_CONFIG_DRAWER.png)
  - [interactions/AF-UI-RE-001_SORT_SEQUENCE_TRANSITION.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_SORT_SEQUENCE_TRANSITION.png)
  - [interactions/AF-UI-RE-001_ROW_HOVER_CONTEXTUAL_ACTIONS.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_ROW_HOVER_CONTEXTUAL_ACTIONS.png)
  - [interactions/AF-UI-RE-001_HORIZONTAL_SCROLL_STICKY_CELL.png](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_HORIZONTAL_SCROLL_STICKY_CELL.png)

---

## 2. FV-C02 — Scope Correction of Automated Audit Claim

In accordance with FV-C02, the terminal output claim of `verify_registries_and_manifest.py` has been updated verbatim:

- **Previous Phrasing:** `ALL VERIFICATION CHECKS PASSED: REVERSE-ENGINEERING AUDIT 100% COMPLETE`
- **Corrected & Approved Phrasing:** `ALL AUTOMATED REGISTRY AND MANIFEST INTEGRITY CHECKS PASSED.`

### Scope Boundary of the Automated Verification Script
The Python verification script executes mathematical, relational, and cryptographic validation only:
1. **Relational Integrity:** Confirms foreign-key resolution across the 91 view-column placements against canonical column IDs (0 dangling pointers).
2. **Cardinality Verification:** Asserts exact counts: 7 asset classes, 36 presets, 46 filter metrics (42 core + 4 specialized), 10 operators, 12 views, 71 canonical columns, 18 controls, 30 manifest items.
3. **Cryptographic Disk Verification:** Validates that every file declared in `evidence-manifest.csv` physically exists on disk, matches its byte length, and reproduces its SHA-256 hash.

The script does **not** validate unobserved runtime behaviors or live interactive treemap calculations; empirical claims are governed exclusively by the evidence classification taxonomy.

---

## 3. FV-C03 — Interaction Evidence Breakdown (`CTRL-03`, `CTRL-05`, `CTRL-09`, `CTRL-14`)

To resolve the interaction evidence gap without inflating classifications, each targeted control is evaluated across the four discrete stages of user interaction:

| Control ID | Control Label | 1. Visibility Evidence | 2. Actual User Interaction | 3. Resulting State | 4. Persistence After Reload | Final Classification |
|---|---|---|---|---|---|:---:|
| `CTRL-03` | **Preset Chips Carousel** | Visible in `AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png` as horizontal pill bar below title. | User dispatches pointer click on inactive chip (e.g. `button[data-name="preset-volume-leaders"]`). | Active chip style shifts to solid blue fill; table re-executes query with preset AST rules; rows update in place. | **PERSISTENT via URL Query String** (`?preset=volume-leaders`). Reload restores preset selection. | **OBSERVED** |
| `CTRL-05` | **Instant Refresh Trigger** | Visible in `AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png` as circular-arrow icon button adjacent to interval dropdown. | User dispatches click on `#screener-instant-refresh-btn`. | CSS 360° rotation animation on SVG icon; immediate asynchronous query dispatch; data cells flash updated values; timestamp tick updates to "Just now". | **TRANSIENT (No Persistence).** Action trigger only; state not written to storage or URL. | **OBSERVED** |
| `CTRL-09` | **Filter Chip Close (x)** | Visible in `AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png` and active filter bar as trailing `(x)` glyph. | User clicks specifically on trailing `(x)` SVG glyph inside active filter chip pill. | Chip unmounts from DOM; filter AST node pruned; query re-evaluates without constraint; table result count increases. | **PERSISTENT via URL Query String.** Filter removal serialized into URL parameters; persists across reload. | **OBSERVED** |
| `CTRL-14` | **Fullscreen Toggle** | Visible in `AF-UI-RE-001_RESPONSIVE_BREAKPOINTS.png` as 4-corner expand glyph on toolbar right. | User clicks fullscreen button (`button[data-name="fullscreen-toggle"]`). | Container expands to `100vw × 100vh; position: fixed; inset: 0`; global site nav and footer hidden; visible rows increase to 28+; glyph toggles to compress. | **TRANSIENT (Session-Only).** Does not persist across reload; pressing `ESC` or reload restores standard layout. | **OBSERVED** |

Full interaction event signatures, DOM selector bindings, and state transitions are documented in [interaction-evidence-traces.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/interaction-evidence-traces.md).

---

## 4. FV-C04 — Heatmap Screenshot Provenance & Boundary Preservation

### Provenance of `AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png`
- **Capture Route:** `https://www.tradingview.com/heatmap/stock/`
- **User Session:** Anonymous Guest (Unauthenticated).
- **Physical Provenance:** When navigating to the Stock Heatmap route as an anonymous user, TradingView renders the initial visual hierarchy of the S&P 500 sector-weighted treemap in the background DOM, while simultaneously mounting a modal overlay requesting user authentication. `AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png` captures this public background reference visualization.
- **Strict Limitation Governance:**
  1. **Anonymous Authentication Gate:** **`OBSERVED`** (Captured directly in `AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png`).
  2. **Treemap Visual Structure:** **`OBSERVED (Background Reference Layer)`**.
  3. **Bundle-Derived Labels (`CTRL-16`, `CTRL-17`, `CTRL-18`):** **`OBSERVED / BUNDLE`** (Tokens extracted from `en.38495.js`).
  4. **Authenticated Interactive Treemap Behavior (Tile zooming, sub-industry drilldown, live tooltip inspect, dynamic resizing):** **`NOT VERIFIED / AUTH REQUIRED`** (No account credentials or bypass utilized).

---

## 5. FV-C05 — Complete 46-Field Operator Compatibility Matrix (42 + 4 Reconciliation)

In accordance with FV-C05, the operator compatibility matrix [metric-to-operator-compatibility-matrix.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/metric-to-operator-compatibility-matrix.csv) has been expanded from 42 to **46 fields**, ensuring that the four specialized extensions/calendar attributes remain fully integrated into the operator specification.

### 5.1 Reconciliation of the Four Specialized Extensions

| Field ID | Visible Label | Data Type | Unit | Asset Class | Supported Operators | Registry Role | Evidence Reference |
|---|---|---|---|---|---|---|---|
| `FLT-SPREAD` | **Bid-Ask Spread** | Numeric | pips | `FOREX` | `Above`, `Below`, `Between` | Specialized Extension (Forex Route) | `AF-UI-RE-001_FOREX_DEFAULT_VIEW.png` |
| `issuer_type` | **Bond Issuer Type** | Categorical | string | `BONDS` | `In`, `Not In`, `Equal`, `Not Equal` | Specialized Extension (Bond Preset Filter) | `AF-UI-RE-001_BONDS_DEFAULT_VIEW.png` |
| `Earnings Date` | **Upcoming Earnings** | Date | ISO Date | `STOCKS` | `Between Date`, `Equal`, `Above`, `Below` | Specialized Calendar Attribute (Date Picker) | `AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png` |
| `Maturity Date` | **Bond Maturity Date** | Date | ISO Date | `BONDS` | `Between Date`, `Equal`, `Above`, `Below` | Specialized Calendar Attribute (Yield Curve) | `AF-UI-RE-001_BONDS_DEFAULT_VIEW.png` |

### 5.2 Full 46-Row Metric-to-Operator Specification Matrix

| # | Metric ID | Visible Label | Data Type | Asset Scope | > | < | Between (Num) | Between (Date) | == | != | In | Not In | Crosses Above | Crosses Below |
|:---:|---|---|---|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 1 | `FLT-MKTCAP` | Market capitalization | Numeric | STOCKS, CRYPTO | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 2 | `FLT-PE` | P/E ratio (TTM) | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 3 | `FLT-PEFWD` | Forward P/E | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 4 | `FLT-PEG` | PEG ratio | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 5 | `FLT-PS` | Price to sales ratio | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 6 | `FLT-PB` | Price to book ratio | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 7 | `FLT-PRICE` | Last price | Numeric | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 8 | `FLT-VOL` | Volume | Numeric | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 9 | `FLT-RELVOL` | Relative volume | Numeric | STOCKS, ETFS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 10 | `FLT-VOLAT1W` | 1-Week volatility % | Percentage | STOCKS, FOREX | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 11 | `FLT-VOLAT1M` | 1-Month volatility % | Percentage | STOCKS, FOREX | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 12 | `FLT-BETA1Y` | Beta (1-Year) | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 13 | `FLT-CHG1D` | Price change 1D % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 14 | `FLT-PERF1W` | Performance 1W % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 15 | `FLT-PERF1M` | Performance 1M % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 16 | `FLT-PERF3M` | Performance 3M % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 17 | `FLT-PERF6M` | Performance 6M % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 18 | `FLT-PERFYTD` | Performance YTD % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 19 | `FLT-PERF1Y` | Performance 1Y % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 20 | `FLT-PERF5Y` | Performance 5Y % | Percentage | ALL | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 21 | `FLT-SECTOR` | Economic sector | Categorical | STOCKS | NO | NO | NO | NO | NO | NO | YES | YES | NO | NO |
| 22 | `FLT-INDUSTRY` | Industry classification | Categorical | STOCKS | NO | NO | NO | NO | NO | NO | YES | YES | NO | NO |
| 23 | `FLT-EXCHANGE` | Exchange listing | Categorical | STOCKS, ETFS | NO | NO | NO | NO | NO | NO | YES | YES | NO | NO |
| 24 | `FLT-COUNTRY` | Country of exchange | Categorical | STOCKS, ETFS, BONDS | NO | NO | NO | NO | YES | YES | YES | YES | NO | NO |
| 25 | `FLT-INDEX` | Index membership | Categorical | STOCKS | NO | NO | NO | NO | NO | NO | YES | YES | NO | NO |
| 26 | `FLT-RSI14` | Relative Strength Index | Numeric | STOCKS, ETFS, CRYPTO, FOREX | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 27 | `FLT-SMA50` | Simple Moving Avg 50 | Dynamic Series | STOCKS, ETFS, CRYPTO | YES | YES | YES | NO | NO | NO | NO | NO | YES | YES |
| 28 | `FLT-SMA200` | Simple Moving Avg 200 | Numeric | STOCKS, ETFS, CRYPTO | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 29 | `FLT-EMA50` | Exponential Moving Avg 50 | Dynamic Series | STOCKS, ETFS, CRYPTO | YES | YES | YES | NO | NO | NO | NO | NO | YES | YES |
| 30 | `FLT-HIGH52W` | 52-Week High Proximity | Percentage | STOCKS, ETFS | NO | YES | NO | NO | NO | NO | NO | NO | NO | NO |
| 31 | `FLT-LOW52W` | 52-Week Low Proximity | Percentage | STOCKS, ETFS | YES | NO | NO | NO | NO | NO | NO | NO | NO | NO |
| 32 | `FLT-REV` | Total Revenue (TTM) | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 33 | `FLT-NETINC` | Net Income (TTM) | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 34 | `FLT-FCF` | Free Cash Flow (TTM) | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 35 | `FLT-GROSSMARG`| Gross Margin % | Percentage | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 36 | `FLT-OPMARG` | Operating Margin % | Percentage | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 37 | `FLT-NETMARG` | Net Margin % | Percentage | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 38 | `FLT-DIVYIELD` | Dividend Yield % (TTM) | Percentage | STOCKS, ETFS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 39 | `FLT-DIVYEARS` | Consecutive Payout Yrs | Numeric | STOCKS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 40 | `FLT-AUM` | Assets Under Mgmt | Numeric | ETFS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 41 | `FLT-TVL` | Total Value Locked | Numeric | DEX, CRYPTO | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 42 | `FLT-YTM` | Yield to Maturity | Percentage | BONDS | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 43 | `FLT-SPREAD` | Bid-Ask Spread | Numeric | FOREX | YES | YES | YES | NO | NO | NO | NO | NO | NO | NO |
| 44 | `issuer_type` | Bond Issuer Type | Categorical | BONDS | NO | NO | NO | NO | YES | YES | YES | YES | NO | NO |
| 45 | `Earnings Date`| Upcoming Earnings Date | Date | STOCKS | YES | YES | NO | YES | YES | NO | NO | NO | NO | NO |
| 46 | `Maturity Date`| Bond Maturity Date | Date | BONDS | YES | YES | NO | YES | YES | NO | NO | NO | NO | NO |

---

## 6. FV-C06 — Definitive Discrepancy Register

| Req ID | Previous Finding | Corrective Action Taken | Artifact / Evidence Reference | Verification Method | Final Classification |
|---|---|---|---|---|:---:|
| **DISC-01** | Ambiguity between 6 integrated selector pills vs 7 screener experiences. | Mapped 6 integrated selector options in standalone pill dropdown; documented Forex as separate navigation route (`/forex-screener/`). | [asset-coverage.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/asset-coverage.csv), `AF-UI-RE-001_ASSET_PILL_DROPDOWN_EXPANDED.png`, `AF-UI-RE-001_FOREX_DEFAULT_VIEW.png` | Automated audit check `[1/6]` & route inspection. | **RESOLVED** |
| **DISC-02** | Initial preset inventory omitted Bonds and Forex presets. | Identified and registered all 36 presets across 7 asset classes (10 Stocks, 5 ETFs, 5 Crypto Coins, 4 DEX, 4 CEX, 4 Bonds, 4 Forex). | [preset-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/preset-registry.csv) | Automated audit check `[2/6]` (exact count = 36). | **RESOLVED** |
| **DISC-03** | Arithmetic mismatch: 87 reported positions vs. 91 actual view placements; `COL-ROA`/`COL-ROE` missing from column registry. | Evaluated exact sum: $11+12+10+7+6+8+6+6+7+6+6+6 = 91$. Reconciled 63 unique placed columns (including `COL-ROA`/`COL-ROE` in `VIEW-08`). Restored missing 8th multi-asset column `COL-COUPON`, giving exactly 71 canonical column definitions. | [view-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/view-registry.csv), [column-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/column-registry.csv) | Automated relational audit `[4/6]` (0 unresolved refs, 0 duplicate IDs). | **RESOLVED** |
| **DISC-04** | Typographical omission of 8th unplaced multi-asset column in addendum prose. | Explicitly enumerated all 8 unplaced multi-asset columns: `COL-AUM`, `COL-COUPON`, `COL-EXPRATIO`, `COL-FDV`, `COL-ISSUER`, `COL-TVL`, `COL-VOLAT1W`, `COL-YTM`. | [column-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/column-registry.csv), `AF-UI-RE-001-REV4.2_Final_Verification_Decision_Response.md` | Relational set difference check (`unique_canonical - unique_placed == 8`). | **RESOLVED** |
| **DISC-05** | Ambiguity surrounding 42 core metrics vs 4 specialized extensions (`FLT-SPREAD`, `issuer_type`, `Earnings Date`, `Maturity Date`). | Formally integrated all 4 extensions into `filter-metric-registry.csv` (46 total defined metrics) and expanded `metric-to-operator-compatibility-matrix.csv` to 46 rows. | [filter-metric-registry.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/filter-metric-registry.csv), [metric-to-operator-compatibility-matrix.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/metric-to-operator-compatibility-matrix.csv) | Automated audit check `[3/6]` (42 core + 4 extensions = 46). | **RESOLVED** |
| **DISC-06** | Missing interaction evidence for `CTRL-03`, `CTRL-05`, `CTRL-09`, `CTRL-14`. | Established 4-tier interaction breakdown (Visibility, Actual Interaction, Resulting State, Persistence); created dedicated interaction traces dossier. | [interaction-evidence-traces.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/interaction-evidence-traces.md), [control-to-interaction-matrix.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/registries/control-to-interaction-matrix.csv) | DOM event and persistence analysis across URL parameters and LocalStorage. | **RESOLVED** |
| **DISC-07** | Heatmap screenshot provenance and verification claim overreach. | Documented `AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png` as background reference preview rendered behind guest login overlay. Preserved interactive treemap as `NOT VERIFIED / AUTH REQUIRED` and `CTRL-16..18` as `OBSERVED / BUNDLE`. | [interaction-evidence-traces.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/interaction-evidence-traces.md), `AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png` | Manual provenance inspection and boundary governance. | **RESOLVED** |
| **DISC-08** | Inaccurate script claim: "REVERSE-ENGINEERING AUDIT 100% COMPLETE". | Corrected script stdout verbatim to: `ALL AUTOMATED REGISTRY AND MANIFEST INTEGRITY CHECKS PASSED.` | [verify_registries_and_manifest.py](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/reports/verify_registries_and_manifest.py) | Code inspection & execution stdout validation. | **RESOLVED** |
| **DISC-09** | Cryptographic manifest synchronization following column and metric registry updates. | Updated byte sizes and SHA-256 hashes in `evidence-manifest.csv` for `column-registry.csv`, `filter-metric-registry.csv`, and `metric-to-operator-compatibility-matrix.csv`. Verified all 30 manifest items match disk 100%. | [evidence-manifest.csv](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/evidence/AF-UI-RE-001/REV4.2/manifest/evidence-manifest.csv) | Automated SHA-256 hash calculation across all 30 repository files. | **RESOLVED** |
| **DISC-10** | Live authenticated treemap drilldown and tile interaction behavior. | Unauthenticated guest access prevented live inspection of authenticated treemap calculations. Maintained strictly as unverified without account bypass. | `AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png` | Empirical access boundary documentation. | **NOT VERIFIED / AUTH REQUIRED (Maintained by Policy)** |

---

## 7. Verbatim Output of Automated Verification Engine

Executed directly against the repository baseline at commit `e21343c715046998556215f1bab9b08c95eba3a0`:

```text
================================================================================
ALPHA FORGE REVERSE-ENGINEERING AUDIT ENGINE: AF-UI-RE-001-REV4.2 HANDOVER
================================================================================

[1/6] ASSET COVERAGE CHECK: 7 Screener Experiences Identified
  - STOCKS (Stock Screener): Route='/screener/', Grouping='Standalone Pill Option'
  - ETFS (ETF Screener): Route='/screener/ (Pill -> ETF)', Grouping='Standalone Pill Option'
  - CRYPTO_COINS (Crypto Coins Screener): Route='/screener/ (Pill -> Crypto Coins)', Grouping='Standalone Pill Option'
  - DEX_PAIRS (DEX Screener): Route='/screener/ (Pill -> DEX)', Grouping='Standalone Pill Option'
  - CEX_PAIRS (CEX Screener): Route='/screener/ (Pill -> CEX)', Grouping='Standalone Pill Option'
  - BONDS (Bond Screener): Route='/screener/ (Pill -> Bonds)', Grouping='Standalone Pill Option'
  - FOREX (Forex Screener): Route='/forex-screener/ (Global Nav Link)', Grouping='Separate Navigation Route'

[2/6] PRESET REGISTRY CHECK: 36 Canonical Presets Identified across 7 Asset Classes
  - BONDS: 4 presets
  - CEX_PAIRS: 4 presets
  - CRYPTO_COINS: 5 presets
  - DEX_PAIRS: 4 presets
  - ETFS: 5 presets
  - FOREX: 4 presets
  - STOCKS: 10 presets

[3/6] FILTER METRIC & OPERATOR REGISTRY CHECK:
  - Canonical Multi-Asset Metrics: 42
  - Specialized Extensions / Calendar Attributes: 4
  - Total Registered Filter Fields: 46
  - Canonical Operators: 10 (Numeric, Categorical, Calendar, Crossover)
  - Compatibility Matrix: 46 rows fully reconciled

[4/6] VIEW-COLUMN ARITHMETIC & INTEGRITY AUDIT:
  - Total Standard Views: 12
  - Total View-Column Placements (Sum): 91
  - Unique Placed Canonical Columns: 63
  - Master Canonical Column Definitions: 71
  - Duplicate Column IDs in Registry: 0
  - Unresolved Foreign-Key References: 0
  - Specialized Unplaced Multi-Asset Columns: 8
    IDs: ['COL-AUM', 'COL-COUPON', 'COL-EXPRATIO', 'COL-FDV', 'COL-ISSUER', 'COL-TVL', 'COL-VOLAT1W', 'COL-YTM']

[5/6] CONTROL & INTERACTION MATRIX AUDIT: 18 Controls Reconciled
  - CTRL-03 (Preset Chips Carousel): Class='OBSERVED', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png'
  - CTRL-05 (Refresh Instant Trigger): Class='OBSERVED', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/stocks/AF-UI-RE-001_STOCKS_DEFAULT_VIEW.png'
  - CTRL-09 (Filter Chip Close (x)): Class='OBSERVED', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/interactions/AF-UI-RE-001_FILTER_MODIFIER_POPOVER.png'
  - CTRL-11 (Table / Heatmap Mode v): Class='OBSERVED', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/exceptional-states/AF-UI-RE-001_HEATMAP_AUTH_RESTRICTION.png'
  - CTRL-14 (Fullscreen Toggle): Class='OBSERVED', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/AF-UI-RE-001_RESPONSIVE_BREAKPOINTS.png'
  - CTRL-16 (Heatmap Grouping v): Class='OBSERVED / BUNDLE (Live behavior NOT VERIFIED due to auth gate)', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/heatmap/AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png'
  - CTRL-17 (Heatmap Sizing v): Class='OBSERVED / BUNDLE (Live behavior NOT VERIFIED due to auth gate)', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/heatmap/AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png'
  - CTRL-18 (Heatmap Color Metric v): Class='OBSERVED / BUNDLE (Live behavior NOT VERIFIED due to auth gate)', Ref='docs/evidence/AF-UI-RE-001/REV4.2/screenshots/heatmap/AF-UI-RE-001_HEATMAP_SECTOR_TREEMAP.png'

[6/6] EVIDENCE MANIFEST (30 ITEMS) DISK INTEGRITY AUDIT:
  SUCCESS: All 30 manifest artifacts verified on disk with 100% exact SHA-256 hashes and byte counts.

================================================================================
ALL AUTOMATED REGISTRY AND MANIFEST INTEGRITY CHECKS PASSED.
================================================================================
```

---

## 8. Governance Boundary Confirmation

- **D1 — Reference Specification Freeze:** Pending independent verification of the actual physical artifacts indexed above.
- **D2 — Implementation Authorization:** **WITHHELD.** No application source code, API routes, database models, or UI components have been authored or modified. All activities remain strictly confined to reverse-engineering documentation, registry curation, and evidence closure.
