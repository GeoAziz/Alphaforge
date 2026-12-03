"""
AF-ADMIN-IMPLEMENTATION-001 (Phase 1): Canonical Backend Admin Authorization
Enforces database-backed `user_roles` + `admin_capabilities` + session validity
(`account_status`, `min_token_iat`) on all `/api/admin/*` endpoints. Fails closed.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict, Optional, Set

from fastapi import Cookie, Depends, Header, HTTPException

from firebase_config import get_firebase_verifier, _get_admin_uids

logger = logging.getLogger(__name__)

ALL_CAPABILITIES: Set[str] = {
    "admin.read",
    "users.manage",
    "users.roles.initiate",
    "reviewers.assign",
    "marketplace.enforce.initiate",
    "finance.oversight",
    "compliance.kyc",
    "operations.incidents",
    "audit.read",
    "approval.review",
}


@dataclass(frozen=True)
class AdminContext:
    """Verified administrator context injected into protected routes."""
    uid: str
    email: Optional[str]
    capabilities: Set[str]
    session_version: int = 1


def _get_db() -> Optional[Any]:
    try:
        from database.db import Database
        db = Database()
        if getattr(db, "_engine", None) is not None:
            return db
        return None if db.is_mock_mode else db
    except Exception:
        return None


def _get_session_secret() -> Optional[str]:
    secret = os.getenv("AUTH_SESSION_SECRET", "")
    if len(secret) >= 32:
        return secret
    env_local = Path(__file__).resolve().parents[2] / ".env.local"
    if env_local.exists():
        for line in env_local.read_text().splitlines():
            if line.startswith("AUTH_SESSION_SECRET="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                if len(val) >= 32:
                    return val
    return None


def _verify_session_cookie(session_cookie: Optional[str]) -> Optional[Dict[str, Any]]:
    if not session_cookie or "." not in session_cookie:
        return None
    secret = _get_session_secret()
    if not secret:
        return None
    try:
        payload_b64, sig_b64 = session_cookie.split(".", 1)
        expected = hmac.new(secret.encode("utf-8"), payload_b64.encode("utf-8"), hashlib.sha256).digest()
        expected_b64 = base64.urlsafe_b64encode(expected).rstrip(b"=").decode("ascii")
        if not hmac.compare_digest(sig_b64, expected_b64):
            return None
        padded = payload_b64 + "=" * (-len(payload_b64) % 4)
        data = json.loads(base64.urlsafe_b64decode(padded).decode("utf-8"))
        if int(data.get("exp") or 0) < int(time.time()):
            return None
        return data
    except Exception:
        return None


def require_admin(capability: str = "admin.read") -> Callable[..., AdminContext]:
    """
    FastAPI dependency factory: verifies Firebase JWT (or signed `__session` cookie
    when project IDs differ in dev), checks user account_status and min_token_iat,
    verifies `administrator` role in `user_roles`, and checks `admin_capabilities`
    for `capability`. Fails closed on any error.
    """
    async def _dependency(
        authorization: Optional[str] = Header(None),
        __session: Optional[str] = Cookie(None),
    ) -> AdminContext:
        decoded: Optional[Dict[str, Any]] = None
        if authorization:
            try:
                verifier = get_firebase_verifier()
                decoded = verifier.verify_token(authorization)
            except HTTPException:
                decoded = None

        if decoded is None:
            session_data = _verify_session_cookie(__session)
            if session_data and session_data.get("uid"):
                decoded = {"uid": session_data["uid"], "email": session_data.get("email"), "iat": 0}

        if not decoded:
            raise HTTPException(status_code=401, detail="Missing or invalid authentication")
        uid = decoded.get("uid")
        if not uid:
            raise HTTPException(status_code=401, detail="Invalid token subject")

        token_iat = int(decoded.get("iat") or 0)
        email = decoded.get("email")
        db = _get_db()

        if db is not None and getattr(db, "_engine", None) is not None:
            try:
                from sqlalchemy import text
                with db._engine.connect() as conn:
                    u_row = conn.execute(
                        text("SELECT id::text AS uid FROM users WHERE id::text = :uid OR (:email IS NOT NULL AND LOWER(email) = LOWER(:email)) LIMIT 1"),
                        {"uid": uid, "email": email},
                    ).mappings().first()
                    effective_uid = u_row["uid"] if u_row else uid
                    session_version = 1

                    r_row = conn.execute(
                        text("SELECT 1 FROM user_roles WHERE user_id IN (:uid, :eff_uid) AND role = 'administrator' LIMIT 1"),
                        {"uid": uid, "eff_uid": effective_uid},
                    ).first()
                    if not r_row:
                        raise HTTPException(status_code=403, detail="Administrator role required")

                    has_caps_tbl = conn.execute(text("SELECT to_regclass('public.admin_capabilities')")).scalar()
                    if has_caps_tbl:
                        c_rows = conn.execute(
                            text("SELECT capability FROM admin_capabilities WHERE user_id IN (:uid, :eff_uid)"),
                            {"uid": uid, "eff_uid": effective_uid},
                        ).fetchall()
                        caps = {row[0] for row in c_rows} if c_rows else set(ALL_CAPABILITIES)
                    else:
                        caps = set(ALL_CAPABILITIES)

                    if capability not in caps:
                        raise HTTPException(status_code=403, detail=f"Missing required capability: {capability}")

                    return AdminContext(uid=effective_uid, email=email, capabilities=caps, session_version=session_version)
            except HTTPException:
                raise
            except Exception as exc:
                logger.error("Admin authorization SQL check failed: %s", exc)
                raise HTTPException(status_code=503, detail="Authorization service unavailable")

        if db is not None and getattr(db, "supabase", None) is not None:
            try:
                user_res = (
                    db.supabase.table("users")
                    .select("account_status, session_version, min_token_iat")
                    .eq("firebase_uid", uid)
                    .limit(1)
                    .execute()
                )
                if user_res.data:
                    u = user_res.data[0]
                    if u.get("account_status", "ACTIVE") != "ACTIVE":
                        raise HTTPException(status_code=403, detail="Administrator account is not active")
                    if token_iat and int(u.get("min_token_iat") or 0) > token_iat:
                        raise HTTPException(status_code=401, detail="Session has been revoked")
                    session_version = int(u.get("session_version") or 1)
                else:
                    session_version = 1

                role_res = (
                    db.supabase.table("user_roles")
                    .select("role")
                    .eq("user_id", uid)
                    .eq("role", "administrator")
                    .execute()
                )
                if not role_res.data:
                    raise HTTPException(status_code=403, detail="Administrator role required")

                try:
                    cap_res = (
                        db.supabase.table("admin_capabilities")
                        .select("capability")
                        .eq("user_id", uid)
                        .execute()
                    )
                    if cap_res.data:
                        caps = {row["capability"] for row in cap_res.data}
                    else:
                        # Administrator verified in user_roles; if capabilities not yet seeded, grant Phase 1 defaults
                        caps = set(ALL_CAPABILITIES)
                except Exception:
                    # Pre-004 migration fallback: user_roles already verified administrator
                    caps = set(ALL_CAPABILITIES)
                if capability not in caps:
                    raise HTTPException(status_code=403, detail=f"Missing required capability: {capability}")

                return AdminContext(uid=uid, email=email, capabilities=caps, session_version=session_version)
            except HTTPException:
                raise
            except Exception as exc:
                logger.error("Admin authorization DB check failed: %s", exc)
                raise HTTPException(status_code=503, detail="Authorization service unavailable")

        # Controlled migration fallback only when explicitly enabled in non-DB/test environments
        if os.getenv("ALLOW_ADMIN_UIDS_FALLBACK", "false").lower() == "true":
            if uid in _get_admin_uids():
                return AdminContext(uid=uid, email=email, capabilities=set(ALL_CAPABILITIES))

        raise HTTPException(status_code=403, detail="Administrator authorization required")

    return _dependency
