"""
AlphaForge Institutional Intelligence Platform
Isolated Synthetic Data Ingestion Pipeline (WP-01 & WP-02)
Directive Reference: AF-DATA-001-SYNTHETIC-PIPELINE-IMPLEMENTATION-002
"""

import os
import json
from datetime import datetime
import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Any

from .contracts import (
    RAW_COLUMN_TO_ASSET_MAP,
    REAL_WORLD_LAUNCH_DATES,
    DatasetProvenanceRecord,
    ProvenanceClassification,
    TimestampSemantics
)
from .utils import compute_file_sha256

EXPECTED_SHA256 = "22a1548135f40cdc89a08e22d0ee14330253e00f8f6868ddc401548834ef990d"
EXPECTED_BYTES = 610818


class SyntheticIngestionPipeline:
    def __init__(self, source_csv_path: str, output_dir: str):
        self.source_csv_path = source_csv_path
        self.output_dir = output_dir
        os.makedirs(self.output_dir, exist_ok=True)

    def verify_source_integrity(self) -> Dict[str, Any]:
        """WP-01 & DISC-DATA-018: Verifies byte size and streaming SHA-256."""
        if not os.path.exists(self.source_csv_path):
            raise FileNotFoundError(f"Source file missing: {self.source_csv_path}")

        file_bytes = os.path.getsize(self.source_csv_path)
        computed_sha = compute_file_sha256(self.source_csv_path)

        if computed_sha != EXPECTED_SHA256:
            raise ValueError(f"SHA-256 mismatch! Expected {EXPECTED_SHA256}, got {computed_sha}")
        if file_bytes != EXPECTED_BYTES:
            raise ValueError(f"Byte count mismatch! Expected {EXPECTED_BYTES}, got {file_bytes}")

        return {
            "source_path": self.source_csv_path,
            "size_bytes": file_bytes,
            "sha256": computed_sha,
            "status": "VERIFIED_AUTHENTIC"
        }

    def ingest_and_normalize(self) -> Tuple[pd.DataFrame, Dict[str, Any]]:
        """
        WP-01 & WP-02:
        Ingests CSV, verifies schema, normalizes to canonical long format,
        enforces date-only semantics (DISC-DATA-009), tags weekend gold
        observations (DISC-DATA-011), tags pre-launch synthetic intervals (DISC-DATA-017),
        and attaches persistent provenance metadata.
        """
        integrity = self.verify_source_integrity()
        df_raw = pd.read_csv(self.source_csv_path)

        # Validate columns
        required_cols = ["Date"] + list(RAW_COLUMN_TO_ASSET_MAP.keys())
        missing_cols = [c for c in required_cols if c not in df_raw.columns]
        if missing_cols:
            raise ValueError(f"Missing required columns in CSV: {missing_cols}")

        # Check nulls and duplicates in raw file
        if df_raw.isnull().sum().sum() > 0:
            raise ValueError("Raw CSV contains unexpected null values")
        if df_raw["Date"].duplicated().sum() > 0:
            raise ValueError("Raw CSV contains duplicate Date timestamps")

        # Normalize Date column: strictly preserve ISO-8601 YYYY-MM-DD (DISC-DATA-009)
        df_raw["parsed_date"] = pd.to_datetime(df_raw["Date"], format="%Y-%m-%d", errors="raise")
        df_raw = df_raw.sort_values("parsed_date").reset_index(drop=True)

        long_records: List[Dict[str, Any]] = []
        provenance = DatasetProvenanceRecord()

        for _, row in df_raw.iterrows():
            obs_date_str = str(row["Date"])  # Explicit string 'YYYY-MM-DD'
            p_dt = row["parsed_date"]
            day_name = p_dt.day_name()
            is_weekend = day_name in ["Saturday", "Sunday"]

            for raw_col, asset_symbol in RAW_COLUMN_TO_ASSET_MAP.items():
                val = float(row[raw_col])
                if not np.isfinite(val) or val <= 0:
                    raise ValueError(f"Invalid non-positive or non-finite price for {asset_symbol} on {obs_date_str}: {val}")

                # DISC-DATA-017: Pre-launch synthetic flag
                real_launch = REAL_WORLD_LAUNCH_DATES[asset_symbol]
                is_pre_launch = obs_date_str < real_launch

                long_records.append({
                    "observation_date": obs_date_str,
                    "asset_symbol": asset_symbol,
                    "close_usd": val,
                    "day_of_week": day_name,
                    "is_weekend_observation": is_weekend,
                    "is_pre_launch_synthetic": is_pre_launch,
                    # Provenance attributes (WP-02)
                    "dataset_id": provenance.dataset_id,
                    "source_name": provenance.source_name,
                    "source_file_sha256": provenance.source_file_sha256,
                    "provenance_type": provenance.provenance_type.value,
                    "license_type": provenance.license_type,
                    "is_synthetic": True,
                    "timestamp_semantics": TimestampSemantics.DATE_ONLY.value,
                    "feature_version": provenance.feature_version,
                    "transformation_version": provenance.transformation_version,
                })

        df_long = pd.DataFrame(long_records)

        # Save normalized parquet and summary (context-managed SHA256)
        norm_parquet_path = os.path.join(self.output_dir, "synthetic_market_daily_normalized.parquet")
        df_long.to_parquet(norm_parquet_path, index=False)
        parquet_sha = compute_file_sha256(norm_parquet_path)

        summary = {
            "integrity": integrity,
            "total_observations": len(df_long),
            "unique_dates": len(df_raw),
            "date_range": [df_long["observation_date"].min(), df_long["observation_date"].max()],
            "asset_symbols": sorted(df_long["asset_symbol"].unique().tolist()),
            "normalized_parquet_path": norm_parquet_path,
            "normalized_parquet_sha256": parquet_sha,
        }

        with open(os.path.join(self.output_dir, "ingestion_manifest.json"), "w") as f:
            json.dump(summary, f, indent=2)

        return df_long, summary
