"""
Supabase/PostgreSQL Repository for Subscriber Experience (003_subscriber_experience.sql).

When a live Supabase client is configured (is_live == True), all reads and writes
fail closed (raising RuntimeError on failure) so database state remains authoritative.
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

logger = logging.getLogger(__name__)


class PersistenceError(RuntimeError):
    """Raised when an authoritative database read or write fails."""


class SubscriberRepository:
    """Authoritative PostgREST/Supabase persistence adapter for subscriber tables."""

    def __init__(self, db: Any):
        self.db = db

    @property
    def is_live(self) -> bool:
        return bool(
            self.db is not None
            and not getattr(self.db, "is_mock_mode", True)
            and getattr(self.db, "supabase", None) is not None
        )

    def _table(self, name: str):
        return self.db.supabase.table(name)

    def fetch_user_rows(self, table: str, user_id: str) -> Optional[List[Dict[str, Any]]]:
        if not self.is_live:
            return None
        try:
            res = self._table(table).select("*").eq("user_id", user_id).execute()
            return res.data or []
        except Exception as exc:
            logger.error("Supabase read failed on %s for %s: %s", table, user_id, exc)
            raise PersistenceError(f"Failed to read {table}: {exc}") from exc

    def upsert_row(self, table: str, row: Dict[str, Any]) -> bool:
        if not self.is_live:
            return False
        try:
            self._table(table).upsert(row).execute()
            return True
        except Exception as exc:
            logger.error("Supabase upsert failed on %s: %s", table, exc)
            raise PersistenceError(f"Failed to upsert {table}: {exc}") from exc

    def insert_row(self, table: str, row: Dict[str, Any]) -> bool:
        if not self.is_live:
            return False
        try:
            self._table(table).insert(row).execute()
            return True
        except Exception as exc:
            logger.error("Supabase insert failed on %s: %s", table, exc)
            raise PersistenceError(f"Failed to insert {table}: {exc}") from exc
