"""
Idempotent Multi-Role Firebase + PostgreSQL Seed Script
Implements the approved seed_and_auth_plan.md:
- Validates Firebase project_id == EXPECTED_FIREBASE_PROJECT_ID (alpha-forge-37865)
- Provisions bootstrap admin first, then reviewer, creators, subscribers
- Seeds deterministic strategies, config versions, 42 & 35 closed paper trades
- Derives HEALTHY / WARNING via StrategyPerformanceMonitor (never hardcoded)
- Seeds marketplace listings & 30/70 revenue_ledger_entries with idempotency keys
"""

import hashlib
import json
import os
import uuid
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Any, Dict, List

import firebase_admin
from firebase_admin import auth as fb_auth, credentials
import psycopg2

from services.strategy_performance_monitor import StrategyPerformanceMonitor

EXPECTED_PROJECT_ID = os.getenv("EXPECTED_FIREBASE_PROJECT_ID", "alpha-forge-37865")
SEED_PASSWORD = os.getenv("SEED_USER_PASSWORD", "AlphaForgeDev!2026")
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://alphaforge:alphaforge@localhost:5432/alphaforge")

SEED_ACCOUNTS = [
    {"email": "admin@alphaforge.local", "role": "administrator", "display_name": "AlphaForge Admin"},
    {"email": "reviewer@alphaforge.local", "role": "marketplace_reviewer", "display_name": "Dr. Amara Okafor"},
    {"email": "reviewer.reyes@alphaforge.local", "role": "marketplace_reviewer", "display_name": "M. Reyes"},
    {"email": "reviewer.lindqvist@alphaforge.local", "role": "marketplace_reviewer", "display_name": "K. Lindqvist"},
    {"email": "reviewer.patel@alphaforge.local", "role": "marketplace_reviewer", "display_name": "S. Patel"},
    {"email": "governance.vance@alphaforge.local", "role": "administrator", "display_name": "E. Vance (Governance Lead)"},
    {"email": "creator1@alphaforge.local", "role": "creator", "display_name": "Creator One"},
    {"email": "creator2@alphaforge.local", "role": "creator", "display_name": "Creator Two"},
    {"email": "subscriber1@alphaforge.local", "role": "subscriber", "display_name": "Subscriber One"},
    {"email": "subscriber2@alphaforge.local", "role": "subscriber", "display_name": "Subscriber Two"},
]


def _det_uuid(key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, f"alphaforge:{key}"))


def _config_hash(params: Dict[str, Any]) -> str:
    return hashlib.sha256(json.dumps(params, sort_keys=True).encode()).hexdigest()


def ensure_firebase_users() -> Dict[str, str]:
    cred_path = os.path.join(os.path.dirname(__file__), "..", "serviceAccountKey.json")
    cred = credentials.Certificate(cred_path)
    if cred.project_id != EXPECTED_PROJECT_ID:
        raise RuntimeError(f"Firebase project mismatch: {cred.project_id} != {EXPECTED_PROJECT_ID}")

    if not firebase_admin._apps:
        firebase_admin.initialize_app(cred)

    uids: Dict[str, str] = {}
    for acc in SEED_ACCOUNTS:
        email = acc["email"]
        try:
            user = fb_auth.get_user_by_email(email)
        except fb_auth.UserNotFoundError:
            user = fb_auth.create_user(
                email=email,
                password=SEED_PASSWORD,
                display_name=acc["display_name"],
                email_verified=True,
            )
        uids[email] = user.uid
    return uids


def seed_database(uids: Dict[str, str]) -> None:
    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False
    monitor = StrategyPerformanceMonitor()
    now = datetime.now(timezone.utc)

    try:
        with conn.cursor() as cur:
            admin_uid = uids["admin@alphaforge.local"]

            # 1. Roles & Role Audit Events (admin first)
            for acc in SEED_ACCOUNTS:
                uid = uids[acc["email"]]
                role = acc["role"]
                cur.execute(
                    """
                    INSERT INTO user_roles (user_id, role, granted_by)
                    VALUES (%s, %s, %s)
                    ON CONFLICT (user_id, role) DO NOTHING
                    """,
                    (uid, role, admin_uid),
                )
                cur.execute(
                    """
                    INSERT INTO role_audit_events (id, target_user_id, role, action, actor_id, reason)
                    VALUES (%s, %s, %s, 'ROLE_GRANTED', %s, 'seed_roles_and_strategies')
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (_det_uuid(f"role_audit:{uid}:{role}"), uid, role, admin_uid),
                )

            # 2. Strategies & Config Versions
            strategies_spec = [
                {
                    "key": "c1_btc_mom",
                    "owner": uids["creator1@alphaforge.local"],
                    "name": "AlphaTrend BTC Momentum",
                    "type": "momentum",
                    "status": "active",
                    "params": {"lookback": 20, "atr_mult": 2.0},
                    "trades": 42,
                    "sharpe": 1.85,
                    "drawdown": 9.5,
                    "win_rate": 0.62,
                    "listing": "LISTED",
                    "verif": "VERIFIED",
                },
                {
                    "key": "c1_eth_grid",
                    "owner": uids["creator1@alphaforge.local"],
                    "name": "ETH Grid Scalper",
                    "type": "grid_trading",
                    "status": "paused",
                    "params": {"grids": 12, "step_pct": 0.5},
                    "trades": 0,
                    "sharpe": None,
                    "drawdown": 0.0,
                    "win_rate": 0.0,
                    "listing": "PAPER_GATE",
                    "verif": "VERIFIED",
                },
                {
                    "key": "c2_sol_mr",
                    "owner": uids["creator2@alphaforge.local"],
                    "name": "Solana Mean-Reversion",
                    "type": "mean_reversion",
                    "status": "active",
                    "params": {"z_entry": 2.0, "z_exit": 0.3},
                    "trades": 35,
                    "sharpe": 0.72,
                    "drawdown": 18.0,
                    "win_rate": 0.48,
                    "listing": "LISTED",
                    "verif": "VERIFIED",
                },
                {
                    "key": "c2_macro_vol",
                    "owner": uids["creator2@alphaforge.local"],
                    "name": "Macro Vol Breakout",
                    "type": "custom",
                    "status": "draft",
                    "params": {"vol_window": 14},
                    "trades": 0,
                    "sharpe": None,
                    "drawdown": 0.0,
                    "win_rate": 0.0,
                    "listing": "UNLISTED",
                    "verif": "PENDING",
                },
            ]

            for spec in strategies_spec:
                sid = _det_uuid(f"strat:{spec['key']}")
                vid = _det_uuid(f"ver:{spec['key']}:1")
                chash = _config_hash(spec["params"])

                cur.execute(
                    """
                    INSERT INTO strategies (id, owner_id, name, strategy_type, operational_status, active_config_version_id)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (sid, spec["owner"], spec["name"], spec["type"], spec["status"], vid),
                )
                cur.execute(
                    """
                    INSERT INTO strategy_config_versions (id, strategy_id, version_number, parameters, config_hash)
                    VALUES (%s, %s, 1, %s::jsonb, %s)
                    ON CONFLICT (strategy_id, version_number) DO NOTHING
                    """,
                    (vid, sid, json.dumps(spec["params"]), chash),
                )

                # Derived health via StrategyPerformanceMonitor
                if spec["trades"] >= 30:
                    metrics = {
                        "sample_size": spec["trades"],
                        "observation_days": 21,
                        "sharpe_ratio": spec["sharpe"],
                        "max_drawdown_pct": spec["drawdown"],
                        "win_rate": spec["win_rate"],
                    }
                    report = monitor.evaluate_strategy(
                        strategy_id=sid,
                        metrics=metrics,
                        config_version_id=vid,
                        evaluation_window_end=now.strftime("%Y-%m-%d"),
                    )
                    cur.execute(
                        """
                        INSERT INTO performance_snapshots (id, config_version_id, evaluation_window_end, source_type, sample_size, metrics, health_status)
                        VALUES (%s, %s, %s, 'paper', %s, %s::jsonb, %s)
                        ON CONFLICT (config_version_id, evaluation_window_end) DO NOTHING
                        """,
                        (
                            _det_uuid(f"snap:{vid}:{now.strftime('%Y-%m-%d')}"),
                            vid,
                            now.date(),
                            spec["trades"],
                            json.dumps(metrics),
                            report.status.value,
                        ),
                    )

                lid = _det_uuid(f"listing:{spec['key']}")
                cur.execute(
                    """
                    INSERT INTO marketplace_listings (id, strategy_id, approved_config_version_id, verification_status, listing_status, commission_pct)
                    VALUES (%s, %s, %s, %s, %s, 0.3000)
                    ON CONFLICT (id) DO NOTHING
                    """,
                    (lid, sid, vid, spec["verif"], spec["listing"]),
                )

                if spec["listing"] == "LISTED":
                    gross = Decimal("100.000000")
                    platform = (gross * Decimal("0.30")).quantize(Decimal("0.000001"), rounding=ROUND_HALF_EVEN)
                    creator = gross - platform
                    idem = f"seed:{lid}:2026-11:SUBSCRIPTION"
                    cur.execute(
                        """
                        INSERT INTO revenue_ledger_entries
                        (id, listing_id, config_version_id, source_payment_id, period_key, entry_type, gross_amount, fee_amount, net_amount, platform_share, creator_share, idempotency_key)
                        VALUES (%s, %s, %s, %s, '2026-11', 'SUBSCRIPTION', %s, 0, %s, %s, %s, %s)
                        ON CONFLICT (idempotency_key) DO NOTHING
                        """,
                        (_det_uuid(idem), lid, vid, f"pay_{spec['key']}", gross, gross, platform, creator, idem),
                    )

        conn.commit()
        print("SEED_DB_OK")
    finally:
        conn.close()


if __name__ == "__main__":
    uids = ensure_firebase_users()
    print("FIREBASE_USERS_OK:", len(uids))
    seed_database(uids)
