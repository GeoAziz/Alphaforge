"""
Expected-vs-Actual Upstream Artifact Verification Protocol for AIL-001.
Validates SHA-256 digests against pre-registered manifests before ingestion.
"""

import hashlib
import json
from dataclasses import dataclass
from typing import Dict, Any, List

@dataclass
class ArtifactVerificationResult:
    artifact_id: str
    expected_sha256: str
    actual_sha256: str
    byte_count: int
    is_verified: bool

class UpstreamIntegrityFailure(Exception):
    """Raised when an artifact's actual SHA-256 does not match its expected digest."""
    pass

def verify_artifact_bytes(
    artifact_id: str,
    raw_bytes: bytes,
    expected_sha256: str
) -> ArtifactVerificationResult:
    """Verifies artifact bytes against an expected SHA-256 digest."""
    actual_sha256 = hashlib.sha256(raw_bytes).hexdigest()
    is_verified = (actual_sha256.lower() == expected_sha256.lower())
    
    result = ArtifactVerificationResult(
        artifact_id=artifact_id,
        expected_sha256=expected_sha256,
        actual_sha256=actual_sha256,
        byte_count=len(raw_bytes),
        is_verified=is_verified
    )
    
    if not is_verified:
        raise UpstreamIntegrityFailure(
            f"Artifact '{artifact_id}' integrity violation! "
            f"Expected SHA-256: {expected_sha256}, Actual: {actual_sha256}"
        )
        
    return result
