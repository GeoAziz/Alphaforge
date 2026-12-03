"""
Idempotent seed script for AF-ADMIN-IMPLEMENTATION-001:
Seeds `user_roles` ('administrator') and `admin_capabilities` for configured
ADMIN_UIDS (or two default dev/test admin UIDs if ADMIN_UIDS is unset).
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from services.admin_auth import ALL_CAPABILITIES


def seed_admin_governance() -> None:
    raw_uids = os.getenv("ADMIN_UIDS", "").strip()
    uids = [u.strip() for u in raw_uids.split(",") if u.strip()] if raw_uids else ["admin-primary", "admin-secondary"]

    try:
        from database.db import Database
        db = Database()
    except Exception as exc:
        print(f"Database module unavailable: {exc}")
        return

    if db.is_mock_mode or getattr(db, "supabase", None) is None:
        print("Supabase client not configured (missing env). Target UIDs:", uids)
        return

    for uid in uids:
        db.supabase.table("user_roles").upsert(
            {"user_id": uid, "role": "administrator", "granted_by": "seed_admin_governance"},
            on_conflict="user_id,role",
        ).execute()
        cap_rows = [
            {"user_id": uid, "capability": cap, "granted_by": "seed_admin_governance"}
            for cap in sorted(ALL_CAPABILITIES)
        ]
        db.supabase.table("admin_capabilities").upsert(cap_rows, on_conflict="user_id,capability").execute()
        print(f"Seeded administrator role + {len(cap_rows)} capabilities for {uid}")


if __name__ == "__main__":
    seed_admin_governance()
