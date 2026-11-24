# AF-TS-001 — Outstanding Discrepancy & Gap Register

**Audit Date:** 2026-11-23  
**Status:** Active Research Tracking  
**Review Decision:** CONTROLLED RESEARCH ONLY

---

## 1. Discrepancy Register

| Defect ID | Severity | Category | Component | Finding & Risk Description | Current Mitigation / Disposition |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DISC-TS-001** | Medium | Execution | `paper_trading.py` | Slippage is calculated via linear basis points (`0.1%`) rather than orderbook-depth square root impact $\Delta P \propto \sqrt{\frac{Q}{V}}$. | Acceptable for Phase 2 research; must be upgraded to L2 depth model before Gate 3 live trading. |
| **DISC-TS-002** | Medium | ML Model | `ml_signal_engine_complete.py` | LightGBM and RandomForest classifier weights are uncalibrated and untrusted. | Formally classified as untrusted heuristics. Rule-based indicator signals and AIL-001 deterministic extractions govern qualification. |
| **DISC-TS-003** | Low | Indicator | `indicators.py` | Stochastic oscillator uses simplified %K without full %D moving average smoothing. | Documented in mathematical contract; not used as an authoritative trigger in core qualification. |
| **DISC-TS-004** | Low | Compliance | `enforcement_gates.py` | Age check (Check 6) is currently a passthrough pending DOB migration in Supabase users table. | Covered by upstream KYC provider (Gate 1), which validates legal age during government identity verification. |

---

## 2. Review Disposition

All high-severity and critical preflight conditions have been verified. Zero critical blockers exist within the controlled research boundary.
