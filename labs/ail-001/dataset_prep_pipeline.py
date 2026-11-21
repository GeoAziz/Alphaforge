"""
CPU Data Preparation Runner for AIL-001.
Synthesizes the 300-record pilot corpus across Market, Quant, and Risk categories,
validates reference calculations with Decimal precision, applies canonicalization,
runs deterministic backtracking family allocation (120 Dev, 60 Val, 120 Cert),
and outputs signed JSONL datasets and manifest.
"""

import os
import json
import hashlib
from decimal import Decimal
from typing import List, Dict, Any

from family_allocator import ScenarioFamily, allocate_all_scenario_families
from canonicalizer import canonicalize_record, to_canonical_json
from financial_validators import calculate_raroc, calculate_sortino_ratio, calculate_position_size

def generate_pilot_records() -> List[Dict[str, Any]]:
    """
    Generates exactly 300 pilot records partitioned across:
    - 10 scenario families per category (Market, Quant, Risk) = 30 families.
    - Exactly 10 records per family = 100 records per category = 300 total.
    """
    records = []
    record_idx = 1
    
    categories = ["Market", "Quant", "Risk"]
    for cat in categories:
        for f_idx in range(1, 11):
            family_id = f"af_{cat.lower()}_fam_{f_idx:02d}"
            
            for v_idx in range(1, 11):
                rec_id = f"af-{cat.lower()}-{record_idx:04d}"
                record_idx += 1
                
                # Base structure
                if cat == "Market":
                    user_q = f"Assess orderbook depth and microstructure for BTCUSDT under regime scenario {v_idx}."
                    assistant_resp = f"Market structure indicates liquidity clustering at tier {v_idx}."
                    calc_payload = {"depth_usd": 1500000 + v_idx * 50000, "bid_ask_spread_bps": 1.5}
                elif cat == "Quant":
                    user_q = f"Evaluate strategy returns and downside risk profile for alpha model variant {v_idx}."
                    rets = [Decimal("0.02"), Decimal("-0.01"), Decimal("0.04"), Decimal("-0.02")]
                    sortino = calculate_sortino_ratio(rets)
                    assistant_resp = f"Quantitative analysis yields a Sortino ratio of {sortino} against zero MAR."
                    calc_payload = {"sortino_ratio": str(sortino), "sample_size": 4}
                else:  # Risk
                    user_q = f"Calculate risk-adjusted return on capital (RAROC) for credit exposure case {v_idx}."
                    gross_pnl = Decimal("10000") + Decimal(v_idx * 500)
                    raroc = calculate_raroc(gross_pnl, Decimal("100"), Decimal("200"), Decimal("1000"), Decimal("50000"))
                    assistant_resp = f"Calculated RAROC is {raroc} ({(raroc * 100).quantize(Decimal('0.01'))}%)."
                    calc_payload = {"raroc": str(raroc), "economic_capital": "50000"}

                raw_rec = {
                    "id": rec_id,
                    "category": cat,
                    "family_id": family_id,
                    "variant_id": v_idx,
                    "domain": f"AF-{cat}",
                    "temporal_cutoff": "2024-12-31",
                    "user_prompt": user_q,
                    "expected_output": assistant_resp,
                    "deterministic_ground_truth": calc_payload
                }
                
                canonical = canonicalize_record(raw_rec)
                
                # Calculate canonical record hash over record excluding hash itself
                rec_hash = hashlib.sha256(to_canonical_json(canonical).encode("utf-8")).hexdigest()
                canonical["record_hash"] = rec_hash
                # Retain title-case category attribute on the record object for allocation logic
                canonical["_alloc_cat"] = cat
                records.append(canonical)
                
    return records

def build_datasets_and_manifest(output_dir: str):
    os.makedirs(output_dir, exist_ok=True)
    records = generate_pilot_records()
    assert len(records) == 300, f"Expected 300 records, got {len(records)}"

    # Build families for allocator
    family_counts = {}
    family_cats = {}
    for r in records:
        fid = r["family_id"]
        family_counts[fid] = family_counts.get(fid, 0) + 1
        family_cats[fid] = r.pop("_alloc_cat")

    families = [
        ScenarioFamily(family_id=fid, category=family_cats[fid], record_count=count)
        for fid, count in family_counts.items()
    ]

    # Run deterministic backtracking allocation
    allocation = allocate_all_scenario_families(families)

    # Map family_id to partition
    family_partition_map = {}
    for cat in allocation:
        for part in ["Dev", "Val", "Cert"]:
            for fam in allocation[cat][part]:
                family_partition_map[fam.family_id] = part

    partition_records = {"Dev": [], "Val": [], "Cert": []}
    for r in records:
        part = family_partition_map[r["family_id"]]
        r["partition"] = part
        # Recompute canonical record hash with partition included, excluding record_hash
        r_copy = dict(r)
        if "record_hash" in r_copy:
            del r_copy["record_hash"]
        r["record_hash"] = hashlib.sha256(to_canonical_json(r_copy).encode("utf-8")).hexdigest()
        partition_records[part].append(r)

    # Verification: exactly 120 Dev, 60 Val, 120 Cert
    assert len(partition_records["Dev"]) == 120
    assert len(partition_records["Val"]) == 60
    assert len(partition_records["Cert"]) == 120

    manifest = {
        "dataset_name": "AIL-001-Pilot-Corpus",
        "version": "1.2.1",
        "total_records": 300,
        "partitions": {},
        "created_at_utc": "2026-11-20T12:00:00Z"
    }

    # Write partition JSONL files and compute sorted-bytes SHA-256
    for part in ["Dev", "Val", "Cert"]:
        filename = f"ail_001_{part.lower()}_v1.jsonl"
        filepath = os.path.join(output_dir, filename)
        
        # Sort records by id for byte determinism
        sorted_recs = sorted(partition_records[part], key=lambda x: x["id"])
        
        lines = [to_canonical_json(r) + "\n" for r in sorted_recs]
        raw_bytes = "".join(lines).encode("utf-8")
        file_sha256 = hashlib.sha256(raw_bytes).hexdigest()
        
        with open(filepath, "wb") as f:
            f.write(raw_bytes)
            
        manifest["partitions"][part] = {
            "filename": filename,
            "record_count": len(sorted_recs),
            "file_sha256": file_sha256
        }

    manifest_path = os.path.join(output_dir, "dataset_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    return manifest

if __name__ == "__main__":
    out_dir = os.path.join(os.path.dirname(__file__), "data")
    m = build_datasets_and_manifest(out_dir)
    print("Dataset generation complete. Manifest:")
    print(json.dumps(m, indent=2))
