import hashlib
import json
import os
import subprocess
from pathlib import Path


CERTIFICATION_FILES = [
    "labs/ail-001/data/ail_001_cert_v1.jsonl",
    "labs/ail-001/data_expanded/af_fincorpus_expanded_cert.jsonl",
]


def sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def audit(root: str = ".") -> dict:
    root_path = Path(root)
    files = []
    tracking_errors = []
    ignore_errors = []

    for relative in CERTIFICATION_FILES:
        path = root_path / relative
        if not path.exists():
            continue
        files.append({"path": relative, "sha256": sha256(str(path)), "bytes": path.stat().st_size})
        tracked = subprocess.run(
            ["git", "ls-files", "--error-unmatch", relative],
            cwd=root,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        ).returncode == 0
        if tracked:
            tracking_errors.append(relative)

        ignored = subprocess.run(
            ["git", "check-ignore", "-q", relative],
            cwd=root,
        ).returncode == 0
        if not ignored:
            ignore_errors.append(relative)

    return {
        "plaintext_files": files,
        "plaintext_tracked_by_git": tracking_errors,
        "plaintext_not_ignored": ignore_errors,
        "remote_gpu_source_allowed": False,
        "cloud_sync_authorized": False,
        "notebook_upload_authorized": False,
        "ordinary_training_source": False,
        "custody_status": "PASS" if files and not tracking_errors and not ignore_errors else "FAIL",
    }


if __name__ == "__main__":
    print(json.dumps(audit(), indent=2))
