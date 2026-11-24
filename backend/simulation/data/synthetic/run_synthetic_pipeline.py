#!/usr/bin/env python3
"""
AlphaForge Institutional Intelligence Platform
Synthetic Market Data Pipeline Execution Runner
Directive Reference: AF-DATA-001-SYNTHETIC-PIPELINE-IMPLEMENTATION-002
"""

import sys
import os
import json
import hashlib
from backend.simulation.data.synthetic.ingestion import SyntheticIngestionPipeline
from backend.simulation.data.synthetic.features import DailySyntheticFeatureEngine
from backend.simulation.data.synthetic.contracts import DAILY_SYNTHETIC_FEATURE_REGISTRY

DEFAULT_SOURCE = "/home/kernelghost/.cache/kagglehub/datasets/muhamedumarjamil/crypto-and-gold-prices-dataset-20152025/versions/1/Crypto Data Since 2015.csv"
DEFAULT_TARGET_DIR = "/home/kernelghost/Parrot-Dev/Dev/Done/alphaforge/data/synthetic_quarantine"


def run_pipeline():
    print("=" * 80)
    print("AlphaForge Synthetic Pipeline (AF-DATA-001) Execution")
    print("=" * 80)

    # 1. Ingestion & Normalization
    print(f"\n[1/3] Ingesting and validating source: {DEFAULT_SOURCE}")
    ingestion = SyntheticIngestionPipeline(DEFAULT_SOURCE, DEFAULT_TARGET_DIR)
    norm_df, ingest_summary = ingestion.ingest_and_normalize()
    print(f"      Source Verified: SHA256={ingest_summary['integrity']['sha256'][:16]}...")
    print(f"      Normalized Rows: {len(norm_df)} (8 assets * 3858 dates)")
    print(f"      Normalized Output: {ingest_summary['normalized_parquet_path']}")

    # 2. Daily Feature Engineering
    print(f"\n[2/3] Computing daily causal feature registry ({len(DAILY_SYNTHETIC_FEATURE_REGISTRY)} features)...")
    feature_engine = DailySyntheticFeatureEngine(norm_df, DEFAULT_TARGET_DIR)
    features_df, feature_manifest = feature_engine.compute_all_and_save()
    print(f"      Feature Matrix Rows: {len(features_df)}")
    print(f"      Feature Output: {feature_manifest['output_parquet']}")
    print(f"      Parquet SHA256: {feature_manifest['sha256']}")

    # 3. Data Dictionary Generation
    dict_path = os.path.join(DEFAULT_TARGET_DIR, "synthetic_data_dictionary.json")
    with open(dict_path, "w") as f:
        json.dump(DAILY_SYNTHETIC_FEATURE_REGISTRY, f, indent=2)
    print(f"\n[3/3] Emitted Data Dictionary: {dict_path}")

    print("\nSUCCESS: Synthetic pipeline completed and quarantined successfully.")


if __name__ == "__main__":
    run_pipeline()
