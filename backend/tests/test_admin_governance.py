import sys
from pathlib import Path

import pytest
from fastapi import HTTPException

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from services.approval_service import ApprovalService
from services.admin_auth import require_admin


def test_class_c_separation_of_duties_and_lifecycle():
    audits = []
    svc = ApprovalService(audit_writer=lambda e: audits.append(e))

    req = svc.create_request(
        action_type="LISTING_SUSPEND",
        target_type="listing",
        target_id="lst_403",
        initiator_id="admin_a",
        reason="Latency spike",
        idempotency_key="idem_1",
        target_state_version="v1",
    )
    assert req.status == "PENDING_APPROVAL"

    # Initiator cannot approve own request
    with pytest.raises(HTTPException) as exc:
        svc.approve(req.id, approver_id="admin_a")
    assert exc.value.status_code == 403

    # Cannot execute before approval
    with pytest.raises(HTTPException) as exc2:
        svc.execute(req.id, executor_id="admin_b")
    assert exc2.value.status_code == 409

    # Second admin approves
    approved = svc.approve(req.id, approver_id="admin_b")
    assert approved.status == "APPROVED"

    # Target-state drift blocks execution
    with pytest.raises(HTTPException) as exc3:
        svc.execute(req.id, executor_id="admin_b", current_target_state_version="v2")
    assert exc3.value.status_code == 409

    # Valid execution + idempotency
    executed = svc.execute(req.id, executor_id="admin_b", current_target_state_version="v1")
    assert executed.status == "EXECUTED"
    assert svc.execute(req.id, executor_id="admin_b", current_target_state_version="v1").status == "EXECUTED"
    assert len(audits) == 3


def test_class_c_rejection_preserves_request():
    svc = ApprovalService()
    req = svc.create_request(
        action_type="ROLE_GRANT_ADMIN",
        target_type="user",
        target_id="usr_901",
        initiator_id="admin_a",
        reason="Temp access",
        idempotency_key="idem_2",
    )
    rejected = svc.reject(req.id, approver_id="admin_b", reason="Insufficient justification")
    assert rejected.status == "REJECTED"
    with pytest.raises(HTTPException) as exc:
        svc.execute(req.id, executor_id="admin_b")
    assert exc.value.status_code == 409


@pytest.mark.asyncio
async def test_require_admin_fails_closed_without_header():
    dep = require_admin("admin.read")
    with pytest.raises(HTTPException) as exc:
        await dep(authorization=None, __session=None)
    assert exc.value.status_code == 401
