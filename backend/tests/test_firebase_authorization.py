from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from firebase_config import require_self_or_admin


class _UsersQuery:
    def __init__(self, users):
        self.users = users
        self.filters = {}

    def select(self, _columns):
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def limit(self, _count):
        return self

    def execute(self):
        data = [
            user for user in self.users
            if all(user.get(column) == value for column, value in self.filters.items())
        ]
        return SimpleNamespace(data=data)


class _Database:
    def __init__(self, users, paper_trades=None):
        self.supabase = self
        self.users = users
        self.paper_trades = paper_trades or []

    def table(self, name):
        if name == "users":
            return _UsersQuery(self.users)
        if name == "paper_trades":
            return _PaperTradesQuery(self.paper_trades)
        raise AssertionError(f"Unexpected table: {name}")


class _PaperTradesQuery:
    def __init__(self, trades):
        self.trades = trades
        self.filters = {}

    def select(self, _columns):
        return self

    def eq(self, column, value):
        self.filters[column] = value
        return self

    def limit(self, _count):
        return self

    def execute(self):
        data = [
            trade for trade in self.trades
            if all(trade.get(column) == value for column, value in self.filters.items())
        ]
        return SimpleNamespace(data=data)


def test_owner_can_use_database_user_id():
    db = _Database([{"id": "db-user-id", "firebase_uid": "firebase-user-id"}])

    require_self_or_admin("db-user-id", "firebase-user-id", db)


def test_owner_cannot_access_another_users_database_id():
    db = _Database([{"id": "other-db-id", "firebase_uid": "other-firebase-id"}])

    with pytest.raises(HTTPException) as error:
        require_self_or_admin("other-db-id", "firebase-user-id", db)

    assert error.value.status_code == 403


def test_admin_can_access_another_users_database_id(monkeypatch):
    monkeypatch.setenv("ADMIN_UIDS", "admin-user")
    db = _Database([])

    require_self_or_admin("other-db-id", "admin-user", db)


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("endpoint_name", "kwargs"),
    [
        ("create_audit_log", {"user_id": "other-db-id"}),
        ("get_risk_settings", {"user_id": "other-db-id"}),
        ("update_risk_settings", {"user_id": "other-db-id"}),
        ("get_external_signals", {"user_id": "other-db-id"}),
        ("get_user_strategies", {"user_id": "other-db-id"}),
        ("subscribe_to_strategy", {"user_id": "other-db-id", "strategy_id": "strategy-id"}),
        ("get_user_subscriptions", {"user_id": "other-db-id"}),
        ("start_paper_trade_strategy", {"user_id": "other-db-id", "strategy_id": "strategy-id"}),
        ("get_creator_verification", {"user_id": "other-db-id"}),
        ("submit_strategy_for_verification", {"user_id": "other-db-id"}),
        ("create_creator_profile", {"user_id": "other-db-id"}),
        ("subscribe_to_creator", {"user_id": "other-db-id", "creator_id": "creator-id"}),
        ("copy_creator_strategy", {"user_id": "other-db-id", "strategy_id": "strategy-id"}),
        ("send_notification", {"request": {"user_id": "other-db-id"}}),
    ],
)
async def test_user_scoped_routes_reject_another_users_database_id(
    endpoint_name, kwargs, monkeypatch
):
    import main

    monkeypatch.setattr(
        main,
        "db",
        _Database([{"id": "other-db-id", "firebase_uid": "other-firebase-id"}]),
    )
    endpoint = getattr(main, endpoint_name)

    with pytest.raises(HTTPException) as error:
        await endpoint(**kwargs, firebase_uid="caller-firebase-id")

    assert error.value.status_code == 403


@pytest.mark.asyncio
async def test_paper_trade_creation_rejects_another_users_account(monkeypatch):
    import main

    monkeypatch.setattr(
        main,
        "db",
        _Database([{"id": "other-db-id", "firebase_uid": "other-firebase-id"}]),
    )

    with pytest.raises(HTTPException) as error:
        await main.create_paper_trade(
            SimpleNamespace(user_id="other-db-id"),
            firebase_uid="caller-firebase-id",
        )

    assert error.value.status_code == 403


@pytest.mark.asyncio
async def test_paper_trade_close_rejects_another_users_trade(monkeypatch):
    import main

    monkeypatch.setattr(
        main,
        "db",
        _Database(
            [{"id": "other-db-id", "firebase_uid": "other-firebase-id"}],
            [{"id": "trade-id", "user_id": "other-db-id"}],
        ),
    )

    with pytest.raises(HTTPException) as error:
        await main.close_paper_trade(
            "trade-id",
            exit_price=100,
            firebase_uid="caller-firebase-id",
        )

    assert error.value.status_code == 403


class _BacktestService:
    async def get_backtest_results(self, _backtest_id):
        return {
            "success": True,
            "backtest": {"id": "backtest-id", "user_id": "other-db-id"},
        }

    async def get_equity_curve(self, _backtest_id):
        return {"success": True, "equity_curve": []}


@pytest.mark.asyncio
@pytest.mark.parametrize("endpoint_name", ["get_backtest_results", "get_equity_curve"])
async def test_backtest_routes_reject_another_users_results(endpoint_name, monkeypatch):
    import main

    monkeypatch.setattr(
        main,
        "db",
        _Database([{"id": "other-db-id", "firebase_uid": "other-firebase-id"}]),
    )
    monkeypatch.setattr(main, "backtest_service", _BacktestService())

    with pytest.raises(HTTPException) as error:
        await getattr(main, endpoint_name)(
            "backtest-id",
            firebase_uid="caller-firebase-id",
        )

    assert error.value.status_code == 403
