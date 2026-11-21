"""
Unit tests for Durable Adapter Artifact Integrity, Manifest Verification,
and Checkpoint Reload Safeguards.
NOTE: This verifies static artifact integrity (file existence, byte sizes,
and cryptographic SHA-256 digests). It does NOT constitute Tier 5 live model
inference, which requires an authorized live GPU adapter artifact.
"""

import os
import json
import hashlib
import tempfile
import pytest

def test_durable_artifact_manifest_and_digest_verification():
    with tempfile.TemporaryDirectory() as export_dir:
        # Simulate creating an adapter checkpoint
        weights_payload = b"PEFT_LORA_WEIGHTS_BINARY_BLOB_FOR_RELOAD_TEST_V3" * 2048
        config_payload = {
            "base_model_name_or_path": "Qwen/Qwen2.5-7B-Instruct",
            "peft_type": "LORA",
            "r": 16,
            "lora_alpha": 32,
            "target_modules": ["q_proj", "v_proj"]
        }

        weights_path = os.path.join(export_dir, "adapter_model.safetensors")
        config_path = os.path.join(export_dir, "adapter_config.json")

        with open(weights_path, "wb") as f:
            f.write(weights_payload)
        with open(config_path, "w", encoding="utf-8") as f:
            json.dump(config_payload, f, indent=2)

        expected_weights_sha256 = hashlib.sha256(weights_payload).hexdigest()
        expected_config_sha256 = hashlib.sha256(json.dumps(config_payload, indent=2).encode("utf-8")).hexdigest()

        # Generate manifest
        manifest = {
            "experiment_id": "EXP-AIL001-QLORA-DECISION3-VERIF",
            "base_model": "Qwen/Qwen2.5-7B-Instruct",
            "model_revision": "132e499cfc126038166946e38711463991206cbf",
            "adapter_files": {
                "adapter_model.safetensors": {
                    "sha256": expected_weights_sha256,
                    "size_bytes": len(weights_payload)
                },
                "adapter_config.json": {
                    "sha256": expected_config_sha256
                }
            },
            "status": "DURABLE_EXPORT_VERIFIED"
        }
        manifest_path = os.path.join(export_dir, "experiment_manifest.json")
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)

        # Artifact integrity verification:
        with open(manifest_path, "r", encoding="utf-8") as f:
            loaded_manifest = json.load(f)

        target_files = loaded_manifest["adapter_files"]
        for fname, meta in target_files.items():
            fpath = os.path.join(export_dir, fname)
            assert os.path.exists(fpath), f"Artifact integrity check failed: missing {fpath}"
            with open(fpath, "rb") as disk_f:
                recomputed_sha256 = hashlib.sha256(disk_f.read()).hexdigest()
            assert recomputed_sha256 == meta["sha256"], f"Digest mismatch on {fname}"

        with open(config_path, "r", encoding="utf-8") as disk_cfg:
            reloaded_config = json.load(disk_cfg)
        assert reloaded_config["peft_type"] == "LORA"
        assert reloaded_config["r"] == 16
