# AF-EXT-006: Proposed Provider Registry Specification

**Programme:** AF-EXT-PROVIDERS-001  
**Status:** RESEARCH ONLY

## Registry Schema (Conceptual)

| Field | Type | Description |
|---|---|---|
| `providerId` | string | Unique immutable identifier (e.g., `prov-binance`) |
| `name` | string | Display name |
| `category` | enum | `market_data` \| `macro` \| `signal_provider` \| `community_channel` |
| `assetClasses` | string[] | Supported asset classes (`crypto`, `fx`, `equities`, `commodities`, `macro`) |
| `channels` | string[] | `rest`, `websocket`, `webhook`, `telegram`, `discord`, `email`, `rss`, `csv` |
| `authType` | enum | `none`, `api_key`, `hmac_sha256`, `oauth2`, `bot_token` |
| `entitlementTier` | string | `free`, `paid`, `enterprise`, `unknown` |
| `licensingStatus` | enum | `approved_research`, `approved_commercial`, `pending_legal`, `blocked` |
| `operationalHealth` | enum | `healthy`, `degraded`, `offline`, `suspended` |
| `trustScore` | number | Independently measured reliability/evidence score (0–100) |
