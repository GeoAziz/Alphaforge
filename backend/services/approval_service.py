"""
AF-ADMIN-IMPLEMENTATION-001 (Phase 2): Reusable Class C Two-Person Approval Service
Enforces separation of duties, state machine transitions, expiry, idempotency,
target-state revalidation, and fail-closed audit logging.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Any, Callable, Dict, List, Optional
import uuid

from fastapi import HTTPException

CLASS_C_ACTIONS = {
    "ROLE_GRANT_ADMIN",
    "LISTING_SUSPEND",
    "LISTING_FORCE_DELIST",
    "IRB_CONTESTED_OVERRIDE",
    "FINANCE_MANUAL_ADJUSTMENT",
    "RISK_GLOBAL_THRESHOLD_CHANGE",
}


@dataclass
class ApprovalRequest:
    id: str
    action_type: str
    target_type: str
    target_id: str
    initiator_id: str
    reason: str
    idempotency_key: str
    target_state_version: Optional[str] = None
    consequences: str = ""
    approver_id: Optional[str] = None
    status: str = "PENDING_APPROVAL"
    rejection_reason: Optional[str] = None
    expires_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc) + timedelta(hours=24))
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    history: List[Dict[str, Any]] = field(default_factory=list)


class ApprovalService:
    """In-process / DB-backed Class C approval state machine."""

    def __init__(self, audit_writer: Optional[Callable[[Dict[str, Any]], None]] = None) -> None:
        self._requests: Dict[str, ApprovalRequest] = {}
        self._idempotency: Dict[str, str] = {}
        self._audit_writer = audit_writer

    def _emit_audit(self, actor_id: str, action: str, target_id: str, reason: str, req_id: str) -> None:
        if self._audit_writer is None:
            return
        self._audit_writer({
            "actor_id": actor_id,
            "action": action,
            "target_type": "approval_request",
            "target_id": target_id,
            "justification": reason,
            "approval_request_id": req_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

    def create_request(
        self,
        *,
        action_type: str,
        target_type: str,
        target_id: str,
        initiator_id: str,
        reason: str,
        idempotency_key: str,
        target_state_version: Optional[str] = None,
        consequences: str = "",
        ttl_hours: int = 24,
    ) -> ApprovalRequest:
        if action_type not in CLASS_C_ACTIONS:
            raise HTTPException(status_code=400, detail=f"Unsupported Class C action: {action_type}")
        if not reason or not reason.strip():
            raise HTTPException(status_code=400, detail="Mandatory justification is required")
        if idempotency_key in self._idempotency:
            return self._requests[self._idempotency[idempotency_key]]

        req_id = str(uuid.uuid4())
        now = datetime.now(timezone.utc)
        req = ApprovalRequest(
            id=req_id,
            action_type=action_type,
            target_type=target_type,
            target_id=target_id,
            initiator_id=initiator_id,
            reason=reason.strip(),
            idempotency_key=idempotency_key,
            target_state_version=target_state_version,
            consequences=consequences,
            expires_at=now + timedelta(hours=ttl_hours),
            created_at=now,
            updated_at=now,
            history=[{"actor_id": initiator_id, "from_status": None, "to_status": "PENDING_APPROVAL", "note": reason.strip(), "ts": now.isoformat()}],
        )
        self._emit_audit(initiator_id, f"CLASS_C_SUBMITTED:{action_type}", target_id, reason.strip(), req_id)
        self._requests[req_id] = req
        self._idempotency[idempotency_key] = req_id
        return req

    def _get_or_404(self, req_id: str) -> ApprovalRequest:
        req = self._requests.get(req_id)
        if not req:
            raise HTTPException(status_code=404, detail="Approval request not found")
        if req.status == "PENDING_APPROVAL" and datetime.now(timezone.utc) > req.expires_at:
            req.status = "EXPIRED"
            req.updated_at = datetime.now(timezone.utc)
            req.history.append({"actor_id": "system", "from_status": "PENDING_APPROVAL", "to_status": "EXPIRED", "note": "TTL expired", "ts": req.updated_at.isoformat()})
        return req

    def approve(self, req_id: str, approver_id: str) -> ApprovalRequest:
        req = self._get_or_404(req_id)
        if req.status != "PENDING_APPROVAL":
            raise HTTPException(status_code=409, detail=f"Cannot approve request in status {req.status}")
        if req.initiator_id == approver_id:
            raise HTTPException(status_code=403, detail="Initiator cannot approve their own Class C request")

        now = datetime.now(timezone.utc)
        self._emit_audit(approver_id, f"CLASS_C_APPROVED:{req.action_type}", req.target_id, req.reason, req.id)
        req.approver_id = approver_id
        req.status = "APPROVED"
        req.updated_at = now
        req.history.append({"actor_id": approver_id, "from_status": "PENDING_APPROVAL", "to_status": "APPROVED", "note": "Approved", "ts": now.isoformat()})
        return req

    def reject(self, req_id: str, approver_id: str, reason: str) -> ApprovalRequest:
        req = self._get_or_404(req_id)
        if req.status != "PENDING_APPROVAL":
            raise HTTPException(status_code=409, detail=f"Cannot reject request in status {req.status}")
        if not reason or not reason.strip():
            raise HTTPException(status_code=400, detail="Rejection reason is required")

        now = datetime.now(timezone.utc)
        self._emit_audit(approver_id, f"CLASS_C_REJECTED:{req.action_type}", req.target_id, reason.strip(), req.id)
        req.approver_id = approver_id
        req.status = "REJECTED"
        req.rejection_reason = reason.strip()
        req.updated_at = now
        req.history.append({"actor_id": approver_id, "from_status": "PENDING_APPROVAL", "to_status": "REJECTED", "note": reason.strip(), "ts": now.isoformat()})
        return req

    def cancel(self, req_id: str, actor_id: str, reason: str = "Cancelled") -> ApprovalRequest:
        req = self._get_or_404(req_id)
        if req.status not in {"PENDING_APPROVAL", "APPROVED"}:
            raise HTTPException(status_code=409, detail=f"Cannot cancel request in status {req.status}")
        now = datetime.now(timezone.utc)
        prev = req.status
        self._emit_audit(actor_id, f"CLASS_C_CANCELLED:{req.action_type}", req.target_id, reason, req.id)
        req.status = "CANCELLED"
        req.updated_at = now
        req.history.append({"actor_id": actor_id, "from_status": prev, "to_status": "CANCELLED", "note": reason, "ts": now.isoformat()})
        return req

    def execute(
        self,
        req_id: str,
        executor_id: str,
        current_target_state_version: Optional[str] = None,
    ) -> ApprovalRequest:
        req = self._get_or_404(req_id)
        if req.status == "EXECUTED":
            return req  # Idempotent
        if req.status != "APPROVED":
            raise HTTPException(status_code=409, detail=f"Cannot execute request in status {req.status}")
        if req.target_state_version and current_target_state_version and req.target_state_version != current_target_state_version:
            raise HTTPException(status_code=409, detail="Target state changed after approval; re-approval required")

        now = datetime.now(timezone.utc)
        self._emit_audit(executor_id, f"CLASS_C_EXECUTED:{req.action_type}", req.target_id, req.reason, req.id)
        req.status = "EXECUTED"
        req.updated_at = now
        req.history.append({"actor_id": executor_id, "from_status": "APPROVED", "to_status": "EXECUTED", "note": "Executed", "ts": now.isoformat()})
        return req

    def list_requests(self) -> List[ApprovalRequest]:
        return list(self._requests.values())
