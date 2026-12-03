# AF-EXT-008: External Ingestion Architecture Blueprint

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

## 7-Layer Supervised Pipeline

```mermaid
flowchart LR
    L1["Layer 1: Provider Connectors (REST/WS/Webhook/Bot)"] --> L3["Layer 3: Ingestion Gateway"]
    L2["Layer 2: Provider Registry"] --> L3
    L3 --> L4["Layer 4: Canonical Normalization"]
    L4 --> L5["Layer 5: Intelligence Evaluation"]
    L5 --> L6["Layer 6: Evidence & Performance Journal"]
    L6 --> L7["Layer 7: Supervisory Governance"]
```

1. **Provider Connectors**: Isolated adapters per channel (REST, WebSocket, Webhook, Telegram, Discord, Email, RSS, CSV).
2. **Provider Registry**: Stores identity, auth, entitlements, licensing status, and health.
3. **Ingestion Gateway**: Auth, rate limiting, schema validation, deduplication, timestamp validation, error isolation.
4. **Canonical Normalization**: Maps heterogeneous payloads to `AF-EXT-007` while preserving raw payload hashes.
5. **Intelligence Evaluation**: Quant, macro, adversarial, risk, and reputation checks.
6. **Evidence & Performance Journal**: Immutable audit trail of raw evidence, outcomes, and scorecards.
7. **Supervisory Governance**: Separates publication approval from any future execution authorization.
