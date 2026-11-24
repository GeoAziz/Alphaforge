"""
AlphaForge Institutional Intelligence Platform
Synthetic Provenance Isolation Guardrails (Critical Boundary Enforcement)
Directive Reference: AF-DATA-001-SYNTHETIC-PIPELINE-IMPLEMENTATION-002 Section 4

Strict Structural Isolation:
- Rejects synthetic data from entering Stage 3 Model Training loaders.
- Rejects synthetic data from entering Hourly Signal Engine feature contracts.
- Rejects synthetic data from paper or live trade execution gateways.
- Enforces fail-closed validation on missing, unknown, contradictory, or pre-launch provenance.
"""

from typing import Any, Dict
import pandas as pd
from .contracts import ProvenanceClassification, DatasetProvenanceRecord


class SyntheticDataIsolationViolation(Exception):
    """Raised when synthetic data attempts to cross into restricted production/training boundaries."""
    pass


class ProductionBoundaryGuardrail:
    @staticmethod
    def validate_for_stage3_training(data_record_or_df: Any) -> None:
        """
        Stage 3 Training Gate: Strictly disallows any dataset with synthetic, missing,
        or unknown provenance. Must fail closed.
        """
        expected_sha = DatasetProvenanceRecord.source_file_sha256

        if isinstance(data_record_or_df, pd.DataFrame):
            # Check for missing provenance columns entirely
            if "provenance_type" not in data_record_or_df.columns:
                raise SyntheticDataIsolationViolation(
                    "CRITICAL GOVERNANCE VIOLATION: Missing 'provenance_type' column. Rejected by default (fail-closed)!"
                )
            
            # Check for synthetic provenance
            synthetic_rows = data_record_or_df[
                data_record_or_df["provenance_type"] != ProvenanceClassification.AUTHENTIC_EXCHANGE.value
            ]
            if not synthetic_rows.empty:
                raise SyntheticDataIsolationViolation(
                    f"CRITICAL GOVERNANCE VIOLATION: {len(synthetic_rows)} records with non-authentic provenance "
                    f"detected in Stage 3 training loader input! Rejection enforced per AF-DATA-001."
                )

            # Check for boolean flag or altered flags
            if "is_synthetic" in data_record_or_df.columns and data_record_or_df["is_synthetic"].any():
                raise SyntheticDataIsolationViolation(
                    "CRITICAL GOVERNANCE VIOLATION: DataFrame marked is_synthetic=True rejected from Stage 3 training!"
                )

            # Check for contradictory provenance fields (e.g. marked authentic but has kaggle sha)
            if "source_file_sha256" in data_record_or_df.columns:
                contradictory = data_record_or_df[
                    data_record_or_df["source_file_sha256"] == expected_sha
                ]
                if not contradictory.empty:
                    raise SyntheticDataIsolationViolation(
                        "CRITICAL GOVERNANCE VIOLATION: Contradictory provenance detected (Kaggle SHA in Stage 3 input)!"
                    )

        elif isinstance(data_record_or_df, dict):
            # Fail closed on missing provenance
            if "provenance_type" not in data_record_or_df:
                raise SyntheticDataIsolationViolation(
                    "CRITICAL GOVERNANCE VIOLATION: Missing provenance_type in record. Rejected by default!"
                )
            if (
                data_record_or_df.get("is_synthetic") is True
                or data_record_or_df.get("provenance_type") != ProvenanceClassification.AUTHENTIC_EXCHANGE.value
                or data_record_or_df.get("source_file_sha256") == expected_sha
            ):
                raise SyntheticDataIsolationViolation(
                    "CRITICAL GOVERNANCE VIOLATION: Synthetic or contradictory record rejected from Stage 3 training loader!"
                )
        else:
            raise SyntheticDataIsolationViolation("CRITICAL GOVERNANCE VIOLATION: Unsupported data type. Rejected fail-closed.")

    @staticmethod
    def validate_for_hourly_signal_engine(feature_names_or_df: Any) -> None:
        """
        Hourly Signal Engine Gate: Requires authentic hourly timestamp and microstructure fields.
        Rejects daily synthetic close-only tables, pre-launch synthetic data, or missing contracts.
        """
        required_hourly_fields = ["funding_rate_cur", "vol_zscore_24", "atr_14", "close_location_value"]
        if isinstance(feature_names_or_df, pd.DataFrame):
            if "is_synthetic" in feature_names_or_df.columns and feature_names_or_df["is_synthetic"].any():
                raise SyntheticDataIsolationViolation(
                    "HOURLY SIGNAL REJECTION: Synthetic daily data cannot be mapped into hourly signal generation!"
                )
            if "is_pre_launch_synthetic" in feature_names_or_df.columns and feature_names_or_df["is_pre_launch_synthetic"].any():
                raise SyntheticDataIsolationViolation(
                    "HOURLY SIGNAL REJECTION: Pre-launch synthetic observations cannot enter signal generation!"
                )
            missing = [f for f in required_hourly_fields if f not in feature_names_or_df.columns]
            if missing:
                raise SyntheticDataIsolationViolation(
                    f"HOURLY SIGNAL REJECTION: Contract mismatch. Required hourly fields missing: {missing}"
                )
        elif isinstance(feature_names_or_df, dict):
            if feature_names_or_df.get("is_synthetic") is True or feature_names_or_df.get("is_pre_launch_synthetic") is True:
                raise SyntheticDataIsolationViolation("HOURLY SIGNAL REJECTION: Synthetic record rejected!")
        else:
            raise SyntheticDataIsolationViolation("HOURLY SIGNAL REJECTION: Unrecognized input format. Fail-closed.")

    @staticmethod
    def validate_for_execution_gateway(order_intent: Dict[str, Any]) -> None:
        """
        Trade Execution Gateway: Prohibits orders generated from synthetic signals.
        Must fail closed on missing or non-exchange provenance.
        """
        prov = order_intent.get("signal_provenance")
        if not prov or prov != ProvenanceClassification.AUTHENTIC_EXCHANGE.value:
            raise SyntheticDataIsolationViolation(
                f"EXECUTION REJECTED: Order intent contains unapproved or missing signal provenance: {prov}"
            )
        if order_intent.get("is_pre_launch") is True or order_intent.get("is_synthetic") is True:
            raise SyntheticDataIsolationViolation("EXECUTION REJECTED: Synthetic flag detected in order intent!")
