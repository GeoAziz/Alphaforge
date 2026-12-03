# AF-EXT-009: Provider Security & Reliability Requirements

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

- **Provider Isolation**: Failure or rate-limiting of one connector must never impact other providers.
- **Idempotency**: Deduplicate using `(providerId, providerSignalId, rawPayloadHash)`.
- **Replayability**: Historical events must be replayable through normalization/evaluation without duplicating journal entries.
- **Observability**: Track uptime, ingestion latency, rejected events, malformed payloads, and rate-limit hits per provider.
- **Security**: Per-provider credentials, secret rotation, signed webhook verification (HMAC-SHA256), least-privilege bot scopes.
- **Data Provenance & Reconciliation**: Retain raw payload hash and reconcile external entry prices against independent market-data feeds (e.g., Binance/Kraken/OANDA).
- **Expiration**: Enforce `expiresAt` so stale signals never surface as fresh opportunities.
