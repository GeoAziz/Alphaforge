"""
AF-AG-001D: Evidence Registry, Provenance, Point-in-Time Validation & Contradiction Management.
"""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional

from .contracts import EvidenceArtifact, ResearchDirection, ResearchHypothesis


class EvidenceRegistry:
    """Stores and validates research evidence with strict point-in-time (PIT) controls."""

    def __init__(self) -> None:
        self._artifacts: Dict[str, EvidenceArtifact] = {}

    @staticmethod
    def compute_provenance_hash(artifact: EvidenceArtifact) -> str:
        canonical = {
            "source_type": artifact.source_type,
            "source_name": artifact.source_name,
            "instrument_id": artifact.instrument_id,
            "observed_at": artifact.observed_at.isoformat(),
            "available_at": artifact.available_at.isoformat(),
            "payload": artifact.payload,
        }
        raw = json.dumps(canonical, sort_keys=True, default=str).encode("utf-8")
        return hashlib.sha256(raw).hexdigest()

    def register(self, artifact: EvidenceArtifact) -> EvidenceArtifact:
        if not artifact.provenance_hash:
            artifact.provenance_hash = self.compute_provenance_hash(artifact)
        self._artifacts[artifact.evidence_id] = artifact
        return artifact

    def get(self, evidence_id: str) -> EvidenceArtifact:
        return self._artifacts[evidence_id]

    def query_pit(
        self,
        instrument_id: str,
        as_of: datetime,
        *,
        max_age_seconds: Optional[int] = None,
    ) -> List[EvidenceArtifact]:
        """Returns only evidence whose available_at <= as_of (prevents future leakage)."""
        eligible: List[EvidenceArtifact] = []
        for ev in self._artifacts.values():
            if ev.instrument_id != instrument_id:
                continue
            if ev.available_at > as_of:
                continue
            if max_age_seconds is not None and (as_of - ev.observed_at) > timedelta(seconds=max_age_seconds):
                continue
            eligible.append(ev)
        return eligible

    @staticmethod
    def detect_contradictions(hypotheses: List[ResearchHypothesis]) -> List[str]:
        directions = {h.direction for h in hypotheses if h.direction in (ResearchDirection.BULLISH, ResearchDirection.BEARISH)}
        if len(directions) > 1:
            return [
                f"Directional contradiction detected across specialist agents: {sorted(d.value for d in directions)}"
            ]
        return []
