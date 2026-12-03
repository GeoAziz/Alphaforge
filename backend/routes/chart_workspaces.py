"""Server-owned chart workspace layouts."""

import json
import uuid
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy import text

from database.db import get_db
from firebase_config import verify_firebase_token

router = APIRouter(prefix="/api/v1/chart/workspaces", tags=["Chart Workspaces"])
MAX_LAYOUT_BYTES = 1_000_000


class WorkspaceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=1, max_length=120)
    layout: dict[str, Any]

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError("Workspace name cannot be blank")
        return normalized

    @field_validator("layout")
    @classmethod
    def validate_layout_size(cls, value: dict[str, Any]) -> dict[str, Any]:
        try:
            serialized = json.dumps(value, separators=(",", ":"), allow_nan=False)
        except (TypeError, ValueError) as error:
            raise ValueError("Workspace layout must contain valid JSON values") from error
        if len(serialized.encode("utf-8")) > MAX_LAYOUT_BYTES:
            raise ValueError("Workspace layout exceeds the 1 MB limit")
        return value


class WorkspaceUpdate(WorkspaceCreate):
    version: int = Field(ge=1)


def derive_tenant_id(firebase_uid: str) -> str:
    """Use a verified user's personal tenant until organization membership is modeled."""
    return f"firebase-user:{firebase_uid}"


def get_workspace_database():
    database = get_db()
    if database.is_mock_mode or database.engine is None:
        raise HTTPException(status_code=503, detail="Chart workspace storage is unavailable")
    return database


def _response(row: Any) -> dict[str, Any]:
    return {
        "id": str(row["id"]),
        "name": row["name"],
        "layout": row["layout"],
        "version": row["version"],
        "created_at": row["created_at"].isoformat(),
        "updated_at": row["updated_at"].isoformat(),
    }


def _not_found() -> HTTPException:
    return HTTPException(status_code=404, detail="Workspace not found")


@router.get("")
def list_workspaces(
    firebase_uid: str = Depends(verify_firebase_token),
    database=Depends(get_workspace_database),
):
    tenant_id = derive_tenant_id(firebase_uid)
    with database.engine.begin() as connection:
        rows = connection.execute(
            text(
                """
                SELECT id, name, layout, version, created_at, updated_at
                FROM chart_workspaces
                WHERE tenant_id = :tenant_id AND user_id = :user_id
                ORDER BY updated_at DESC
                """
            ),
            {"tenant_id": tenant_id, "user_id": firebase_uid},
        ).mappings().all()
    return [_response(row) for row in rows]


@router.post("", status_code=201)
def create_workspace(
    payload: WorkspaceCreate,
    firebase_uid: str = Depends(verify_firebase_token),
    database=Depends(get_workspace_database),
):
    tenant_id = derive_tenant_id(firebase_uid)
    workspace_id = uuid.uuid4()
    with database.engine.begin() as connection:
        row = connection.execute(
            text(
                """
                INSERT INTO chart_workspaces (id, tenant_id, user_id, name, layout, version)
                VALUES (:id, :tenant_id, :user_id, :name, CAST(:layout AS JSONB), 1)
                RETURNING id, name, layout, version, created_at, updated_at
                """
            ),
            {
                "id": workspace_id,
                "tenant_id": tenant_id,
                "user_id": firebase_uid,
                "name": payload.name,
                "layout": json.dumps(payload.layout, allow_nan=False),
            },
        ).mappings().one()
    return _response(row)


@router.get("/{workspace_id}")
def get_workspace(
    workspace_id: uuid.UUID,
    firebase_uid: str = Depends(verify_firebase_token),
    database=Depends(get_workspace_database),
):
    with database.engine.begin() as connection:
        row = connection.execute(
            text(
                """
                SELECT id, name, layout, version, created_at, updated_at
                FROM chart_workspaces
                WHERE id = :id AND tenant_id = :tenant_id AND user_id = :user_id
                """
            ),
            {
                "id": workspace_id,
                "tenant_id": derive_tenant_id(firebase_uid),
                "user_id": firebase_uid,
            },
        ).mappings().one_or_none()
    if row is None:
        raise _not_found()
    return _response(row)


@router.put("/{workspace_id}")
def update_workspace(
    workspace_id: uuid.UUID,
    payload: WorkspaceUpdate,
    firebase_uid: str = Depends(verify_firebase_token),
    database=Depends(get_workspace_database),
):
    scope = {
        "id": workspace_id,
        "tenant_id": derive_tenant_id(firebase_uid),
        "user_id": firebase_uid,
    }
    with database.engine.begin() as connection:
        row = connection.execute(
            text(
                """
                UPDATE chart_workspaces
                SET name = :name, layout = CAST(:layout AS JSONB),
                    version = version + 1, updated_at = NOW()
                WHERE id = :id AND tenant_id = :tenant_id AND user_id = :user_id
                  AND version = :expected_version
                RETURNING id, name, layout, version, created_at, updated_at
                """
            ),
            {
                **scope,
                "name": payload.name,
                "layout": json.dumps(payload.layout, allow_nan=False),
                "expected_version": payload.version,
            },
        ).mappings().one_or_none()
        if row is not None:
            return _response(row)

        current = connection.execute(
            text(
                """
                SELECT id, name, layout, version, created_at, updated_at
                FROM chart_workspaces
                WHERE id = :id AND tenant_id = :tenant_id AND user_id = :user_id
                """
            ),
            scope,
        ).mappings().one_or_none()
    if current is None:
        raise _not_found()
    raise HTTPException(status_code=409, detail={"code": "VERSION_CONFLICT", "current": _response(current)})


@router.delete("/{workspace_id}")
def delete_workspace(
    workspace_id: uuid.UUID,
    version: int = Query(ge=1),
    firebase_uid: str = Depends(verify_firebase_token),
    database=Depends(get_workspace_database),
):
    scope = {
        "id": workspace_id,
        "tenant_id": derive_tenant_id(firebase_uid),
        "user_id": firebase_uid,
    }
    with database.engine.begin() as connection:
        deleted = connection.execute(
            text(
                """
                DELETE FROM chart_workspaces
                WHERE id = :id AND tenant_id = :tenant_id AND user_id = :user_id
                  AND version = :version
                RETURNING id
                """
            ),
            {**scope, "version": version},
        ).mappings().one_or_none()
        if deleted is not None:
            return {"deleted": True}
        current = connection.execute(
            text(
                """
                SELECT id, name, layout, version, created_at, updated_at
                FROM chart_workspaces
                WHERE id = :id AND tenant_id = :tenant_id AND user_id = :user_id
                """
            ),
            scope,
        ).mappings().one_or_none()
    if current is None:
        raise _not_found()
    raise HTTPException(status_code=409, detail={"code": "VERSION_CONFLICT", "current": _response(current)})
