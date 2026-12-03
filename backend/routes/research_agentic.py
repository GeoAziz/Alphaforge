"""
FastAPI Route for AlphaForge Agentic Research Ecosystem (AF-AG-001).
Strictly enforces RESEARCH_ONLY and NOT_AUTHORIZED invariants.
"""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from agentic.contracts import AssetClass, CanonicalInstrument, EvidenceArtifact, ResearchDecision
from agentic.evidence import EvidenceRegistry
from agentic.gateway import DeterministicMockProvider, ModelGateway, QwenColabProvider
from agentic.governance import ResearchWorkflowRunner
from agentic.memory import EpisodicJournal
from agentic.orchestrator import ChiefOrchestrator

router = APIRouter(prefix="/v1/research", tags=["Agentic Research (AF-AG-001)"])

_registry = EvidenceRegistry()
_journal = EpisodicJournal()
_orchestrator = ChiefOrchestrator()
_gateway = ModelGateway()
_gateway.register_provider(
    QwenColabProvider(
        colab_url=os.getenv("COLAB_QWEN_URL", ""),
        bearer_token=os.getenv("COLAB_QWEN_TOKEN", ""),
    )
)
_gateway.register_provider(DeterministicMockProvider())
_runner = ResearchWorkflowRunner(_orchestrator, _registry, _journal, _gateway)


class InvestigateRequest(BaseModel):
    instrument_id: str = Field(..., min_length=1)
    asset_class: AssetClass = AssetClass.CRYPTO
    base_asset: str = "BTC"
    quote_asset: str = "USDT"
    trigger_type: str = "EVENT_DRIVEN"
    idempotency_key: str = Field(..., min_length=1)
    momentum_score: Optional[float] = None
    regime: str = "UNKNOWN"
    concentration_ratio: float = 0.1
    liquidity_score: float = 0.9


@router.post("/investigate", response_model=ResearchDecision, status_code=status.HTTP_200_OK)
async def investigate(req: InvestigateRequest) -> ResearchDecision:
    now = datetime.now(timezone.utc)
    inst = CanonicalInstrument(
        instrument_id=req.instrument_id,
        asset_class=req.asset_class,
        base_asset=req.base_asset,
        quote_asset=req.quote_asset,
    )
    if req.momentum_score is not None:
        _registry.register(
            EvidenceArtifact(
                source_type="QUANT_FEATURE",
                source_name="api_request",
                instrument_id=req.instrument_id,
                observed_at=now,
                available_at=now,
                payload={"momentum_score": req.momentum_score, "regime": req.regime},
            )
        )
    _registry.register(
        EvidenceArtifact(
            source_type="RISK_METRICS",
            source_name="api_request",
            instrument_id=req.instrument_id,
            observed_at=now,
            available_at=now,
            payload={"concentration_ratio": req.concentration_ratio, "liquidity_score": req.liquidity_score},
        )
    )
    decision = await _runner.run_investigation(
        instrument=inst,
        trigger_type=req.trigger_type,
        idempotency_key=req.idempotency_key,
        as_of=now,
    )
    if decision is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Duplicate idempotency_key '{req.idempotency_key}'",
        )
    return decision


@router.get("/workflows/{workflow_id}")
async def get_workflow(workflow_id: str) -> Dict[str, Any]:
    wf = _orchestrator.workflows.get(workflow_id)
    if wf is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workflow not found")
    return {
        "workflow_id": wf.workflow_id,
        "status": wf.status.value,
        "instrument": wf.instrument.model_dump(mode="json"),
        "task_count": len(wf.tasks),
        "event_count": len(wf.events),
        "audit_count": len(wf.audits),
    }
