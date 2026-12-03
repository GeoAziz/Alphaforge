"""Tests for /api/v1/reviewer governance & workflow endpoints."""

import sys
from pathlib import Path

from fastapi import FastAPI
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from routes.reviewer_routes import router  # noqa: E402

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_overview_and_dynamic_turnaround():
    res = client.get("/api/v1/reviewer/overview")
    assert res.status_code == 200
    data = res.json()
    assert data["reviewer"]["id"] == "REV-0042"
    assert isinstance(data["kpis"]["avg_turnaround_days"], float)


def test_approval_blocked_until_manual_gate_verified():
    # SUB-2048 has an unverified manual gate (G4)
    res = client.post(
        "/api/v1/reviewer/submissions/SUB-2048/decision",
        json={"outcome": "approve", "rationale": "All metrics look strong and ready for release."},
    )
    assert res.status_code == 400
    assert "G4" in res.json()["detail"]

    # Verify G4 manually with attestation + note
    v_res = client.post(
        "/api/v1/reviewer/submissions/SUB-2048/gates/G4/verify",
        json={"attested": True, "note": "Independently verified EVD-BT-03 slippage assumptions."},
    )
    assert v_res.status_code == 200
    assert v_res.json()["gate"]["verification_status"] == "verified"
    assert v_res.json()["gate"]["outcome"] == "passed"
    assert v_res.json()["blocking_gates"] == []


def test_conflict_self_certification_prohibited_and_independent_confirm():
    # Self-certification by Dr. Amara Okafor must be rejected
    res = client.post(
        "/api/v1/reviewer/submissions/SUB-2054/conflict/resolve",
        json={"decision": "clear", "rationale": "Clearing my own conflict.", "officer": "Dr. Amara Okafor"},
    )
    assert res.status_code == 403

    # Independent Governance Officer confirms conflict -> blocked + returned to pool
    res2 = client.post(
        "/api/v1/reviewer/submissions/SUB-2054/conflict/resolve",
        json={"decision": "confirm", "rationale": "Confirmed prior consulting relationship.", "officer": "E. Vance (Governance Lead)"},
    )
    assert res2.status_code == 200
    assert res2.json()["conflict"] == "blocked"
    assert res2.json()["assignment"] == "pool"


def test_appeal_resolution_synchronizes_submission_and_audit():
    claim_res = client.post("/api/v1/reviewer/appeals/APL-301/claim")
    assert claim_res.status_code == 200

    res = client.post(
        "/api/v1/reviewer/appeals/APL-301/resolve",
        json={"outcome": "overturned", "rationale": "Updated slippage model resolves prior drawdown concern."},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["appeal"]["status"] == "resolved"
    assert body["submission"]["status"] == "approved"
    assert body["submission"]["original_decision"] == "changes-requested"


def test_listing_flag_synchronizes_status_severity_and_kpis():
    flag_res = client.post("/api/v1/reviewer/listings/LST-901/flag")
    assert flag_res.status_code == 200
    assert flag_res.json()["status"] == "flagged"
    assert flag_res.json()["severity"] == "warning"

    kpis = client.get("/api/v1/reviewer/listings").json()["kpis"]
    assert kpis["open_alerts"] >= 2
