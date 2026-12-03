"""
AF-ADMIN-IMPLEMENTATION-001 (Phase 3): Unified Admin API Router (`/api/admin/*`)
All endpoints fail closed via `require_admin(capability)` and query Supabase
when configured, with safe empty-list fallbacks for non-DB test environments.
"""
from __future__ import annotations

from typing import Any, Dict, List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from services.admin_auth import AdminContext, require_admin
from services.approval_service import ApprovalService

router = APIRouter(prefix="/api/admin", tags=["admin"])

_audit_events: List[Dict[str, Any]] = []


def _get_db() -> Optional[Any]:
    try:
        from database.db import Database
        db = Database()
        if getattr(db, "_engine", None) is not None:
            return db
        return db if (not db.is_mock_mode and getattr(db, "supabase", None) is not None) else None
    except Exception:
        return None


def _write_audit(event: Dict[str, Any]) -> None:
    record = {"id": f"aud_{uuid.uuid4().hex[:8]}", **event}
    _audit_events.insert(0, record)
    db = _get_db()
    if db is not None:
        try:
            db.supabase.table("audit_logs").insert({
                "actor_id": event.get("actor_id"),
                "action": event.get("action"),
                "target_type": event.get("target_type"),
                "target_id": event.get("target_id"),
                "justification": event.get("justification", ""),
            }).execute()
        except Exception:
            pass


approval_service = ApprovalService(audit_writer=_write_audit)


class ReasonPayload(BaseModel):
    reason: str = Field(..., min_length=3, max_length=1000)
    idempotency_key: Optional[str] = None
    target_state_version: Optional[str] = None


class ReassignPayload(BaseModel):
    listing_id: str
    reviewer_id: str
    reason: str = Field(..., min_length=3, max_length=1000)


@router.get("/overview")
async def get_admin_overview(ctx: AdminContext = Depends(require_admin("admin.read"))):
    return {
        "actor": ctx.uid,
        "capabilities": sorted(ctx.capabilities),
        "pending_approvals": len([r for r in approval_service.list_requests() if r.status == "PENDING_APPROVAL"]),
        "audit_events_count": len(_audit_events),
    }


@router.get("/search")
async def admin_global_search(
    q: str = Query("", max_length=120),
    category: str = Query("ALL"),
    ctx: AdminContext = Depends(require_admin("admin.read")),
):
    results: List[Dict[str, Any]] = []
    db = _get_db()
    if db is not None and q.strip():
        term = f"%{q.strip()}%"
        if category in ("ALL", "users"):
            res = db.supabase.table("users").select("id, email, account_status").ilike("email", term).limit(10).execute()
            for row in res.data or []:
                results.append({"category": "users", "id": row["id"], "label": row.get("email"), "status": row.get("account_status")})
        if category in ("ALL", "listings"):
            res = db.supabase.table("strategies").select("id, name, operational_status").ilike("name", term).limit(10).execute()
            for row in res.data or []:
                results.append({"category": "listings", "id": row["id"], "label": row.get("name"), "status": row.get("operational_status")})
    return {"query": q, "category": category, "results": results, "actor": ctx.uid}


@router.get("/users")
async def list_users(ctx: AdminContext = Depends(require_admin("admin.read"))):
    db = _get_db()
    if db is not None and getattr(db, "_engine", None) is not None:
        from sqlalchemy import text
        with db._engine.connect() as conn:
            rows = conn.execute(text("SELECT id::text, email, display_name, kyc_status, plan, created_at::text FROM users LIMIT 50")).mappings().all()
            return {"items": [dict(r) for r in rows], "actor": ctx.uid}
    if db is not None and getattr(db, "supabase", None) is not None:
        res = db.supabase.table("users").select("id, firebase_uid, email, account_status, session_version").limit(50).execute()
        return {"items": res.data or [], "actor": ctx.uid}
    return {"items": [], "actor": ctx.uid}


@router.post("/users/{user_id}/revoke-sessions")
async def revoke_user_sessions(
    user_id: str,
    payload: ReasonPayload,
    ctx: AdminContext = Depends(require_admin("users.manage")),
):
    """Class B immediate security operation: increments session_version / min_token_iat."""
    db = _get_db()
    if db is not None:
        import time
        db.supabase.table("users").update({"min_token_iat": int(time.time())}).eq("id", user_id).execute()
    _write_audit({
        "actor_id": ctx.uid,
        "action": "USER_SESSIONS_REVOKED",
        "target_type": "user",
        "target_id": user_id,
        "justification": payload.reason,
    })
    return {"status": "REVOKED", "user_id": user_id, "actor": ctx.uid}


@router.post("/users/{user_id}/roles/grant-admin")
async def request_admin_role_grant(
    user_id: str,
    payload: ReasonPayload,
    ctx: AdminContext = Depends(require_admin("users.roles.initiate")),
):
    """Class C: submits two-person approval request without mutating user_roles."""
    req = approval_service.create_request(
        action_type="ROLE_GRANT_ADMIN",
        target_type="user",
        target_id=user_id,
        initiator_id=ctx.uid,
        reason=payload.reason,
        idempotency_key=payload.idempotency_key or f"role:{user_id}:{uuid.uuid4().hex[:8]}",
        target_state_version=payload.target_state_version,
        consequences="Grants administrator role in user_roles upon 2-person approval.",
    )
    return {"approval_request_id": req.id, "status": req.status}


@router.get("/approvals")
async def list_approvals(ctx: AdminContext = Depends(require_admin("admin.read"))):
    return {
        "items": [
            {
                "id": r.id,
                "action_type": r.action_type,
                "target_type": r.target_type,
                "target_id": r.target_id,
                "initiator_id": r.initiator_id,
                "approver_id": r.approver_id,
                "status": r.status,
                "reason": r.reason,
                "created_at": r.created_at.isoformat(),
            }
            for r in approval_service.list_requests()
        ]
    }


@router.post("/approvals/{request_id}/approve")
async def approve_request(
    request_id: str,
    ctx: AdminContext = Depends(require_admin("approval.review")),
):
    req = approval_service.approve(request_id, approver_id=ctx.uid)
    return {"id": req.id, "status": req.status, "approver_id": req.approver_id}


@router.post("/approvals/{request_id}/reject")
async def reject_request(
    request_id: str,
    payload: ReasonPayload,
    ctx: AdminContext = Depends(require_admin("approval.review")),
):
    req = approval_service.reject(request_id, approver_id=ctx.uid, reason=payload.reason)
    return {"id": req.id, "status": req.status, "rejection_reason": req.rejection_reason}


@router.post("/approvals/{request_id}/execute")
async def execute_request(
    request_id: str,
    current_target_state_version: Optional[str] = None,
    ctx: AdminContext = Depends(require_admin("approval.review")),
):
    req = approval_service.execute(
        request_id,
        executor_id=ctx.uid,
        current_target_state_version=current_target_state_version,
    )
    return {"id": req.id, "status": req.status}


@router.get("/reviewers")
async def list_reviewers(ctx: AdminContext = Depends(require_admin("admin.read"))):
    db = _get_db()
    if db is not None and getattr(db, "_engine", None) is not None:
        from sqlalchemy import text
        with db._engine.connect() as conn:
            has_tbl = conn.execute(text("SELECT to_regclass('public.reviewer_assignments')")).scalar()
            if has_tbl:
                rows = conn.execute(text("SELECT listing_id::text, reviewer_id::text, assigned_at::text FROM reviewer_assignments LIMIT 50")).mappings().all()
            else:
                rows = conn.execute(text("SELECT user_id, role, granted_at::text FROM user_roles WHERE role = 'marketplace_reviewer' LIMIT 50")).mappings().all()
            return {"items": [dict(r) for r in rows]}
    if db is not None and getattr(db, "supabase", None) is not None:
        res = db.supabase.table("reviewer_assignments").select("*").limit(50).execute()
        return {"items": res.data or []}
    return {"items": []}


@router.post("/assignments/reassign")
async def reassign_reviewer(
    payload: ReassignPayload,
    ctx: AdminContext = Depends(require_admin("reviewers.assign")),
):
    db = _get_db()
    if db is not None:
        db.supabase.table("reviewer_assignments").upsert({
            "listing_id": payload.listing_id,
            "reviewer_id": payload.reviewer_id,
            "assigned_by": ctx.uid,
            "status": "REASSIGNED",
        }).execute()
    _write_audit({
        "actor_id": ctx.uid,
        "action": "REVIEWER_REASSIGNED",
        "target_type": "listing",
        "target_id": payload.listing_id,
        "justification": payload.reason,
    })
    return {"status": "REASSIGNED", "listing_id": payload.listing_id, "reviewer_id": payload.reviewer_id}


@router.get("/marketplace/listings")
async def list_marketplace_listings(ctx: AdminContext = Depends(require_admin("admin.read"))):
    db = _get_db()
    if db is not None and getattr(db, "_engine", None) is not None:
        from sqlalchemy import text
        with db._engine.connect() as conn:
            rows = conn.execute(text("SELECT id::text, name, owner_id, operational_status FROM strategies LIMIT 50")).mappings().all()
            return {"items": [dict(r) for r in rows]}
    if db is not None and getattr(db, "supabase", None) is not None:
        res = db.supabase.table("strategies").select("id, name, owner_id, operational_status").limit(50).execute()
        return {"items": res.data or []}
    return {"items": []}


@router.post("/marketplace/listings/{listing_id}/suspend")
async def request_listing_suspend(
    listing_id: str,
    payload: ReasonPayload,
    ctx: AdminContext = Depends(require_admin("marketplace.enforce.initiate")),
):
    req = approval_service.create_request(
        action_type="LISTING_SUSPEND",
        target_type="listing",
        target_id=listing_id,
        initiator_id=ctx.uid,
        reason=payload.reason,
        idempotency_key=payload.idempotency_key or f"suspend:{listing_id}:{uuid.uuid4().hex[:8]}",
        target_state_version=payload.target_state_version,
        consequences="Suspends listing without liquidating subscriber positions.",
    )
    return {"approval_request_id": req.id, "status": req.status}


@router.get("/finance/ledger")
async def list_finance_ledger(ctx: AdminContext = Depends(require_admin("finance.oversight"))):
    return {"items": []}


@router.get("/operations/incidents")
async def list_incidents(ctx: AdminContext = Depends(require_admin("operations.incidents"))):
    return {"items": []}


@router.get("/audit")
async def list_audit_events(ctx: AdminContext = Depends(require_admin("audit.read"))):
    db = _get_db()
    if db is not None and getattr(db, "_engine", None) is not None:
        from sqlalchemy import text
        try:
            with db._engine.connect() as conn:
                rows = conn.execute(text("SELECT id::text, target_user_id, role, action, actor_id, reason, created_at::text FROM role_audit_events ORDER BY created_at DESC LIMIT 50")).mappings().all()
                return {"items": [dict(r) for r in rows] or _audit_events}
        except Exception:
            return {"items": _audit_events}
    if db is not None and getattr(db, "supabase", None) is not None:
        res = db.supabase.table("audit_logs").select("*").order("created_at", desc=True).limit(50).execute()
        return {"items": res.data or _audit_events}
    return {"items": _audit_events}
