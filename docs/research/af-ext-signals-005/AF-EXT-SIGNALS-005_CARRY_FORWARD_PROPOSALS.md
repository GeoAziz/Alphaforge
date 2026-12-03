# AF-EXT-SIGNALS-005 — Carry-Forward Blocker Closure Proposals (`CF-01` – `CF-04`)

**Programme:** AlphaForge Institutional Intelligence Platform  
**Status:** PROPOSAL FOR OWNER SIGN-OFF — IMPLEMENTATION NOT AUTHORIZED  
**Note:** All numeric parameters below are **proposed defaults pending accountable owner ratification**, not inferred production commitments.

---

## 1. `CF-01` — Retry/Backoff & Dead-Letter SLA (Owner: Architecture / Operations)

- **Proposed Retry Policy:** Exponential backoff with jitter (`base: 1s`, `factor: 2x`, `maxDelay: 60s`, `maxAttempts: 5` per consumer).
- **Dead-Letter Queue (DLQ):** After 5 failed attempts, route to `governance_dlq` with `governanceEventId`, `aggregateId`, `aggregateVersion`, and last error.
- **Proposed DLQ Escalation SLA:** Alert Operations within `5 minutes` for `SIGNAL_WITHDRAWN` / `EXECUTION_REVOKED` DLQ entries; `1 hour` for non-execution events.

---

## 2. `CF-02` — Legal-Hold & Retention Schedule Template (Owner: Legal / Privacy)

- **Proposed Retention Matrix (Pending Legal Ratification):**
  - *Raw Vendor Payloads:* `0–30 days` or per vendor MSA; purged immediately upon `LICENSING_REVOKED` unless under active `LEGAL_HOLD`.
  - *Immutable Audit & Deletion Evidence (`DELETION_AUDIT_EVENT`):* Retained for `7 years` (or statutory minimum) containing **only** legally permitted metadata.
  - *Legal-Hold Override:* Active `LEGAL_HOLD` suspends automated purge and records `DELETION_EXCEPTION_RECORDED`.

---

## 3. `CF-03` — Broker Idempotency & Reconciliation Matrix (Owner: Execution Engineering)

| Venue / Broker | `clientOrderId` Idempotency | Order-Query Endpoint | Reconciliation Fallback | Status |
|---|---|---|---|---|
| **Binance Spot/Futures** | `newClientOrderId` (verified in docs) | `GET /api/v3/order` | Query by `origClientOrderId` before any retry | `PENDING_OWNER_VERIFY` |
| **Kraken** | `cl_ord_id` (verified in docs) | `POST /0/private/QueryOrders` | Query by `cl_ord_id` | `PENDING_OWNER_VERIFY` |
| **OANDA** | `clientExtensions.id` (verified in docs) | `GET /v3/accounts/{id}/orders/{spec}` | Fail-closed + manual reconciliation | `PENDING_OWNER_VERIFY` |

---

## 4. `CF-04` — Runtime Consumer Registration (`requiredConsumersVersion: "1.0.0"`) (Owner: Architecture / Backend)

```json
{
  "requiredConsumersVersion": "1.0.0",
  "consumers": [
    { "consumerId": "pub-service", "events": ["SIGNAL_WITHDRAWN", "SIGNAL_EXPIRED"], "critical": true },
    { "consumerId": "exec-auth-service", "events": ["SIGNAL_WITHDRAWN", "EXECUTION_REVOKED", "LICENSING_REVOKED"], "critical": true },
    { "consumerId": "signal-journal", "events": ["*"], "critical": true }
  ]
}
```
