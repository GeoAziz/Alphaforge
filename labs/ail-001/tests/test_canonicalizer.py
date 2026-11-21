"""
Unit tests for field-specific canonicalization and artifact verification.
"""

import pytest
from canonicalizer import canonicalize_record, to_canonical_json
from artifact_verifier import verify_artifact_bytes, UpstreamIntegrityFailure

def test_canonicalize_preserves_table_whitespace():
    record = {
        "symbol": "  btcusdt  ",
        "category": "  MARKET_STRUCTURE  ",
        "balance_sheet_table": "    Asset    |    Liab    \n    $100     |    $50     ",
        "prompt": "   Explain VaR:\n    Step 1   "
    }
    canonical = canonicalize_record(record)
    assert canonical["symbol"] == "BTCUSDT"
    assert canonical["category"] == "market_structure"
    assert canonical["balance_sheet_table"] == "    Asset    |    Liab    \n    $100     |    $50     "
    assert canonical["prompt"] == "   Explain VaR:\n    Step 1   "

def test_to_canonical_json_determinism():
    r1 = {"b": 2, "a": 1}
    r2 = {"a": 1, "b": 2}
    assert to_canonical_json(r1) == to_canonical_json(r2)
    assert to_canonical_json(r1) == '{"a":1,"b":2}'

def test_artifact_verification_match():
    content = b"sample_benchmark_content"
    import hashlib
    digest = hashlib.sha256(content).hexdigest()
    res = verify_artifact_bytes("art_1", content, digest)
    assert res.is_verified is True
    assert res.actual_sha256 == digest

def test_artifact_verification_mismatch_raises():
    content = b"sample_benchmark_content"
    with pytest.raises(UpstreamIntegrityFailure):
        verify_artifact_bytes("art_1", content, "0000000000000000000000000000000000000000000000000000000000000000")
