"""
AF-AG-001A: Canonical Contracts for the AlphaForge Agentic Intelligence Ecosystem.

All contracts are versioned, strictly typed (Pydantic v2), and enforce the
mandatory RESEARCH_ONLY / NOT_AUTHORIZED governance invariants.
"""

from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field, field_validator

CONTRACT_VERSION = "1.0.0"


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid4().hex[:12]}"


class AssetClass(str, Enum):
    CRYPTO = "CRYPTO"
    EQUITIES = "EQUITIES"
    FX = "FX"
    COMMODITIES = "COMMODITIES"


class AgentRole(str, Enum):
    CHIEF_ORCHESTRATOR = "CHIEF_ORCHESTRATOR"
    QUANT_ANALYST = "QUANT_ANALYST"
    MACRO_INTELLIGENCE = "MACRO_INTELLIGENCE"
    ADVERSARIAL_ANALYST = "ADVERSARIAL_ANALYST"
    RISK_SUPERVISORY = "RISK_SUPERVISORY"
    RESEARCH_INVESTIGATOR = "RESEARCH_INVESTIGATOR"


class WorkflowStatus(str, Enum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    RECONCILING = "RECONCILING"
    SUPERVISORY_REVIEW = "SUPERVISORY_REVIEW"
    ESCALATED = "ESCALATED"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class ResearchDirection(str, Enum):
    BULLISH = "BULLISH"
    BEARISH = "BEARISH"
    NEUTRAL = "NEUTRAL"
    INCONCLUSIVE = "INCONCLUSIVE"


class ValidationStatus(str, Enum):
    VALIDATED = "VALIDATED"
    PARTIAL = "PARTIAL"
    REJECTED = "REJECTED"
    FAIL_CLOSED = "FAIL_CLOSED"


class ExecutionAuthorization(str, Enum):
    NOT_AUTHORIZED = "NOT_AUTHORIZED"


class ResearchStatus(str, Enum):
    RESEARCH_ONLY = "RESEARCH_ONLY"


class CanonicalInstrument(BaseModel):
    model_config = ConfigDict(frozen=True)

    instrument_id: str = Field(..., min_length=1, description="Canonical symbol, e.g. BTCUSDT, AAPL, EURUSD, XAUUSD")
    asset_class: AssetClass
    base_asset: str
    quote_asset: str
    venue: str = "AGGREGATED"
    contract_version: str = CONTRACT_VERSION


class EvidenceArtifact(BaseModel):
    evidence_id: str = Field(default_factory=lambda: new_id("ev"))
    source_type: str = Field(..., description="e.g. QUANT_FEATURE, NEWS, MACRO_RELEASE, HISTORICAL_ANALOGUE")
    source_name: str
    instrument_id: str
    observed_at: datetime
    available_at: datetime
    ingested_at: datetime = Field(default_factory=utc_now)
    untrusted_external: bool = False
    payload: Dict[str, Any] = Field(default_factory=dict)
    provenance_hash: str = ""
    contract_version: str = CONTRACT_VERSION

    @field_validator("available_at")
    @classmethod
    def check_pit_order(cls, v: datetime, info: Any) -> datetime:
        observed = info.data.get("observed_at")
        if observed is not None and v < observed:
            raise ValueError("available_at cannot precede observed_at (point-in-time violation)")
        return v


class AgentTask(BaseModel):
    task_id: str = Field(default_factory=lambda: new_id("task"))
    workflow_id: str
    agent_role: AgentRole
    instrument: CanonicalInstrument
    as_of: datetime
    objective: str
    allowed_tools: List[str] = Field(default_factory=list)
    evidence_ids: List[str] = Field(default_factory=list)
    timeout_seconds: int = Field(default=30, ge=1, le=300)
    max_retries: int = Field(default=2, ge=0, le=5)
    attempt: int = Field(default=0, ge=0)
    contract_version: str = CONTRACT_VERSION


class AgentResult(BaseModel):
    result_id: str = Field(default_factory=lambda: new_id("res"))
    task_id: str
    workflow_id: str
    agent_role: AgentRole
    success: bool
    model_id: str = "deterministic"
    prompt_version: str = "1.0.0"
    summary: str
    structured_output: Dict[str, Any] = Field(default_factory=dict)
    cited_evidence_ids: List[str] = Field(default_factory=list)
    tokens_used: int = Field(default=0, ge=0)
    latency_ms: float = Field(default=0.0, ge=0.0)
    error: Optional[str] = None
    created_at: datetime = Field(default_factory=utc_now)
    contract_version: str = CONTRACT_VERSION


class ResearchHypothesis(BaseModel):
    hypothesis_id: str = Field(default_factory=lambda: new_id("hyp"))
    workflow_id: str
    instrument_id: str
    agent_role: AgentRole
    direction: ResearchDirection
    confidence: float = Field(..., ge=0.0, le=1.0)
    rationale: str
    supporting_evidence_ids: List[str] = Field(default_factory=list)
    invalidation_conditions: List[str] = Field(default_factory=list)
    status: Literal["RESEARCH_ONLY"] = "RESEARCH_ONLY"
    contract_version: str = CONTRACT_VERSION


class CounterThesis(BaseModel):
    counter_id: str = Field(default_factory=lambda: new_id("ctr"))
    workflow_id: str
    target_hypothesis_id: str
    instrument_id: str
    opposing_direction: ResearchDirection
    severity: float = Field(..., ge=0.0, le=1.0)
    arguments: List[str] = Field(default_factory=list)
    weak_evidence_ids: List[str] = Field(default_factory=list)
    invalidation_triggers: List[str] = Field(default_factory=list)
    contract_version: str = CONTRACT_VERSION


class RiskAssessment(BaseModel):
    risk_id: str = Field(default_factory=lambda: new_id("risk"))
    workflow_id: str
    instrument_id: str
    concentration_flag: bool = False
    liquidity_concern: bool = False
    missing_inputs: List[str] = Field(default_factory=list)
    recommended_veto: bool = False
    max_research_confidence_cap: float = Field(default=1.0, ge=0.0, le=1.0)
    notes: str = ""
    contract_version: str = CONTRACT_VERSION


class SupervisoryDecision(BaseModel):
    supervisory_id: str = Field(default_factory=lambda: new_id("sup"))
    workflow_id: str
    approved: bool
    veto_reasons: List[str] = Field(default_factory=list)
    requires_human_review: bool = False
    enforced_confidence_cap: float = Field(default=1.0, ge=0.0, le=1.0)
    execution_authorization: ExecutionAuthorization = ExecutionAuthorization.NOT_AUTHORIZED
    contract_version: str = CONTRACT_VERSION


class ResearchDecision(BaseModel):
    decision_id: str = Field(default_factory=lambda: new_id("dec"))
    workflow_id: str
    instrument: CanonicalInstrument
    as_of: datetime
    status: ResearchStatus = ResearchStatus.RESEARCH_ONLY
    workflow_status: WorkflowStatus
    research_direction: ResearchDirection
    validation_status: ValidationStatus
    execution_authorization: ExecutionAuthorization = ExecutionAuthorization.NOT_AUTHORIZED
    confidence: float = Field(..., ge=0.0, le=1.0)
    hypotheses: List[ResearchHypothesis] = Field(default_factory=list)
    counter_theses: List[CounterThesis] = Field(default_factory=list)
    risk_assessment: Optional[RiskAssessment] = None
    supervisory_decision: Optional[SupervisoryDecision] = None
    evidence_ids: List[str] = Field(default_factory=list)
    contradictions: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=utc_now)
    contract_version: str = CONTRACT_VERSION


class WorkflowEvent(BaseModel):
    event_id: str = Field(default_factory=lambda: new_id("evt"))
    workflow_id: str
    event_type: str
    actor: str
    payload: Dict[str, Any] = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=utc_now)
    contract_version: str = CONTRACT_VERSION


class AuditRecord(BaseModel):
    audit_id: str = Field(default_factory=lambda: new_id("aud"))
    workflow_id: str
    actor: str
    action: str
    resource: str
    outcome: str
    details: Dict[str, Any] = Field(default_factory=dict)
    timestamp: datetime = Field(default_factory=utc_now)
    contract_version: str = CONTRACT_VERSION
