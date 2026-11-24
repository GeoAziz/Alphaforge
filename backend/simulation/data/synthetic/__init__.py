"""
AlphaForge Synthetic Market Data Module
"""
from .contracts import (
    ProvenanceClassification,
    TimestampSemantics,
    DatasetProvenanceRecord,
    DAILY_SYNTHETIC_FEATURE_REGISTRY,
    PROHIBITED_FEATURE_FIELDS
)
from .ingestion import SyntheticIngestionPipeline
from .features import DailySyntheticFeatureEngine
from .guardrails import ProductionBoundaryGuardrail, SyntheticDataIsolationViolation

__all__ = [
    "ProvenanceClassification",
    "TimestampSemantics",
    "DatasetProvenanceRecord",
    "DAILY_SYNTHETIC_FEATURE_REGISTRY",
    "PROHIBITED_FEATURE_FIELDS",
    "SyntheticIngestionPipeline",
    "DailySyntheticFeatureEngine",
    "ProductionBoundaryGuardrail",
    "SyntheticDataIsolationViolation"
]
