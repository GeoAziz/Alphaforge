"""
AF-AG-001D: Episodic Research Journal & Structured Knowledge Store.

Enforces point-in-time (PIT) isolation and human-gated knowledge promotion.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Dict, List, Optional

from .contracts import AgentRole, ResearchDecision, ResearchHypothesis


@dataclass
class KnowledgeRecord:
    knowledge_id: str
    instrument_id: str
    statement: str
    source_workflow_id: str
    as_of: datetime
    verified_by_human: Optional[str] = None
    verified_at: Optional[datetime] = None


class EpisodicJournal:
    """Append-only episodic memory of completed research decisions."""

    def __init__(self) -> None:
        self._records: List[ResearchDecision] = []

    def record(self, decision: ResearchDecision) -> None:
        self._records.append(decision)

    def query_pit(self, instrument_id: str, as_of: datetime) -> List[ResearchDecision]:
        """Returns only historical decisions with decision.as_of < as_of."""
        return [
            d for d in self._records
            if d.instrument.instrument_id == instrument_id and d.as_of < as_of
        ]


class StructuredKnowledgeStore:
    """
    Stores candidate and human-verified research knowledge.
    Agents CANNOT independently promote hypotheses into verified knowledge.
    """

    def __init__(self) -> None:
        self._candidates: Dict[str, KnowledgeRecord] = {}
        self._verified: Dict[str, KnowledgeRecord] = {}

    def submit_candidate(self, hypothesis: ResearchHypothesis, as_of: datetime) -> KnowledgeRecord:
        rec = KnowledgeRecord(
            knowledge_id=f"know_{hypothesis.hypothesis_id}",
            instrument_id=hypothesis.instrument_id,
            statement=f"[{hypothesis.direction.value}] {hypothesis.rationale}",
            source_workflow_id=hypothesis.workflow_id,
            as_of=as_of,
        )
        self._candidates[rec.knowledge_id] = rec
        return rec

    def promote_to_verified(self, knowledge_id: str, actor: str, is_human_reviewer: bool) -> KnowledgeRecord:
        if not is_human_reviewer or actor in {r.value for r in AgentRole}:
            raise PermissionError("Agents cannot independently promote hypotheses into verified knowledge")
        if knowledge_id not in self._candidates:
            raise KeyError(f"Candidate knowledge '{knowledge_id}' not found")
        rec = self._candidates.pop(knowledge_id)
        rec.verified_by_human = actor
        rec.verified_at = datetime.now(timezone.utc)
        self._verified[knowledge_id] = rec
        return rec

    def query_verified_pit(self, instrument_id: str, as_of: datetime) -> List[KnowledgeRecord]:
        return [
            k for k in self._verified.values()
            if k.instrument_id == instrument_id and k.as_of <= as_of
        ]
