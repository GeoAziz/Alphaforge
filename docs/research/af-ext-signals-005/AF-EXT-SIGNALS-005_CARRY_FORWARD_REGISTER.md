# AF-EXT-SIGNALS-005 — Carry-Forward Blocker Resolution Register

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** DESIGN & SPECIFICATION ONLY — IMPLEMENTATION NOT AUTHORIZED  
**Purpose:** Track all open Gate 002 & Gate 005 implementation-readiness blockers to closure prior to implementation authorization.

---

## 1. Gate 005 Section 8 Implementation-Readiness Blockers

| ID | Blocker | Owner | Required Evidence | Status |
|---|---|---|---|---|
| `CF-01` | Retry/backoff timings & dead-letter SLA thresholds | Architecture / Operations | Documented retry policy, max attempts, & DLQ escalation SLA | `OPEN` |
| `CF-02` | Jurisdiction-specific legal-hold & retention periods | Legal / Privacy | Retention schedule & legal-hold override rules per jurisdiction | `OPEN` |
| `CF-03` | Broker-specific idempotency & reconciliation capabilities | Execution Engineering | Endpoint-verified `clientOrderId` & order-query capability matrix | `OPEN` |
| `CF-04` | Runtime consumer registration & `requiredConsumersVersion` registry | Architecture / Backend | Versioned consumer manifest & registration contract | `OPEN` |

---

## 2. Gate 002 Carry-Forward Governance Items

| ID | Item | Owner | Required Evidence | Status |
|---|---|---|---|---|
| `CF-05` | Quantitative approval thresholds & sample-size rationale | Quant & Risk | Power analysis, OOS & regime-coverage validation | `OPEN` |
| `CF-06` | Reference-price stale (`5s` provisional), spread & outlier thresholds | Quant & Risk | Venue divergence & liquidity calibration study | `OPEN` |
| `CF-07` | Dataset-level & exchange commercial rights (P0/P1) | Legal / Compliance | Written ToS/MSA clearance per use case | `IN_REVIEW` |
| `CF-08` | Unverified ready-made signal providers (EntryPips, AlgoBot, etc.) | Research | Official API docs & verifiable track record or retirement | `BLOCKED` |

---

**Next Gate:** Close `CF-01` – `CF-04` (and applicable `CF-05` – `CF-07`) before submitting the **Implementation Authorization Request**.
