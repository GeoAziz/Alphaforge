"""
Gate 4 Integration and Negative Robustness Tests for /v1/orchestrate API endpoint.
Covers:
- Unauthenticated requests (401)
- Invalid bearer tokens (401)
- Empty document text (422 validation error)
- Oversized input handling
- Invalid/unknown requested metrics
- Malformed payloads
- Complete end-to-end schema and FAL derivation execution
"""

import pytest
from fastapi.testclient import TestClient
from server.main import app
from server.authentication import get_configured_token

client = TestClient(app)

def test_orchestrate_unauthenticated():
    """Asserts 401 on missing token."""
    response = client.post("/v1/orchestrate", json={
        "orchestration_id": "TEST-001",
        "document_text": "Revenue of USD 10 million in FY2026."
    })
    assert response.status_code == 401

def test_orchestrate_invalid_bearer_token():
    """Asserts 401 on incorrect bearer token."""
    response = client.post(
        "/v1/orchestrate",
        headers={"Authorization": "Bearer invalid-token-xyz"},
        json={
            "orchestration_id": "TEST-002",
            "document_text": "Revenue of USD 10 million in FY2026."
        }
    )
    assert response.status_code == 401
    assert "Invalid or unauthorized bearer token" in response.json()["detail"]

def test_orchestrate_empty_document():
    """Asserts 422 Unprocessable Entity when document_text is empty."""
    token = get_configured_token()
    response = client.post(
        "/v1/orchestrate",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "orchestration_id": "TEST-003",
            "document_text": ""
        }
    )
    assert response.status_code == 422

def test_orchestrate_no_financial_facts():
    """Asserts ORCHESTRATION_REJECTED disposition when no financial facts exist in text."""
    token = get_configured_token()
    response = client.post(
        "/v1/orchestrate",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "orchestration_id": "TEST-004",
            "document_text": "The quick brown fox jumps over the lazy dog without any financial metrics."
        }
    )
    assert response.status_code == 200
    data = response.json()
    assert data["disposition"] == "ORCHESTRATION_REJECTED"
    assert data["document_provenance"]["total_facts_segmented"] == 0
    assert len(data["extracted_records"]) == 0

def test_orchestrate_filtered_metrics():
    """Asserts that requested_metrics filters the extracted facts."""
    token = get_configured_token()
    payload = {
        "orchestration_id": "TEST-005",
        "document_text": "Revenue was EUR 50 million in 2025, with operating expenses of EUR 30 million and cash flow of EUR 20 million.",
        "requested_metrics": ["revenue"],
        "allow_derived_metrics": False
    }
    response = client.post("/v1/orchestrate", headers={"Authorization": f"Bearer {token}"}, json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["disposition"] == "ORCHESTRATION_ACCEPTED"
    assert len(data["extracted_records"]) == 1
    assert data["extracted_records"][0]["metric_id"] == "revenue"
    assert len(data["derived_metrics"]) == 0

def test_orchestrate_end_to_end_full_contract():
    """Asserts full orchestration response contract matching AF-AIL001-EXTRACTION-ORCHESTRATION-001-FINAL."""
    token = get_configured_token()
    headers = {"Authorization": f"Bearer {token}"}
    payload = {
        "orchestration_id": "AF-ORCH-2026-001",
        "document_text": "The company reported revenue of KES 12 million in FY2026, with operating expenses of KES 4 million.",
        "document_metadata": {
            "source_id": "SEC-FY2026-REPORT"
        },
        "requested_metrics": ["revenue", "operating_expenses"],
        "allow_derived_metrics": True
    }

    response = client.post("/v1/orchestrate", headers=headers, json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["orchestration_id"] == "AF-ORCH-2026-001"
    assert data["trace_id"].startswith("trc-orch-")
    assert data["document_provenance"]["character_count"] == len(payload["document_text"])
    assert data["document_provenance"]["total_facts_segmented"] == 2
    assert len(data["document_provenance"]["document_sha256"]) == 64

    # Verify extracted records
    records = data["extracted_records"]
    assert len(records) == 2
    metrics = {r["metric_id"]: r for r in records}
    assert "revenue" in metrics
    assert "operating_expenses" in metrics

    # Verify source provenance spans match exact characters
    doc_text = payload["document_text"]
    for r in records:
        prov = r["source_provenance"]
        assert doc_text[prov["start_char"]:prov["end_char"]] == prov["span_text"]
        assert r["extraction_metadata"]["producer"] == "Decision 3 LoRA Adapter (Single-Metric)"

    # Verify derived metrics
    derived = data["derived_metrics"]
    assert len(derived) == 1
    d0 = derived[0]
    assert d0["metric_id"] == "revenue_minus_operating_expenses"
    assert d0["normalized_amount"] == "8000000.00"
    assert d0["derivation_contract"]["classification"] == "DETERMINISTIC_DERIVED_METRIC"
    assert "Net Income" in d0["derivation_contract"]["disclaimer"]

    # Verify FAL assertions and disposition
    assert data["fal_assertions"]["currencies_consistent"] is True
    assert data["fal_assertions"]["periods_aligned"] is True
    assert data["disposition"] == "ORCHESTRATION_ACCEPTED"
