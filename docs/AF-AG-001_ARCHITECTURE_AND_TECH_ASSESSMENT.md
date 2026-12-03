# AF-AG-001 — Architecture & Comparative Technical Assessment

**Reference:** AF-AG-001  
**Version:** 1.0  
**Status:** Gate 1 Baseline  
**Scope:** `RESEARCH_ONLY` (`execution_authorization: NOT_AUTHORIZED`)

---

## 1. Existing AlphaForge Integration Map (Section 8)

| Existing Component | Location | Integration Boundary |
|---|---|---|
| `/v1/signals/generate` | `backend/routes/signals.py` | Preserved as deterministic research signal boundary. |
| `ProspectiveWireListener` | `backend/services/prospective_wire_listener.py` | Wrapped behind Model Gateway (`AF-AG-001C`) as Qwen inference provider; fails closed to `MALFORMED`. |
| `quant_feature_contract.py` | `backend/services/quant_feature_contract.py` | Canonical feature & funding publication-delay (`FUNDING_PUBLICATION_DELAY_SECONDS`) source of truth. |
| `feature_pipeline.py` | `backend/simulation/data/feature_pipeline.py` | Simulation feature pipeline; kept separate from live `/v1/signals/generate` contract unless explicitly reconciled. |
| `NarrativeSupervisoryFilter` & Risk Engine | `backend/services/narrative_supervisory_filter.py`, `backend/services/risk_manager.py` | Authoritative deterministic supervisory & risk enforcement; agents cannot override. |
| Hardening tests | `backend/tests/test_signals_hardening.py` | Preserved and extended; 16/16 baseline passing. |

---

## 2. Comparative Technical Assessment (Section 9)

### 2.1 Workflow Engine
- **Options:** Temporal, LangGraph, Controlled Custom State Machine.
- **Decision:** **Controlled Custom State Machine** (`backend/agentic/orchestrator.py`) persisted via repository interface (in-memory/PostgreSQL).
- **Rationale:** Zero new cluster infrastructure (unlike Temporal), deterministic state transitions, explicit retry/timeout/dedup/escalation semantics, full auditability, and no framework lock-in (unlike LangGraph).

### 2.2 Event Infrastructure
- **Options:** Redis Streams, RabbitMQ, Kafka.
- **Decision:** **In-process async EventBus with Redis Streams adapter** (`redis[asyncio]==5.0.1` already in `backend/requirements.txt`).
- **Rationale:** Reuses existing Redis dependency; avoids Kafka/ZooKeeper operational overhead until throughput requires it.

### 2.3 Primary, Time-Series & Vector Storage
- **Decision:** **PostgreSQL** (primary + TimescaleDB/pgvector-ready) with repository abstraction so unit/integration tests run deterministically in-memory without external DBs.

### 2.4 Model Gateway
- **Options:** LiteLLM, Controlled Internal Abstraction.
- **Decision:** **Controlled Internal Model Gateway** (`backend/agentic/gateway.py`) with provider adapters (Qwen/Colab via `ProspectiveWireListener`, OpenAI/Anthropic/Mock).
- **Rationale:** Strict tool-permission enforcement, schema validation, token/cost tracking, and fail-closed behavior without external proxy dependencies.

### 2.5 Observability
- **Decision:** **OpenTelemetry + Prometheus** (`opentelemetry-api`, `prometheus-client` already in `backend/requirements.txt`) + structured `AuditRecord` & `WorkflowEvent` logs.

---

## 3. Eight-Layer Logical Architecture

1. **Layer 1 — Human Governance & Experience:** Research operations API/UI hooks, approval & escalation gates.
2. **Layer 2 — Orchestration & Control:** `ChiefOrchestrator`, workflow state machine, scheduled/event triggers, dedup, retries.
3. **Layer 3 — Specialist Agent Runtime:** Quant, Macro, Adversarial, Risk, Research Investigator agents.
4. **Layer 4 — Quantitative & Deterministic Services:** `/v1/signals/generate`, `quant_feature_contract`, `NarrativeSupervisoryFilter`, `RiskManager`.
5. **Layer 5 — Evidence & Reconciliation:** `EvidenceRegistry`, provenance, PIT validation, contradiction detection.
6. **Layer 6 — Memory & Knowledge:** `EpisodicJournal`, `StructuredKnowledgeStore` (human-gated promotion), PIT-isolated retrieval.
7. **Layer 7 — Data & Event Infrastructure:** Multi-asset adapters, `EventBus`, `TaskQueue`.
8. **Layer 8 — Model & Platform Infrastructure:** `ModelGateway`, provider health/fallbacks, secrets redaction, audit logging.
