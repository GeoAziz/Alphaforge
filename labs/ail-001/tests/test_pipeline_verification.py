"""
Pipeline verification test suite for AIL-001 dataset preparation outputs.
Asserts record counts, partition boundaries, hash integrity, and field formats.
"""

import os
import json
import hashlib
import pytest

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "data")

def test_manifest_structure_and_hashes():
    manifest_path = os.path.join(DATA_DIR, "dataset_manifest.json")
    assert os.path.exists(manifest_path)
    
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
        
    assert manifest["total_records"] == 300
    assert "Dev" in manifest["partitions"]
    assert "Val" in manifest["partitions"]
    assert "Cert" in manifest["partitions"]
    
    assert manifest["partitions"]["Dev"]["record_count"] == 120
    assert manifest["partitions"]["Val"]["record_count"] == 60
    assert manifest["partitions"]["Cert"]["record_count"] == 120

    # Verify actual file byte SHA-256 against manifest
    for part, pinfo in manifest["partitions"].items():
        filepath = os.path.join(DATA_DIR, pinfo["filename"])
        assert os.path.exists(filepath)
        with open(filepath, "rb") as f:
            actual_sha = hashlib.sha256(f.read()).hexdigest()
        assert actual_sha == pinfo["file_sha256"], f"Byte mismatch on {pinfo['filename']}"

def test_partition_records_and_family_isolation():
    manifest_path = os.path.join(DATA_DIR, "dataset_manifest.json")
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
        
    seen_ids = set()
    family_to_part = {}
    
    for part, pinfo in manifest["partitions"].items():
        filepath = os.path.join(DATA_DIR, pinfo["filename"])
        with open(filepath, "r", encoding="utf-8") as f:
            lines = f.readlines()
            assert len(lines) == pinfo["record_count"]
            
            for line in lines:
                record = json.loads(line)
                rec_id = record["id"]
                assert rec_id not in seen_ids, f"Duplicate record id: {rec_id}"
                seen_ids.add(rec_id)
                
                # Check partition attribute
                assert record["partition"] == part
                
                # Check family isolation: a family cannot belong to more than one partition
                fam_id = record["family_id"]
                if fam_id in family_to_part:
                    assert family_to_part[fam_id] == part, f"Family {fam_id} leaked across partitions!"
                else:
                    family_to_part[fam_id] = part
                    
                # Check record hash matches
                declared_hash = record["record_hash"]
                rec_copy = dict(record)
                del rec_copy["record_hash"]
                from canonicalizer import to_canonical_json
                recomputed_hash = hashlib.sha256(to_canonical_json(rec_copy).encode("utf-8")).hexdigest()
                assert declared_hash == recomputed_hash, f"Record hash corrupted in {rec_id}"

    assert len(seen_ids) == 300
    assert len(family_to_part) == 30
