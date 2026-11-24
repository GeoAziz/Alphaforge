"""
AlphaForge Institutional Intelligence Platform
Cryptographic Utilities & Resource-Safe File Operations
Directive Reference: AF-DATA-001-SYNTHETIC-PIPELINE-IMPLEMENTATION-002 (DISC-DATA-018)
"""

import hashlib
import os


def compute_file_sha256(file_path: str, chunk_size: int = 65536) -> str:
    """
    Computes SHA-256 using context-managed streaming chunk reads.
    Guarantees immediate file descriptor cleanup without ResourceWarnings.
    """
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        while True:
            chunk = f.read(chunk_size)
            if not chunk:
                break
            hasher.update(chunk)
    return hasher.hexdigest()
