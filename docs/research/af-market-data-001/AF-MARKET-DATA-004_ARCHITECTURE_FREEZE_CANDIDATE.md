# AF-MARKET-DATA-004 — Architecture Freeze Candidate

**Programme:** AlphaForge Platform Architecture  
**Supersedes:** [AF-MARKET-DATA-003_FINAL_TECHNICAL_ARCHITECTURE_BASELINE.md](file:///home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/docs/research/af-market-data-001/AF-MARKET-DATA-003_FINAL_TECHNICAL_ARCHITECTURE_BASELINE.md)  
**Status:** ARCHITECTURE FREEZE CANDIDATE (FINAL REVIEW)  
**Execution Boundary:** Documentation and architecture review only. No code changes, environment modifications, migrations, or deployment authorized.

---

## 1. Domain Authority Separation

AlphaForge strictly separates three independent authority boundaries:

1. **Market-Data Connectivity (`MarketDataService`):** Ingestion, normalization, caching, entitlements, and snapshot persistence. **No** signal generation or order execution authority.
2. **Research & Signal Generation (`Signals` / `Research`):** Consumes immutable `MarketSnapshotRef`s or live `CanonicalBar`s; emits research artifacts and signal proposals. **No** direct exchange order routing.
3. **Execution Authority (`ExecutionService`):** Independently gated order management and broker/exchange execution; never bypassed by market-data or charting layers.

---

## 2. Immutable `MarketSnapshotRef` & Reproducibility

A hash alone is insufficient without retrievable underlying data:

- **Immutable Snapshot Storage:** Every `MarketSnapshotRef` writes the ordered `CanonicalBar[]` payload to immutable object/columnar storage (Parquet/ClickHouse snapshot partition) keyed by `market_data_snapshot_id`.
- **Deterministic Serialization:** Canonical JSON/Arrow IPC sorted by `(canonical_instrument_id, time_utc_ms)` with fixed-precision numeric formatting and `schema_version: "1.0.0"`.
- **Verification:** `dataset_sha256` is computed over the deterministic byte stream; downstream consumers can fetch `GET /api/v1/market/snapshots/{market_data_snapshot_id}` and re-verify `sha256` before replay or backtest.

---

## 3. Event Identity, Deduplication & Late-Event Corrections

- **Provider Event Identity:** Events are keyed by `(provider_id, canonical_instrument_id, interval, time_utc_ms, provider_event_id | sequence_id)`.
- **Forming vs. Finalized Candles:**
  - While `is_final: false`, newer updates for the same `(time_utc_ms)` overwrite the forming candle only if `sequence_id` / `ingested_at_utc_ms` is monotonically newer.
  - Once `is_final: true`, the candle is **immutable** in the primary series.
- **Auditable Correction Mechanism:** Late events arriving for an already-finalized candle (`is_final: true`) **never** silently mutate historical bars; they emit an append-only `CandleCorrectionEvent` (`original_bar_hash`, `corrected_bar`, `provider_event_id`, `reason`) linked to the audit log.

---

## 4. Dual-Boundary Entitlement Enforcement

- **Provider Licensing Entitlements:** Enforced in `MarketDataService` (e.g., `polygon` SIP vs `alpaca` IEX vs `binance` public_free) based on provisioned vendor contracts.
- **Subscriber Entitlements:** Enforced at **both** the Next.js BFF (session/tier check) and `MarketDataService` (internal signed JWT claims: `tenant_id`, `subscriber_tier`, `allowed_authorities`).
- **Effective Authorization:** `effective_access = intersect(provider_license, subscriber_entitlement)`. Unauthorized requests fail closed (`403 Forbidden`) and never fall back to `internal_sim`.

---

## 5. Segregated Cache Semantics

| Cache Domain | Key Pattern | TTL / Invalidation | Schema Version |
|---|---|---|---|
| **Finalized Candles** | `md:v1:bar:final:{id}:{interval}:{bucket}` | Long (`1h–24h`); invalidated only by `CandleCorrectionEvent` | `v1` |
| **Forming Candle** | `md:v1:bar:forming:{id}:{interval}` | Short (`1–5s`) or bypassed via WS | `v1` |
| **Latest Quote** | `md:v1:quote:{id}` | `1–3s` | `v1` |
| **Provider Health** | `md:v1:health:{provider_id}` | `5s` rolling heartbeat | `v1` |
| **Entitlement Decision** | `md:v1:auth:{tenant_id}:{id}` | `60s`; invalidated on plan/tier change | `v1` |

---

## 6. Mandatory Recovery & REST Reconciliation

1. On WebSocket disconnect, stream state transitions to `reconnecting` (never `healthy`).
2. After WebSocket reconnect succeeds, `MarketDataService` **must** execute REST gap backfill for `[last_final_time_utc_ms .. reconnect_time_utc_ms]`.
3. Only after REST backfill completes with zero sequence gaps does `ws_connection_health` transition back to `connected` and `operational_freshness` return to `realtime`.

---

## 7. Acceptance Criteria & Test Procedures

| Gate | Measurement Boundary | Test Procedure |
|---|---|---|
| **Freshness** | `p95 < 2,000 ms` (`ingested_at_utc_ms - event_time_utc_ms`) | Measure over 10-min `24x7` crypto WS soak test |
| **Failover** | `< 5s` switch + `0` silent splices | Inject primary WS drop; verify `provenance.provider_id` updates & series resets |
| **Reconciliation** | `0` missing bars after disconnect | Kill WS for `30s`, reconnect, assert REST backfill closes gap before `healthy` |
| **Integrity** | `0` `high < low`, `0` non-monotonic bars | Run schema/invariant validator over 10k ingested bars |
| **Snapshot Retrieval** | `100%` byte-exact `dataset_sha256` match | Fetch snapshot by `market_data_snapshot_id`, recompute SHA-256 |
| **Authorization** | `100%` fail-closed (`403`) on unentitled tier | Request `pro_realtime` equity feed with `basic_delayed` JWT at BFF & Python |
