# AF-EXT-007: Canonical Event & Signal Contract

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

> [!IMPORTANT]
> Market-data observations and trading-signal events MUST remain distinct event types.

## Canonical Signal Envelope

```json
{
  "eventId": "uuid-v4",
  "eventType": "EXTERNAL_SIGNAL",
  "providerId": "prov-tradingview",
  "providerSignalId": "ext-12345",
  "assetSymbol": "BTCUSDT",
  "assetClass": "crypto",
  "venue": "BINANCE",
  "direction": "LONG",
  "entry": { "type": "MARKET", "price": 94500.0 },
  "stopLoss": 92000.0,
  "takeProfits": [97500.0, 100000.0],
  "timeframe": "4h",
  "generatedAt": "2026-11-25T14:00:00Z",
  "receivedAt": "2026-11-25T14:00:01Z",
  "expiresAt": "2026-11-25T18:00:00Z",
  "strategyId": "RSI_Divergence",
  "sourceRef": "https://...",
  "rawPayloadHash": "sha256:...",
  "validationStatus": "VALIDATED",
  "licensingStatus": "PENDING_LEGAL",
  "publicationStatus": "REJECTED"
}
```

## Supervisory Lifecycle
`RECEIVED` → `VALIDATED` → `EVALUATED` → `APPROVED_FOR_PUBLICATION` | `REJECTED` | `EXPIRED`
