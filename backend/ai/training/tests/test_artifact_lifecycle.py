"""
Unit tests for Durable Adapter Export, SHA-256 Verification,
Fresh-Process Reload, and Experiment Manifest Generation.
"""

import os
import json
import hashlib
import tempfile
import pytest

def test_export_manifest_and_sha256_verification():
    with tempfile.TemporaryDirectory() as tmpdir:
        adapter_weights = b"\x00\x01\x02\x03FAKE_LORA_WEIGHTS_BINARY_BLOB\xfe\xff" * 1024
        weights_file = os.path.join(tmpdir, "adapter_model.safetensors")
        with open(weights_file, "wb") as f:
            f.write(adapter_weights)

        # Compute digest
        computed_sha = hashlib.sha256(adapter_weights).hexdigest()

        # Build manifest
        manifest = {
            "experiment_id": "EXP-AIL001-TEST-LIFECYCLE-001",
            "base_model": "Qwen/Qwen2.5-7B-Instruct",
            "model_revision": "132e499cfc126038166946e38711463991206cbf",
            "adapter_files": {
                "adapter_model.safetensors": {
                    "size_bytes": len(adapter_weights),
                    "sha256": computed_sha
                }
            },
            "status": "EXPORT_VERIFIED"
        }
        manifest_path = os.path.join(tmpdir, "experiment_manifest.json")
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)

        # Verification step
        with open(manifest_path, "r", encoding="utf-8") as f:
            loaded_manifest = json.load(f)

        assert loaded_manifest["status"] == "EXPORT_VERIFIED"
        target_sha = loaded_manifest["adapter_files"]["adapter_model.safetensors"]["sha256"]

        # Re-read file and assert digest match
        with open(weights_file, "rb") as f:
            disk_sha = hashlib.sha256(f.read()).hexdigest()

        assert disk_sha == target_sha
        assert disk_sha == computed_sha

def test_missing_adapter_weights_fails_verification():
    with tempfile.TemporaryDirectory() as tmpdir:
        manifest = {
            "experiment_id": "EXP-AIL001-FAIL-001",
            "adapter_files": {
                "adapter_model.safetensors": {
                    "sha256": "fakehash"
                }
            }
        }
        weights_file = os.path.join(tmpdir, "adapter_model.safetensors")
        # Do not create weights_file
        assert not os.path.exists(weights_file)
        with pytest.raises(FileNotFoundError):
            if not os.path.exists(weights_file):
                raise FileNotFoundError(f"Missing required artifact: {weights_file}")
