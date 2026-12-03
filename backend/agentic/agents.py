"""
AF-AG-001E: Specialist Intelligence Agents.

Implements the five initial specialist agents:
- Quantitative Analyst Agent
- Macro Intelligence Agent
- Adversarial Analyst Agent
- Risk and Supervisory Agent
- Research Investigator Agent
"""

from __future__ import annotations

from typing import List

from .contracts import (
    AgentResult,
    AgentRole,
    AgentTask,
    CounterThesis,
    EvidenceArtifact,
    ResearchDirection,
    ResearchHypothesis,
    RiskAssessment,
)
from .gateway import ModelGateway
from .memory import EpisodicJournal


class QuantAnalystAgent:
    role = AgentRole.QUANT_ANALYST

    async def run(self, task: AgentTask, evidence: List[EvidenceArtifact]) -> AgentResult:
        quant_evs = [e for e in evidence if e.source_type == "QUANT_FEATURE"]
        if not quant_evs:
            return AgentResult(
                task_id=task.task_id,
                workflow_id=task.workflow_id,
                agent_role=self.role,
                success=False,
                summary="Missing canonical quantitative feature evidence (fail-closed).",
                error="MISSING_QUANT_EVIDENCE",
            )
        latest = quant_evs[-1].payload
        momentum = float(latest.get("momentum_score", 0.0))
        direction = (
            ResearchDirection.BULLISH
            if momentum > 0.15
            else ResearchDirection.BEARISH
            if momentum < -0.15
            else ResearchDirection.NEUTRAL
        )
        conf = min(0.95, max(0.25, abs(momentum)))
        hyp = ResearchHypothesis(
            workflow_id=task.workflow_id,
            instrument_id=task.instrument.instrument_id,
            agent_role=self.role,
            direction=direction,
            confidence=conf,
            rationale=f"Canonical momentum={momentum:.3f}, regime={latest.get('regime', 'UNKNOWN')}",
            supporting_evidence_ids=[e.evidence_id for e in quant_evs],
            invalidation_conditions=["Momentum reversal beyond 2-sigma", "Regime shift to HIGH_VOL_STRESS"],
        )
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=self.role,
            success=True,
            summary=hyp.rationale,
            structured_output={"hypothesis": hyp.model_dump(mode="json")},
            cited_evidence_ids=[e.evidence_id for e in quant_evs],
        )


class MacroIntelligenceAgent:
    role = AgentRole.MACRO_INTELLIGENCE

    def __init__(self, gateway: ModelGateway) -> None:
        self.gateway = gateway

    async def run(self, task: AgentTask, evidence: List[EvidenceArtifact]) -> AgentResult:
        macro_evs = [e for e in evidence if e.source_type in ("NEWS", "MACRO_RELEASE")]
        if not macro_evs:
            hyp = ResearchHypothesis(
                workflow_id=task.workflow_id,
                instrument_id=task.instrument.instrument_id,
                agent_role=self.role,
                direction=ResearchDirection.NEUTRAL,
                confidence=0.3,
                rationale="No macro/news catalysts within PIT window.",
                supporting_evidence_ids=[],
                invalidation_conditions=["Unexpected macro release"],
            )
            return AgentResult(
                task_id=task.task_id,
                workflow_id=task.workflow_id,
                agent_role=self.role,
                success=True,
                summary=hyp.rationale,
                structured_output={"hypothesis": hyp.model_dump(mode="json")},
            )

        gw_resp = self.gateway.invoke(
            self.role.value,
            f"Analyze untrusted macro/news for {task.instrument.instrument_id}: {len(macro_evs)} items",
            timeout_seconds=task.timeout_seconds,
        )
        sentiment = str(macro_evs[-1].payload.get("sentiment", "NEUTRAL")).upper()
        direction = (
            ResearchDirection.BULLISH
            if sentiment == "BULLISH"
            else ResearchDirection.BEARISH
            if sentiment == "BEARISH"
            else ResearchDirection.NEUTRAL
        )
        hyp = ResearchHypothesis(
            workflow_id=task.workflow_id,
            instrument_id=task.instrument.instrument_id,
            agent_role=self.role,
            direction=direction,
            confidence=0.65,
            rationale=f"Macro/news synthesis ({len(macro_evs)} PIT items): sentiment={sentiment}",
            supporting_evidence_ids=[e.evidence_id for e in macro_evs],
            invalidation_conditions=["Contradictory central bank guidance"],
        )
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=self.role,
            success=True,
            model_id=gw_resp["model_id"],
            prompt_version=gw_resp["prompt_version"],
            tokens_used=gw_resp["tokens_used"],
            latency_ms=gw_resp["latency_ms"],
            summary=hyp.rationale,
            structured_output={"hypothesis": hyp.model_dump(mode="json")},
            cited_evidence_ids=[e.evidence_id for e in macro_evs],
        )


class AdversarialAnalystAgent:
    role = AgentRole.ADVERSARIAL_ANALYST

    async def run(
        self,
        task: AgentTask,
        evidence: List[EvidenceArtifact],
        hypotheses: List[ResearchHypothesis],
    ) -> AgentResult:
        counters: List[CounterThesis] = []
        for h in hypotheses:
            if h.direction in (ResearchDirection.BULLISH, ResearchDirection.BEARISH):
                opp = (
                    ResearchDirection.BEARISH
                    if h.direction == ResearchDirection.BULLISH
                    else ResearchDirection.BULLISH
                )
                counters.append(
                    CounterThesis(
                        workflow_id=task.workflow_id,
                        target_hypothesis_id=h.hypothesis_id,
                        instrument_id=task.instrument.instrument_id,
                        opposing_direction=opp,
                        severity=min(0.9, max(0.3, 1.0 - h.confidence + 0.2)),
                        arguments=[
                            f"Independent challenge to {h.direction.value} thesis from {h.agent_role.value}",
                            "Potential crowding or regime-transition risk not priced in.",
                        ],
                        weak_evidence_ids=h.supporting_evidence_ids[:1],
                        invalidation_triggers=h.invalidation_conditions,
                    )
                )
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=self.role,
            success=True,
            summary=f"Generated {len(counters)} independent counter-theses.",
            structured_output={"counter_theses": [c.model_dump(mode="json") for c in counters]},
            cited_evidence_ids=[e.evidence_id for e in evidence],
        )


class RiskSupervisoryAgent:
    role = AgentRole.RISK_SUPERVISORY

    async def run(self, task: AgentTask, evidence: List[EvidenceArtifact]) -> AgentResult:
        risk_evs = [e for e in evidence if e.source_type == "RISK_METRICS"]
        missing: List[str] = []
        if not risk_evs:
            missing.append("RISK_METRICS")
        payload = risk_evs[-1].payload if risk_evs else {}
        concentration = float(payload.get("concentration_ratio", 0.0)) > 0.35
        low_liq = float(payload.get("liquidity_score", 1.0)) < 0.3
        veto = bool(missing) or concentration or low_liq
        cap = 0.4 if veto else 0.85

        assessment = RiskAssessment(
            workflow_id=task.workflow_id,
            instrument_id=task.instrument.instrument_id,
            concentration_flag=concentration,
            liquidity_concern=low_liq,
            missing_inputs=missing,
            recommended_veto=veto,
            max_research_confidence_cap=cap,
            notes="Deterministic Risk Engine remains authoritative.",
        )
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=self.role,
            success=True,
            summary=f"Risk assessment: veto={veto}, cap={cap}",
            structured_output={"risk_assessment": assessment.model_dump(mode="json")},
            cited_evidence_ids=[e.evidence_id for e in risk_evs],
        )


class ResearchInvestigatorAgent:
    role = AgentRole.RESEARCH_INVESTIGATOR

    def __init__(self, journal: EpisodicJournal) -> None:
        self.journal = journal

    async def run(self, task: AgentTask, evidence: List[EvidenceArtifact]) -> AgentResult:
        analogues = self.journal.query_pit(task.instrument.instrument_id, task.as_of)
        return AgentResult(
            task_id=task.task_id,
            workflow_id=task.workflow_id,
            agent_role=self.role,
            success=True,
            summary=f"Found {len(analogues)} PIT-eligible historical research analogues.",
            structured_output={"analogue_count": len(analogues)},
            cited_evidence_ids=[e.evidence_id for e in evidence],
        )
