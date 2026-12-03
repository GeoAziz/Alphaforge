"""
AF-AG-001F: Supervisory & Governance Integration + End-to-End Research Workflow Runner.

Enforces deterministic supervisory policy, human review gates, and RESEARCH_ONLY / NOT_AUTHORIZED invariants.
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from .agents import (
    AdversarialAnalystAgent,
    MacroIntelligenceAgent,
    QuantAnalystAgent,
    ResearchInvestigatorAgent,
    RiskSupervisoryAgent,
)
from .contracts import (
    AgentRole,
    CanonicalInstrument,
    CounterThesis,
    ExecutionAuthorization,
    ResearchDecision,
    ResearchDirection,
    ResearchHypothesis,
    ResearchStatus,
    RiskAssessment,
    SupervisoryDecision,
    ValidationStatus,
    WorkflowStatus,
)
from .evidence import EvidenceRegistry
from .gateway import ModelGateway
from .memory import EpisodicJournal
from .orchestrator import ChiefOrchestrator


class DeterministicSupervisoryPolicy:
    """Authoritative deterministic supervisory gate. Agents cannot override this."""

    @staticmethod
    def evaluate(
        workflow_id: str,
        risk_assessment: RiskAssessment,
        contradictions: List[str],
        counter_theses: List[CounterThesis],
    ) -> SupervisoryDecision:
        veto_reasons: List[str] = []
        if risk_assessment.recommended_veto:
            veto_reasons.append("Risk agent recommended supervisory veto")
        if risk_assessment.missing_inputs:
            veto_reasons.append(f"Missing risk inputs: {risk_assessment.missing_inputs}")

        high_severity_counter = any(c.severity >= 0.75 for c in counter_theses)
        requires_human = bool(veto_reasons or contradictions or high_severity_counter)

        return SupervisoryDecision(
            workflow_id=workflow_id,
            approved=not bool(veto_reasons),
            veto_reasons=veto_reasons,
            requires_human_review=requires_human,
            enforced_confidence_cap=risk_assessment.max_research_confidence_cap,
            execution_authorization=ExecutionAuthorization.NOT_AUTHORIZED,
        )


class ResearchWorkflowRunner:
    """Executes the 12-step Standard Research Workflow (AF-AG-001 Section 6)."""

    def __init__(
        self,
        orchestrator: ChiefOrchestrator,
        evidence_registry: EvidenceRegistry,
        journal: EpisodicJournal,
        gateway: ModelGateway,
    ) -> None:
        self.orchestrator = orchestrator
        self.evidence_registry = evidence_registry
        self.journal = journal
        self.quant = QuantAnalystAgent()
        self.macro = MacroIntelligenceAgent(gateway)
        self.adversarial = AdversarialAnalystAgent()
        self.risk = RiskSupervisoryAgent()
        self.investigator = ResearchInvestigatorAgent(journal)

    async def run_investigation(
        self,
        instrument: CanonicalInstrument,
        trigger_type: str,
        idempotency_key: str,
        as_of: datetime,
    ) -> Optional[ResearchDecision]:
        wf = await self.orchestrator.start_workflow(
            instrument=instrument,
            trigger_type=trigger_type,
            idempotency_key=idempotency_key,
            as_of=as_of,
        )
        if wf is None:
            return None

        pit_evidence = self.evidence_registry.query_pit(instrument.instrument_id, as_of)
        ev_ids = [e.evidence_id for e in pit_evidence]

        q_task = self.orchestrator.assign_task(
            wf, AgentRole.QUANT_ANALYST, "Analyze canonical features", ["read_quant_features", "read_evidence"], ev_ids
        )
        m_task = self.orchestrator.assign_task(
            wf, AgentRole.MACRO_INTELLIGENCE, "Analyze macro/news", ["read_news_feed", "read_evidence"], ev_ids
        )
        i_task = self.orchestrator.assign_task(
            wf, AgentRole.RESEARCH_INVESTIGATOR, "Find PIT analogues", ["read_episodic_memory", "read_evidence"], ev_ids
        )

        q_res = await self.orchestrator.execute_with_retry(wf, q_task, lambda t: self.quant.run(t, pit_evidence))
        m_res = await self.orchestrator.execute_with_retry(wf, m_task, lambda t: self.macro.run(t, pit_evidence))
        await self.orchestrator.execute_with_retry(wf, i_task, lambda t: self.investigator.run(t, pit_evidence))

        hypotheses: List[ResearchHypothesis] = []
        for res in (q_res, m_res):
            if res.success and "hypothesis" in res.structured_output:
                hypotheses.append(ResearchHypothesis.model_validate(res.structured_output["hypothesis"]))

        a_task = self.orchestrator.assign_task(
            wf, AgentRole.ADVERSARIAL_ANALYST, "Challenge hypotheses", ["read_evidence", "read_hypotheses"], ev_ids
        )
        a_res = await self.orchestrator.execute_with_retry(
            wf, a_task, lambda t: self.adversarial.run(t, pit_evidence, hypotheses)
        )
        counters = [
            CounterThesis.model_validate(c) for c in a_res.structured_output.get("counter_theses", [])
        ]

        r_task = self.orchestrator.assign_task(
            wf, AgentRole.RISK_SUPERVISORY, "Evaluate risk", ["read_risk_metrics", "read_evidence"], ev_ids
        )
        r_res = await self.orchestrator.execute_with_retry(wf, r_task, lambda t: self.risk.run(t, pit_evidence))
        risk_assessment = RiskAssessment.model_validate(r_res.structured_output["risk_assessment"])

        self.orchestrator.advance_to_reconciling(wf)
        contradictions = self.evidence_registry.detect_contradictions(hypotheses)

        self.orchestrator.advance_to_supervisory(wf)
        sup_decision = DeterministicSupervisoryPolicy.evaluate(
            wf.workflow_id, risk_assessment, contradictions, counters
        )

        if not q_res.success:
            direction = ResearchDirection.INCONCLUSIVE
            val_status = ValidationStatus.FAIL_CLOSED
            conf = 0.0
        else:
            primary = hypotheses[0]
            direction = primary.direction
            val_status = ValidationStatus.VALIDATED if sup_decision.approved else ValidationStatus.REJECTED
            conf = min(primary.confidence, sup_decision.enforced_confidence_cap)

        self.orchestrator.complete_workflow(wf)

        decision = ResearchDecision(
            workflow_id=wf.workflow_id,
            instrument=instrument,
            as_of=as_of,
            status=ResearchStatus.RESEARCH_ONLY,
            workflow_status=wf.status,
            research_direction=direction,
            validation_status=val_status,
            execution_authorization=ExecutionAuthorization.NOT_AUTHORIZED,
            confidence=conf,
            hypotheses=hypotheses,
            counter_theses=counters,
            risk_assessment=risk_assessment,
            supervisory_decision=sup_decision,
            evidence_ids=ev_ids,
            contradictions=contradictions,
        )
        self.journal.record(decision)
        return decision
