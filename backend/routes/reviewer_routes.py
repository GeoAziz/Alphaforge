"""FastAPI router for the AlphaForge Reviewer Studio (/api/v1/reviewer)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Literal, Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/reviewer", tags=["reviewer"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _corr_id() -> str:
    return f"corr-{uuid4().hex[:6]}"


def _audit_id(seq_base: int = 7100) -> str:
    return f"AUD-{seq_base + (uuid4().int % 899)}"


# ---------------------------------------------------------------------------
# Pydantic Request Models
# ---------------------------------------------------------------------------

class ManualGateVerifyRequest(BaseModel):
    attested: bool = True
    note: str = Field(..., min_length=10)


class ConflictResolveRequest(BaseModel):
    decision: Literal["clear", "confirm"]
    rationale: str = Field(..., min_length=10)
    officer: str = "E. Vance (Governance Lead)"


class ReassignRequest(BaseModel):
    target_reviewer: str = Field(..., min_length=2)
    reason: str = Field(..., min_length=10)


class DecisionRequest(BaseModel):
    outcome: Literal["approve", "changes", "reject"]
    rationale: str = Field(..., min_length=20)
    actions: List[str] = Field(default_factory=list)
    policy_ref: str = ""
    evidence_ref: str = ""


class AppealResolveRequest(BaseModel):
    outcome: Literal["upheld", "overturned", "return"]
    rationale: str = Field(..., min_length=20)
    notes: str = ""


class DeclarationCreateRequest(BaseModel):
    type: str = Field(..., min_length=2)
    desc: str = Field(..., min_length=5)


class SettingsPatchRequest(BaseModel):
    notifications: Optional[Dict[str, bool]] = None
    reduced_motion: Optional[bool] = None
    default_page_size: Optional[int] = None


# ---------------------------------------------------------------------------
# Seeded In-Memory Reviewer State
# ---------------------------------------------------------------------------

def _seed_gates(sharpe: float, max_dd: float, has_manual: bool = False, has_fail: bool = False) -> List[Dict[str, Any]]:
    return [
        {
            "id": "G1",
            "name": "Minimum Sharpe Ratio",
            "threshold": ">= 1.50",
            "observed": f"{sharpe:.2f}",
            "method": "automated",
            "verification_status": "failed" if has_fail and sharpe < 1.5 else "verified",
            "outcome": "failed" if has_fail and sharpe < 1.5 else "passed",
            "ref": "EVD-MET-01",
        },
        {
            "id": "G2",
            "name": "Maximum Drawdown",
            "threshold": "<= 15.0%",
            "observed": f"{max_dd:.1f}%",
            "method": "automated",
            "verification_status": "failed" if max_dd > 15.0 else "verified",
            "outcome": "failed" if max_dd > 15.0 else "passed",
            "ref": "EVD-MET-02",
        },
        {
            "id": "G3",
            "name": "Out-of-Sample Period",
            "threshold": ">= 6 months",
            "observed": "18 months",
            "method": "automated",
            "verification_status": "verified",
            "outcome": "passed",
            "ref": "EVD-BT-01",
        },
        {
            "id": "G4",
            "name": "Cost & Slippage Model",
            "threshold": "Independent check",
            "observed": "2x baseline modeled",
            "method": "manual",
            "verification_status": "unverified" if has_manual else "verified",
            "outcome": "unverified" if has_manual else "passed",
            "ref": "EVD-BT-03",
        },
    ]


_REVIEWER_STATE: Dict[str, Any] = {
    "reviewer": {
        "id": "REV-0042",
        "name": "Dr. Amara Okafor",
        "initials": "AO",
        "role": "Senior Quantitative Reviewer",
        "status": "Active",
        "mfa": "Enabled (Hardware Key)",
        "expertise": ["Quantitative", "Momentum", "Mean Reversion", "Volatility"],
        "specializations": ["Crypto", "Equities", "Multi-Asset"],
        "declarations": [
            {"type": "Creator exclusion", "desc": "Nova Quant Labs (2024 consulting)", "locked": True},
            {"type": "Strategy exclusion", "desc": "SUB-2053 (co-authorship)", "locked": True},
            {"type": "Prior authorship", "desc": "1 co-authored paper (2019)", "locked": True},
        ],
    },
    "submissions": [
        {
            "id": "SUB-2048",
            "name": "BTC Quantitative Strategy",
            "creator": "Nova Quant Labs",
            "creator_id": "CR-112",
            "category": "Quantitative",
            "asset_class": "Crypto",
            "version": "v2.3",
            "submitted": "2026-11-28T14:22:00Z",
            "status": "in-review",
            "assignment": "me",
            "assigned_reviewer": "Dr. Amara Okafor",
            "sla_hours": 46,
            "sla_status": "ok",
            "conflict": "clear",
            "priority": "high",
            "metrics": {"sharpe": 2.18, "sortino": 2.85, "max_dd": 8.4, "total_return": 112.4, "win_rate": 61.2, "profit_factor": 1.88, "trades": 412},
            "gates": _seed_gates(2.18, 8.4, has_manual=True, has_fail=False),
            "disclosures": {"ownership": "Original author (sole)", "conflicts": "None"},
        },
        {
            "id": "SUB-2049",
            "name": "ETH Momentum Strategy",
            "creator": "Helix Capital",
            "creator_id": "CR-087",
            "category": "Momentum",
            "asset_class": "Crypto",
            "version": "v1.1",
            "submitted": "2026-11-25T09:10:00Z",
            "status": "changes-requested",
            "assignment": "me",
            "assigned_reviewer": "Dr. Amara Okafor",
            "sla_hours": 8,
            "sla_status": "approaching",
            "conflict": "clear",
            "priority": "medium",
            "metrics": {"sharpe": 1.32, "sortino": 1.71, "max_dd": 16.8, "total_return": 64.1, "win_rate": 53.0, "profit_factor": 1.24, "trades": 288},
            "gates": _seed_gates(1.32, 16.8, has_manual=False, has_fail=True),
            "disclosures": {"ownership": "Original author", "conflicts": "None"},
        },
        {
            "id": "SUB-2050",
            "name": "Multi-Asset Mean Reversion",
            "creator": "Meridian Systems",
            "creator_id": "CR-201",
            "category": "Mean Reversion",
            "asset_class": "Multi-Asset",
            "version": "v3.0",
            "submitted": "2026-11-27T11:40:00Z",
            "status": "available",
            "assignment": "pool",
            "assigned_reviewer": None,
            "sla_hours": 72,
            "sla_status": "ok",
            "conflict": "clear",
            "priority": "medium",
            "metrics": {"sharpe": 1.89, "sortino": 2.41, "max_dd": 9.8, "total_return": 74.5, "win_rate": 64.1, "profit_factor": 1.65, "trades": 530},
            "gates": _seed_gates(1.89, 9.8, has_manual=False, has_fail=False),
            "disclosures": {"ownership": "Team (3 authors)", "conflicts": "None"},
        },
        {
            "id": "SUB-2053",
            "name": "Equity Momentum Portfolio",
            "creator": "Northwind Capital",
            "creator_id": "CR-411",
            "category": "Momentum",
            "asset_class": "Equities",
            "version": "v1.0",
            "submitted": "2026-11-29T13:48:00Z",
            "status": "available",
            "assignment": "pool",
            "assigned_reviewer": None,
            "sla_hours": 60,
            "sla_status": "ok",
            "conflict": "blocked",
            "priority": "high",
            "metrics": {"sharpe": 1.94, "sortino": 2.60, "max_dd": 9.2, "total_return": 96.4, "win_rate": 57.1, "profit_factor": 1.72, "trades": 144},
            "gates": _seed_gates(1.94, 9.2, has_manual=False, has_fail=False),
            "disclosures": {"ownership": "Original", "conflicts": "Reviewer co-authorship on prior research"},
        },
        {
            "id": "SUB-2054",
            "name": "Crypto Arbitrage Research",
            "creator": "Nova Quant Labs",
            "creator_id": "CR-112",
            "category": "Arbitrage",
            "asset_class": "Crypto",
            "version": "v0.9",
            "submitted": "2026-11-30T07:15:00Z",
            "status": "available",
            "assignment": "pool",
            "assigned_reviewer": None,
            "sla_hours": 66,
            "sla_status": "ok",
            "conflict": "potential",
            "priority": "medium",
            "metrics": {"sharpe": 2.41, "sortino": 3.20, "max_dd": 5.4, "total_return": 38.2, "win_rate": 74.2, "profit_factor": 2.14, "trades": 2310},
            "gates": _seed_gates(2.41, 5.4, has_manual=False, has_fail=False),
            "disclosures": {"ownership": "Nova Quant Labs", "conflicts": "Prior paid consulting (2024)"},
        },
        {
            "id": "SUB-2055",
            "name": "Commodity Breakout Strategy",
            "creator": "Terra Firma",
            "creator_id": "CR-078",
            "category": "Breakout",
            "asset_class": "Commodities",
            "version": "v2.1",
            "submitted": "2026-11-18T10:00:00Z",
            "status": "approved",
            "assignment": "me",
            "assigned_reviewer": "Dr. Amara Okafor",
            "sla_hours": 0,
            "sla_status": "ok",
            "conflict": "clear",
            "priority": "low",
            "metrics": {"sharpe": 1.58, "sortino": 2.05, "max_dd": 12.4, "total_return": 48.2, "win_rate": 51.2, "profit_factor": 1.48, "trades": 186},
            "gates": _seed_gates(1.58, 12.4, has_manual=False, has_fail=False),
            "disclosures": {"ownership": "Original", "conflicts": "None"},
        },
    ],
    "appeals": [
        {
            "id": "APL-301",
            "submission_id": "SUB-2049",
            "strategy_name": "ETH Momentum Strategy",
            "creator": "Helix Capital",
            "original_decision": "changes-requested",
            "original_reviewer": "M. Reyes",
            "appeal_date": "2026-11-29T18:00:00Z",
            "status": "open",
            "assignment": "pool",
            "assigned_reviewer": None,
            "grounds": "Updated slippage model and reduced max drawdown below 14.5% in v1.1-patch.",
        },
    ],
    "listings": [
        {
            "id": "LST-901",
            "strategy": "Commodity Breakout Strategy",
            "creator": "Terra Firma",
            "asset_class": "Commodities",
            "status": "active",
            "current_dd": 6.2,
            "threshold_dd": 15.0,
            "signal_uptime": 99.4,
            "drift_status": "stable",
            "severity": "healthy",
            "last_audit": "2026-11-28",
            "alert": None,
        },
        {
            "id": "LST-902",
            "strategy": "G10 FX Carry Alpha",
            "creator": "Voltaic FX",
            "asset_class": "Forex",
            "status": "active",
            "current_dd": 13.8,
            "threshold_dd": 12.0,
            "signal_uptime": 97.1,
            "drift_status": "watch",
            "severity": "warning",
            "last_audit": "2026-11-29",
            "alert": "Drawdown breach: 13.8% exceeds 12.0% threshold.",
        },
    ],
    "audit_events": [
        {
            "id": "AUD-7001",
            "ts": "2026-11-20T16:00:00Z",
            "actor": "Dr. Amara Okafor",
            "action": "Decision issued",
            "record": "SUB-2055",
            "outcome": "approved",
            "ev_version": "EVD-v2.1",
            "corr": "corr-4a1c",
            "status": "immutable",
            "rationale": "All quantitative and manual gates verified.",
        },
        {
            "id": "AUD-7002",
            "ts": "2026-11-30T16:25:00Z",
            "actor": "Dr. Amara Okafor",
            "action": "Reviewer assigned",
            "record": "SUB-2048",
            "outcome": "me",
            "ev_version": "EVD-v1.4",
            "corr": "corr-8f2a",
            "status": "immutable",
            "rationale": "Auto-assignment (reviewer expertise + no conflict).",
        },
    ],
    "policies": [
        {"id": "PERF-001", "title": "Performance Validation", "version": "v2.3", "status": "Active", "category": "Performance validation", "desc": "Minimum quantitative performance thresholds for strategy approval.", "thresholds": [["Minimum Sharpe Ratio", ">= 1.50", "Automated"], ["Maximum Drawdown", "<= 15.0%", "Automated"]]},
        {"id": "BT-003", "title": "Backtesting Standards", "version": "v3.0", "status": "Active", "category": "Backtesting standards", "desc": "Backtest and out-of-sample requirements.", "thresholds": [["Out-of-sample period", ">= 6 months", "Automated"], ["Cost model", "Required", "Manual"]]},
        {"id": "CONF-001", "title": "Conflict of Interest", "version": "v3.1", "status": "Active", "category": "Conflict of interest", "desc": "Conflict detection, independent determination, and blocking rules.", "thresholds": [["Co-authorship", "Blocked", "Automated"], ["Financial relationship", "Independent clearance", "Manual"]]},
    ],
    "notifications": [
        {"id": "N-1", "type": "sla", "title": "SLA approaching on SUB-2049", "desc": "8 hours remaining on ETH Momentum Strategy.", "read": False, "ts": "2026-12-01T08:00:00Z", "route": "/reviewer/submissions/SUB-2049"},
        {"id": "N-2", "type": "appeal", "title": "New appeal APL-301", "desc": "Helix Capital appealed SUB-2049.", "read": False, "ts": "2026-11-29T18:05:00Z", "route": "/reviewer/appeals"},
        {"id": "N-3", "type": "audit", "title": "Drawdown breach on LST-902", "desc": "G10 FX Carry Alpha exceeded 12.0% threshold.", "read": False, "ts": "2026-11-29T14:00:00Z", "route": "/reviewer/audits"},
    ],
    "settings": {
        "notifications": {"assignment": True, "sla": True, "appeal": True, "audit": True, "decision": True},
        "reduced_motion": False,
        "default_page_size": 5,
    },
}


def _get_sub(sub_id: str) -> Dict[str, Any]:
    for s in _REVIEWER_STATE["submissions"]:
        if s["id"] == sub_id:
            return s
    raise HTTPException(status_code=404, detail=f"Submission {sub_id} not found")


def _blocking_gates(sub: Dict[str, Any]) -> List[Dict[str, Any]]:
    return [
        g for g in sub.get("gates", [])
        if g.get("outcome") in ("failed", "blocked", "unverified") or g.get("verification_status") != "verified"
    ]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/overview")
def get_reviewer_overview() -> Dict[str, Any]:
    subs = _REVIEWER_STATE["submissions"]
    appeals = _REVIEWER_STATE["appeals"]
    events = _REVIEWER_STATE["audit_events"]

    # Dynamic turnaround calculation from Decision issued events
    durations: List[float] = []
    sub_map = {s["id"]: s for s in subs}
    for e in events:
        if e["action"] == "Decision issued" and e["record"] in sub_map:
            t_dec = datetime.fromisoformat(e["ts"].replace("Z", "+00:00"))
            t_sub = datetime.fromisoformat(sub_map[e["record"]]["submitted"].replace("Z", "+00:00"))
            diff_days = (t_dec - t_sub).total_seconds() / 86400.0
            if diff_days >= 0:
                durations.append(diff_days)
    avg_turnaround_days = round(sum(durations) / len(durations), 1) if durations else None

    notif_prefs = _REVIEWER_STATE["settings"]["notifications"]
    active_notifs = [n for n in _REVIEWER_STATE["notifications"] if notif_prefs.get(n["type"], True)]

    return {
        "reviewer": _REVIEWER_STATE["reviewer"],
        "kpis": {
            "pending_reviews": sum(1 for s in subs if s["status"] == "in-review"),
            "available_pool": sum(1 for s in subs if s["assignment"] == "pool"),
            "open_appeals": sum(1 for a in appeals if a["status"] != "resolved"),
            "decisions_30d": sum(1 for e in events if e["action"] == "Decision issued"),
            "avg_turnaround_days": avg_turnaround_days,
        },
        "notifications": active_notifs,
        "unread_notifications": sum(1 for n in active_notifs if not n["read"]),
        "recent_activity": events[:6],
    }


@router.get("/submissions")
def list_submissions(
    q: str = "",
    asset_class: str = "",
    status: str = "",
    assignment: str = "",
    conflict: str = "",
    sort_by: str = "submitted",
    sort_dir: Literal["asc", "desc"] = "desc",
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
) -> Dict[str, Any]:
    rows = list(_REVIEWER_STATE["submissions"])
    if q:
        ql = q.lower()
        rows = [s for s in rows if ql in (s["id"] + s["name"] + s["creator"]).lower()]
    if asset_class:
        rows = [s for s in rows if s["asset_class"] == asset_class]
    if status:
        rows = [s for s in rows if s["status"] == status]
    if assignment:
        rows = [s for s in rows if s["assignment"] == assignment]
    if conflict:
        rows = [s for s in rows if s["conflict"] == conflict]

    reverse = sort_dir == "desc"
    if sort_by == "sla_hours":
        rows.sort(key=lambda s: s["sla_hours"], reverse=reverse)
    elif sort_by == "priority":
        rank = {"high": 3, "medium": 2, "low": 1}
        rows.sort(key=lambda s: rank.get(s["priority"], 0), reverse=reverse)
    else:
        rows.sort(key=lambda s: str(s.get(sort_by, "")), reverse=reverse)

    total = len(rows)
    start = (page - 1) * page_size
    return {"items": rows[start : start + page_size], "total": total, "page": page, "page_size": page_size}


@router.get("/submissions/{sub_id}")
def get_submission(sub_id: str) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    return {**sub, "blocking_gates": _blocking_gates(sub)}


@router.post("/submissions/{sub_id}/claim")
def claim_submission(sub_id: str) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    if sub["conflict"] == "blocked":
        raise HTTPException(status_code=403, detail="Assignment blocked by confirmed conflict of interest")
    sub["assignment"] = "me"
    sub["assigned_reviewer"] = _REVIEWER_STATE["reviewer"]["name"]
    if sub["status"] == "available":
        sub["status"] = "in-review"
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": _now_iso(), "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Submission claimed", "record": sub_id, "outcome": "in-review",
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": "Claimed from available pool.",
    })
    return sub


@router.post("/submissions/{sub_id}/release")
def release_submission(sub_id: str) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    sub["assignment"] = "pool"
    sub["assigned_reviewer"] = None
    if sub["status"] == "in-review":
        sub["status"] = "available"
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": _now_iso(), "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Assignment released", "record": sub_id, "outcome": "pool",
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": "Reviewer released submission back to available pool.",
    })
    return sub


@router.post("/submissions/{sub_id}/reassign")
def reassign_submission(sub_id: str, req: ReassignRequest) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    sub["assignment"] = "other"
    sub["assigned_reviewer"] = req.target_reviewer
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": _now_iso(), "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Submission reassigned", "record": sub_id, "outcome": req.target_reviewer,
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": req.reason,
    })
    return sub


@router.post("/submissions/{sub_id}/gates/{gate_id}/verify")
def verify_gate_manually(sub_id: str, gate_id: str, req: ManualGateVerifyRequest) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    gate = next((g for g in sub["gates"] if g["id"] == gate_id), None)
    if not gate:
        raise HTTPException(status_code=404, detail=f"Gate {gate_id} not found")
    if gate["outcome"] in ("failed", "blocked"):
        raise HTTPException(status_code=400, detail="Hard automated failures cannot be manually overridden")
    if not req.attested:
        raise HTTPException(status_code=400, detail="Attestation confirmation is required")

    ts = _now_iso()
    gate["verification_status"] = "verified"
    gate["outcome"] = "passed"
    gate["verified_by"] = _REVIEWER_STATE["reviewer"]["name"]
    gate["verified_at"] = ts
    gate["verification_note"] = req.note
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Gate manually verified", "record": sub_id, "outcome": f"{gate_id}: passed",
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": req.note,
    })
    return {"gate": gate, "blocking_gates": _blocking_gates(sub)}


@router.post("/submissions/{sub_id}/conflict/resolve")
def resolve_conflict_independently(sub_id: str, req: ConflictResolveRequest) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    if req.officer == _REVIEWER_STATE["reviewer"]["name"]:
        raise HTTPException(status_code=403, detail="Self-certification prohibited: independent officer required")
    ts = _now_iso()
    sub["conflict_determination"] = {
        "by": req.officer,
        "role": "Independent Governance Officer",
        "decision": req.decision,
        "rationale": req.rationale,
        "ts": ts,
    }
    if req.decision == "clear":
        sub["conflict"] = "clear"
        action = "Conflict cleared (independent)"
        outcome = "clear"
    else:
        sub["conflict"] = "blocked"
        sub["assignment"] = "pool"
        sub["assigned_reviewer"] = None
        if sub["status"] == "in-review":
            sub["status"] = "available"
        action = "Conflict confirmed — mandatory reassignment"
        outcome = "blocked"

    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": req.officer,
        "action": action, "record": sub_id, "outcome": outcome,
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": req.rationale,
    })
    return sub


@router.post("/submissions/{sub_id}/decision")
def issue_decision(sub_id: str, req: DecisionRequest) -> Dict[str, Any]:
    sub = _get_sub(sub_id)
    if sub["conflict"] in ("blocked", "potential"):
        raise HTTPException(status_code=403, detail="Conflict clearance required before issuing decision")
    if req.outcome == "approve":
        blocking = _blocking_gates(sub)
        if blocking:
            ids = ", ".join(g["id"] for g in blocking)
            raise HTTPException(status_code=400, detail=f"Approval blocked by unverified or failed mandatory gates: {ids}")
    if req.outcome == "changes" and not [a for a in req.actions if a.strip()]:
        raise HTTPException(status_code=400, detail="Changes Requested requires at least one corrective action")
    if req.outcome == "reject" and not req.policy_ref.strip():
        raise HTTPException(status_code=400, detail="Rejection requires a policy citation")

    status_map = {"approve": "approved", "changes": "changes-requested", "reject": "rejected"}
    sub["status"] = status_map[req.outcome]
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": _now_iso(), "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Decision issued", "record": sub_id, "outcome": sub["status"],
        "ev_version": sub["version"], "corr": _corr_id(), "status": "immutable",
        "rationale": req.rationale,
    })
    return sub


@router.get("/appeals")
def list_appeals() -> Dict[str, Any]:
    return {"items": _REVIEWER_STATE["appeals"]}


@router.post("/appeals/{appeal_id}/claim")
def claim_appeal(appeal_id: str) -> Dict[str, Any]:
    appeal = next((a for a in _REVIEWER_STATE["appeals"] if a["id"] == appeal_id), None)
    if not appeal:
        raise HTTPException(status_code=404, detail="Appeal not found")
    if appeal["original_reviewer"] == _REVIEWER_STATE["reviewer"]["name"]:
        raise HTTPException(status_code=403, detail="Original reviewer cannot claim this appeal")
    appeal["assignment"] = "me"
    appeal["assigned_reviewer"] = _REVIEWER_STATE["reviewer"]["name"]
    appeal["status"] = "under-review"
    return appeal


@router.post("/appeals/{appeal_id}/resolve")
def resolve_appeal(appeal_id: str, req: AppealResolveRequest) -> Dict[str, Any]:
    appeal = next((a for a in _REVIEWER_STATE["appeals"] if a["id"] == appeal_id), None)
    if not appeal:
        raise HTTPException(status_code=404, detail="Appeal not found")
    ts = _now_iso()
    corr = _corr_id()
    appeal["status"] = "resolved"
    appeal["resolution"] = req.outcome
    appeal["resolution_rationale"] = req.rationale
    appeal["resolved_at"] = ts

    sub = next((s for s in _REVIEWER_STATE["submissions"] if s["id"] == appeal["submission_id"]), None)
    if sub:
        sub.setdefault("original_decision", appeal["original_decision"])
        if req.outcome == "overturned":
            sub["status"] = "approved"
        elif req.outcome == "return":
            sub["status"] = "changes-requested"
        sub["appeal_outcome"] = req.outcome
        _REVIEWER_STATE["audit_events"].insert(0, {
            "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
            "action": "Submission status synchronized (appeal)", "record": sub["id"],
            "outcome": sub["status"], "ev_version": sub["version"], "corr": corr,
            "status": "immutable",
            "rationale": f"Synchronized from appeal {appeal_id} ({req.outcome}). Original decision ({appeal['original_decision']}) preserved.",
        })

    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Appeal resolved", "record": appeal_id,
        "outcome": f"{req.outcome} (sub: {appeal['submission_id']})",
        "ev_version": "—", "corr": corr, "status": "immutable", "rationale": req.rationale,
    })
    return {"appeal": appeal, "submission": sub}


@router.get("/listings")
def list_audits() -> Dict[str, Any]:
    listings = _REVIEWER_STATE["listings"]
    return {
        "items": listings,
        "kpis": {
            "active": sum(1 for l in listings if l["status"] == "active"),
            "open_alerts": sum(1 for l in listings if l["severity"] != "healthy"),
            "dd_breaches": sum(1 for l in listings if l["current_dd"] > l["threshold_dd"]),
            "uptime_warnings": sum(1 for l in listings if l["signal_uptime"] < 98.0),
            "drift_alerts": sum(1 for l in listings if l["drift_status"] != "stable"),
        },
    }


@router.post("/listings/{listing_id}/flag")
def flag_listing(listing_id: str) -> Dict[str, Any]:
    listing = next((l for l in _REVIEWER_STATE["listings"] if l["id"] == listing_id), None)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    ts = _now_iso()
    listing["status"] = "flagged"
    if listing["severity"] == "healthy":
        listing["severity"] = "warning"
    listing["last_audit"] = ts[:10]
    listing["alert"] = listing["alert"] or f"Audit flag raised by {_REVIEWER_STATE['reviewer']['name']}"
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Listing flagged", "record": listing_id,
        "outcome": f"flagged ({listing['severity']})", "ev_version": "—",
        "corr": _corr_id(), "status": "immutable",
        "rationale": f"Reviewer audit flag raised on {listing_id}.",
    })
    return listing


@router.post("/listings/{listing_id}/recommend-suspension")
def recommend_suspension(listing_id: str) -> Dict[str, Any]:
    listing = next((l for l in _REVIEWER_STATE["listings"] if l["id"] == listing_id), None)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    ts = _now_iso()
    listing["recommended_action"] = "Suspension recommended"
    listing["recommended_at"] = ts
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Suspension recommended", "record": listing_id,
        "outcome": "recommendation-recorded", "ev_version": "—",
        "corr": _corr_id(), "status": "immutable",
        "rationale": f"Suspension recommended for {listing_id}.",
    })
    return listing


@router.post("/listings/{listing_id}/escalate")
def escalate_listing(listing_id: str) -> Dict[str, Any]:
    listing = next((l for l in _REVIEWER_STATE["listings"] if l["id"] == listing_id), None)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    ts = _now_iso()
    listing["escalated"] = True
    listing["escalated_at"] = ts
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": ts, "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Listing escalated", "record": listing_id,
        "outcome": "escalated", "ev_version": "—",
        "corr": _corr_id(), "status": "immutable",
        "rationale": f"Escalated {listing_id} to operational authority.",
    })
    return listing


@router.get("/audit-log")
def get_audit_log(q: str = "", action: str = "", actor: str = "") -> Dict[str, Any]:
    rows = list(_REVIEWER_STATE["audit_events"])
    if q:
        ql = q.lower()
        rows = [e for e in rows if ql in (e["id"] + e["record"] + e["rationale"]).lower()]
    if action:
        rows = [e for e in rows if e["action"] == action]
    if actor:
        rows = [e for e in rows if e["actor"] == actor]
    return {"items": rows}


@router.get("/policies")
def get_policies(q: str = "", category: str = "") -> Dict[str, Any]:
    rows = list(_REVIEWER_STATE["policies"])
    if q:
        ql = q.lower()
        rows = [p for p in rows if ql in (p["id"] + p["title"] + p["desc"]).lower()]
    if category:
        rows = [p for p in rows if p["category"] == category]
    return {"items": rows}


@router.get("/profile")
def get_profile() -> Dict[str, Any]:
    return _REVIEWER_STATE["reviewer"]


@router.post("/profile/declarations")
def add_declaration(req: DeclarationCreateRequest) -> Dict[str, Any]:
    decl = {"type": req.type, "desc": req.desc, "locked": False, "ts": _now_iso()}
    _REVIEWER_STATE["reviewer"]["declarations"].append(decl)
    _REVIEWER_STATE["audit_events"].insert(0, {
        "id": _audit_id(), "ts": decl["ts"], "actor": _REVIEWER_STATE["reviewer"]["name"],
        "action": "Conflict declaration added", "record": _REVIEWER_STATE["reviewer"]["id"],
        "outcome": req.type, "ev_version": "—", "corr": _corr_id(), "status": "immutable",
        "rationale": req.desc,
    })
    return {"declarations": _REVIEWER_STATE["reviewer"]["declarations"]}


@router.delete("/profile/declarations/{idx}")
def remove_declaration(idx: int) -> Dict[str, Any]:
    decls = _REVIEWER_STATE["reviewer"]["declarations"]
    if idx < 0 or idx >= len(decls):
        raise HTTPException(status_code=404, detail="Declaration not found")
    if decls[idx].get("locked"):
        raise HTTPException(status_code=403, detail="Server-enforced declaration cannot be removed")
    decls.pop(idx)
    return {"declarations": decls}


@router.get("/settings")
def get_settings() -> Dict[str, Any]:
    return _REVIEWER_STATE["settings"]


@router.patch("/settings")
def patch_settings(req: SettingsPatchRequest) -> Dict[str, Any]:
    if req.notifications is not None:
        _REVIEWER_STATE["settings"]["notifications"].update(req.notifications)
    if req.reduced_motion is not None:
        _REVIEWER_STATE["settings"]["reduced_motion"] = req.reduced_motion
    if req.default_page_size is not None:
        _REVIEWER_STATE["settings"]["default_page_size"] = req.default_page_size
    return _REVIEWER_STATE["settings"]


@router.post("/notifications/read-all")
def mark_notifications_read() -> Dict[str, Any]:
    for n in _REVIEWER_STATE["notifications"]:
        n["read"] = True
    return {"ok": True}
