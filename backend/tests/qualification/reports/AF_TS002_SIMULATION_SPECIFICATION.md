# AF-TS-002 — Integrated Trading Signal Research Simulation Specification

**Document Reference:** AF-TS-002-SPEC-001  
**Milestone:** Phase 3 — Integrated Trading Signal Research Simulation  
**Parent Directive:** AF-TS-001 Review Decision  
**Operating Boundary:** Controlled Research Infrastructure Only (Zero Live Funds / Zero Live Exchange Orders)  
**Status:** DRAFT SPECIFICATION AWAITING REVIEW APPROVAL

---

## 1. Simulation Objectives & Scope

AF-TS-002 transitions AlphaForge from **implementation verification (AF-TS-001)** to **empirical trading-system validation**.

The objective is to evaluate whether the integrated trading pipeline can generate statistically robust, risk-controlled trading signals across chronological historical market replay without data leakage, look-ahead bias, or unrealistic execution assumptions.

---

## 2. Nine Core Evaluation Dimensions

| Dimension | Evaluation Metric & Standard | Target Threshold | Validation Methodology |
| :--- | :--- | :--- | :--- |
| **1. Directional Predictive Performance** | Directional Hit Rate (Win/Loss ratio) across 1,000+ trade signals. | $\text{Hit Rate} \ge 52.5\%$ on 1h/4h timeframes. | Chronological historical walk-forward replay. |
| **2. Signal Precision & Recall** | Precision (Profitable signals / Total signals generated) vs Recall (Capturing significant breakouts). | Precision $\ge 55\%$; Recall $\ge 40\%$. | Confusion matrix evaluated against subsequent 24h return vectors. |
| **3. Confidence Calibration** | Brier Score and Expected Calibration Error (ECE) across confidence bins ($0.50$ to $0.95$). | $\text{ECE} \le 0.08$. High confidence ($\ge 0.80$) must yield higher win rates than marginal confidence ($0.50$). | Reliability diagrams & calibration curves. |
| **4. Risk-Adjusted Returns** | Annualized Sharpe Ratio and Sortino Ratio. | $\text{Sharpe} \ge 1.50$, $\text{Sortino} \ge 2.00$ (with downside deviation strictly evaluated). | Daily return distribution against benchmark risk-free rate ($4.0\%$). |
| **5. Maximum Drawdown (MDD)** | Peak-to-trough portfolio equity decline. | $\text{MDD} \le 12.0\%$ under strict 2% trade risk sizing. | Continuous equity curve tracking across flash crashes. |
| **6. Profit Factor** | Gross Profits / Gross Losses. | $\text{Profit Factor} \ge 1.60$. | Double-entry ledger audit including all fees and slippage. |
| **7. Execution Frictions** | Taker fee ($0.075\%$), Maker fee ($0.025\%$), and dynamic L2 slippage impact. | Net returns remain positive after all transaction costs. | Square-root market impact model: $\Delta P \propto \sigma \sqrt{\frac{Q}{V_{24h}}}$. |
| **8. Market-Regime Performance** | Segregated evaluation across: Bull trending, Bear trending, Sideways/Chop, High-volatility crash. | Strategy must maintain non-negative returns in Choppy/Bear regimes. | Dynamic regime classifier tagging each replay bar. |
| **9. Non-AI Baseline Comparison** | Benchmark comparison against Buy-and-Hold and a Simple Moving Average (SMA 50/200) crossover. | Positive alpha ($\alpha > 0$) with significantly lower drawdown than Buy-and-Hold. | Side-by-side equity curve comparison. |

---

## 3. Methodological Safeguards Against Bias

1. **No Look-Ahead Bias:** Indicator calculation at bar $t$ uses strictly data $\le t$. Future prices $t+1 \dots t+k$ are masked until trade fill is timestamped.
2. **No Data Leakage:** Moving average warm-up and normalization scales are computed dynamically in walk-forward expanding windows.
3. **No Survivorship Bias:** Universe includes historical constituents and delisted assets during historical test windows.
4. **Realistic Fill Constraints:**
   - Limit orders fill only if price trades strictly through the limit price ($P_{\text{low}} < P_{\text{limit}}$ for buy).
   - Stop-loss orders execute at the next bar's open price or lower if gapped (gap risk modeling).

---

## 4. Next Step & Review Gate

Upon approval of this specification, the simulation harness will be constructed in `backend/tests/simulation/` using historical OHLCV data from Polygon/Binance archives.
