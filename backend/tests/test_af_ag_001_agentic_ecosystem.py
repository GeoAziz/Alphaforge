"""
AF-AG-001H: Qualification & Verification Test Suite for the AlphaForge Agentic Ecosystem.
"""

from datetime import datetime, timedelta, timezone
import pytest

from agentic.contracts import (
    AgentRole,
    AgentTask,
    AssetClass,
    CanonicalInstrument,
    EvidenceArtifact,
    ExecutionAuthorization,
    ResearchDirection,
    ResearchHypothesis,
    ResearchStatus,
    ValidationStatus,
    WorkflowStatus,
)
from agentic.evidence import EvidenceRegistry
from agentic.gateway import DeterministicMockProvider, ModelGateway
from agentic.governance import ResearchWorkflowRunner
from agentic.memory import EpisodicJournal, StructuredKnowledgeStore
from agentic.multi_asset import is_market_open, validate_feature_applicability
from agentic.orchestrator import ChiefOrchestrator
from agentic.runtime import BoundedAgentRuntime, ToolPermissionError


def _btc() -> CanonicalInstrument:
    return CanonicalInstrument(
        instrument_id="BTCUSDT",
        asset_class=AssetClass.CRYPTO,
        base_asset="BTC",
        quote_asset="USDT",
    )


def test_pit_evidence_blocks_future_leakage() -> None:
    now = datetime(2026, 11, 25, 12, 0, tzinfo=timezone.utc)
    reg = EvidenceRegistry()
    past = EvidenceArtifact(
        source_type="QUANT_FEATURE",
        source_name="feature_pipeline",
        instrument_id="BTCUSDT",
        observed_at=now - timedelta(minutes=5),
        available_at=now - timedelta(minutes=1),
        payload={"momentum_score": 0.65},
    )
    future = EvidenceArtifact(
        source_type="QUANT_FEATURE",
        source_name="feature_pipeline",
        instrument_id="BTCUSDT",
        observed_at=now + timedelta(minutes=5),
        available_at=now + timedelta(minutes=10),
        payload={"momentum_score": -0.9},
    )
    reg.register(past)
    reg.register(future)
    eligible = reg.query_pit("BTCUSDT", now)
    assert [e.evidence_id for e in eligible] == [past.evidence_id]


def test_tool_permission_enforcement() -> None:
    rt = BoundedAgentRuntime()
    rt.register_tool("execute_order", lambda: "SHOULD_NEVER_RUN")
    task = AgentTask(
        workflow_id="wf_1",
        agent_role=AgentRole.QUANT_ANALYST,
        instrument=_btc(),
        as_of=datetime.now(timezone.utc),
        objective="Analyze features",
        allowed_tools=["read_quant_features"],
    )
    with pytest.raises(ToolPermissionError):
        rt.call_tool(task, "execute_order")


def test_agents_cannot_promote_knowledge() -> None:
    store = StructuredKnowledgeStore()
    hyp = ResearchHypothesis(
        workflow_id="wf_1",
        instrument_id="BTCUSDT",
        agent_role=AgentRole.QUANT_ANALYST,
        direction=ResearchDirection.BULLISH,
        confidence=0.7,
        rationale="Strong momentum",
    )
    rec = store.submit_candidate(hyp, datetime.now(timezone.utc))
    with pytest.raises(PermissionError):
        store.promote_to_verified(rec.knowledge_id, actor=AgentRole.QUANT_ANALYST.value, is_human_reviewer=False)

    promoted = store.promote_to_verified(rec.knowledge_id, actor="human_lead_1", is_human_reviewer=True)
    assert promoted.verified_by_human == "human_lead_1"


@pytest.mark.asyncio
async def test_end_to_end_research_workflow_and_dedup() -> None:
    now = datetime(2026, 11, 25, 12, 0, tzinfo=timezone.utc)
    reg = EvidenceRegistry()
    reg.register(
        EvidenceArtifact(
            source_type="QUANT_FEATURE",
            source_name="quant_feature_contract",
            instrument_id="BTCUSDT",
            observed_at=now - timedelta(minutes=2),
            available_at=now - timedelta(minutes=1),
            payload={"momentum_score": 0.72, "regime": "TRENDING"},
        )
    )
    reg.register(
        EvidenceArtifact(
            source_type="RISK_METRICS",
            source_name="risk_manager",
            instrument_id="BTCUSDT",
            observed_at=now - timedelta(minutes=2),
            available_at=now - timedelta(minutes=1),
            payload={"concentration_ratio": 0.15, "liquidity_score": 0.9},
        )
    )

    gw = ModelGateway()
    gw.register_provider(DeterministicMockProvider())
    orch = ChiefOrchestrator()
    journal = EpisodicJournal()
    runner = ResearchWorkflowRunner(orch, reg, journal, gw)

    decision = await runner.run_investigation(_btc(), "SCHEDULED", "sched-btc-001", now)
    assert decision is not None
    assert decision.status == ResearchStatus.RESEARCH_ONLY
    assert decision.execution_authorization == ExecutionAuthorization.NOT_AUTHORIZED
    assert decision.workflow_status == WorkflowStatus.COMPLETED
    assert decision.validation_status == ValidationStatus.VALIDATED
    assert decision.research_direction == ResearchDirection.BULLISH
    assert len(decision.counter_theses) >= 1

    # Duplicate idempotency key must be ignored
    dup = await runner.run_investigation(_btc(), "SCHEDULED", "sched-btc-001", now)
    assert dup is None


@pytest.mark.asyncio
async def test_missing_quant_evidence_fails_closed() -> None:
    now = datetime(2026, 11, 25, 12, 0, tzinfo=timezone.utc)
    reg = EvidenceRegistry()
    gw = ModelGateway()
    gw.register_provider(DeterministicMockProvider())
    runner = ResearchWorkflowRunner(ChiefOrchestrator(), reg, EpisodicJournal(), gw)

    decision = await runner.run_investigation(_btc(), "EVENT_DRIVEN", "evt-missing-001", now)
    assert decision is not None
    assert decision.validation_status == ValidationStatus.FAIL_CLOSED
    assert decision.research_direction == ResearchDirection.INCONCLUSIVE
    assert decision.execution_authorization == ExecutionAuthorization.NOT_AUTHORIZED


def test_multi_asset_profiles() -> None:
    aapl = CanonicalInstrument(instrument_id="AAPL", asset_class=AssetClass.EQUITIES, base_asset="AAPL", quote_asset="USD")
    assert validate_feature_applicability(aapl, "earnings_catalyst") is True
    assert validate_feature_applicability(aapl, "funding_rate") is False
    assert is_market_open(_btc(), datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)) is True  # Saturday
    assert is_market_open(aapl, datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)) is False


def test_research_agentic_fastapi_route() -> None:
    from fastapi import FastAPI
    from fastapi.testclient import TestClient
    from routes.research_agentic import router

    app = FastAPI()
    app.include_router(router)
    client = TestClient(app)

    resp = client.post(
        "/v1/research/investigate",
        json={
            "instrument_id": "BTCUSDT",
            "idempotency_key": "api-test-001",
            "momentum_score": 0.55,
            "regime": "TRENDING",
        },
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "RESEARCH_ONLY"
    assert body["execution_authorization"] == "NOT_AUTHORIZED"
    assert body["research_direction"] == "BULLISH"

    wf_resp = client.get(f"/v1/research/workflows/{body['workflow_id']}")
    assert wf_resp.status_code == 200
    assert wf_resp.json()["status"] == "COMPLETED"
