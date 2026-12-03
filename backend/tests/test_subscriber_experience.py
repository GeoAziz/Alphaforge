import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from firebase_config import verify_firebase_token
from routes.subscriber_routes import get_subscriber_service, router
from services.subscriber_service import SubscriberDomainError, SubscriberService


def _make_test_app(service: SubscriberService, uid: str = "user-alpha") -> FastAPI:
    app = FastAPI()
    app.include_router(router)
    app.dependency_overrides[verify_firebase_token] = lambda: uid
    app.dependency_overrides[get_subscriber_service] = lambda: service
    return app


def test_subscriber_routes_require_auth():
    app = FastAPI()
    app.include_router(router)
    client = TestClient(app)
    res = client.get("/v1/subscriber/accounts")
    assert res.status_code == 401


def test_tenant_isolation_between_subscribers():
    service = SubscriberService()
    sub_a = service.create_subscription(
        "user-a",
        strategy_id="strat-test",
        strategy_name="Tenant A Strategy",
        provider="Cipher",
        account_id="acc-kraken-01",
        allocation_pct=10.0,
        currency_cap=2000.0,
        idempotency_key="idem-a-1",
    )
    subs_b = service.list_subscriptions("user-b")
    assert all(s["id"] != sub_a["id"] for s in subs_b)


def test_d04_hybrid_allocation_and_shortfall_fail_closed():
    service = SubscriberService()
    # Account equity 48250, allocated 30000, reserved 2000, available 16250, 5% buffer = 2412.50 -> deployable ~ 13837.50
    sub = service.create_subscription(
        "user-1",
        strategy_id="strat-1",
        strategy_name="Cap Test",
        provider="Alpha",
        account_id="acc-kraken-01",
        allocation_pct=50.0,  # 24125
        currency_cap=5000.0,  # min(24125, 5000) = 5000
        idempotency_key="idem-cap-1",
    )
    assert sub["allocatedCapital"] == 5000.0
    assert sub["allocationPct"] == 50.0
    assert sub["currencyCap"] == 5000.0

    # Idempotent retry returns same subscription without double-deducting
    retry = service.create_subscription(
        "user-1",
        strategy_id="strat-1",
        strategy_name="Cap Test",
        provider="Alpha",
        account_id="acc-kraken-01",
        allocation_pct=50.0,
        currency_cap=5000.0,
        idempotency_key="idem-cap-1",
    )
    assert retry["id"] == sub["id"]

    # Exceeding deployable capital fails closed (no partial allocation)
    with pytest.raises(SubscriberDomainError) as exc:
        service.create_subscription(
            "user-1",
            strategy_id="strat-2",
            strategy_name="Too Large",
            provider="Alpha",
            account_id="acc-kraken-01",
            allocation_pct=100.0,
            currency_cap=20000.0,
        )
    assert exc.value.code == "INSUFFICIENT_AVAILABLE_CAPITAL"


def test_d07_d08_pause_and_terminate_release_capital():
    service = SubscriberService()
    paused = service.update_subscription_intent("user-1", "sub-001", "PAUSED_BY_SUBSCRIBER")
    assert paused["restriction"] == "EXIT_ONLY"
    assert paused["entryPermission"] == "BLOCKED"

    terminated = service.terminate_subscription("user-1", "sub-001", close_mode="MARKET_NOW")
    assert terminated["lifecycle"] == "TERMINATED"
    assert terminated["allocatedCapital"] == 0.0
    stmt = service.get_termination_statement("user-1", "sub-001")
    assert stmt["releasedCapital"] == 20000.0
    assert stmt["status"] == "FINALIZED"


def test_d12_exchange_key_scope_and_revocation():
    service = SubscriberService()
    with pytest.raises(SubscriberDomainError) as exc:
        service.connect_exchange(
            "user-1",
            account_id="acc-kraken-01",
            exchange="Kraken Pro",
            api_key_label="krk_key_12345678",
            permissions_scope=["READ", "TRADE", "WITHDRAW"],
        )
    assert exc.value.code == "FORBIDDEN_KEY_SCOPE"

    revoked = service.revoke_exchange("user-1", "acc-kraken-01")
    assert revoked["connectionStatus"] == "DISCONNECTED"
    subs = service.list_subscriptions("user-1")
    sub1 = next(s for s in subs if s["id"] == "sub-001")
    assert sub1["entryPermission"] == "BLOCKED"
    assert sub1["protectionState"] == "PROTECTION_UNKNOWN"


def test_d09_partial_fill_and_close_failure_escalation():
    service = SubscriberService()
    pos = service.record_partial_fill("user-1", "pos-901", 0.10)
    assert pos["status"] == "PARTIALLY_FILLED"
    assert pos["filledQuantity"] == 0.10

    for _ in range(3):
        pos = service.record_close_failure("user-1", "pos-901")
    assert pos["status"] == "CLOSE_FAILED_INTERVENTION_REQUIRED"
    incidents = service.list_incidents("user-1")
    assert incidents[0]["severity"] == "CRITICAL"


def test_http_endpoint_roundtrip():
    service = SubscriberService()
    app = _make_test_app(service, uid="user-http")
    client = TestClient(app)

    res = client.get("/v1/subscriber/performance")
    assert res.status_code == 200
    assert "twrPct" in res.json()
    assert "mwrPct" in res.json()

    res_consent = client.post(
        "/v1/subscriber/consents",
        json={"docType": "RISK_DISCLOSURE", "version": "2026.11"},
    )
    assert res_consent.status_code == 201
    assert res_consent.json()["version"] == "2026.11"

    res_status = client.get("/v1/subscriber/status")
    assert res_status.status_code == 200
    assert res_status.json()["mode"] == "SANDBOX_SEED"
    assert res_status.json()["authoritative"] is False


def test_live_db_hydration_and_fail_closed_persistence():
    class _FakeExec:
        def __init__(self, data):
            self.data = data

    class _FakeTable:
        def __init__(self, name: str, fail_write: bool):
            self.name = name
            self.fail_write = fail_write

        def select(self, *_args):
            return self

        def eq(self, *_args):
            return self

        def upsert(self, *_args):
            if self.fail_write:
                raise RuntimeError("DB write timeout")
            return self

        def insert(self, *_args):
            if self.fail_write:
                raise RuntimeError("DB insert timeout")
            return self

        def execute(self):
            if self.name == "subscriber_accounts":
                return _FakeExec([
                    {
                        "id": "db-acc-01",
                        "user_id": "uid-live",
                        "label": "Live DB Account",
                        "custody_model": "MODEL_A",
                        "exchange": "Kraken Pro",
                        "masked_key_id": "krk_••••1111",
                        "connection_status": "CONNECTED",
                        "currency": "USD",
                        "equity": 10000.0,
                        "available_capital": 10000.0,
                        "allocated_capital": 0.0,
                        "reserved_capital": 0.0,
                        "pending_withdrawals": 0.0,
                        "freshness": "CURRENT",
                        "last_updated": "2026-11-27T00:00:00Z",
                    }
                ])
            return _FakeExec([])

    class _FakeSupabase:
        def __init__(self, fail_write: bool):
            self.fail_write = fail_write

        def table(self, name: str):
            return _FakeTable(name, self.fail_write)

    class _FakeDb:
        is_mock_mode = False

        def __init__(self, fail_write: bool):
            self.supabase = _FakeSupabase(fail_write)

    live_service = SubscriberService(db=_FakeDb(fail_write=False))
    assert live_service.is_live_db is True
    accounts = live_service.list_accounts("uid-live")
    assert [a["id"] for a in accounts] == ["db-acc-01"]

    failing_service = SubscriberService(db=_FakeDb(fail_write=True))
    with pytest.raises(SubscriberDomainError) as exc:
        failing_service.create_subscription(
            "uid-live",
            strategy_id="strat-1",
            strategy_name="Fail Closed Test",
            provider="Alpha",
            account_id="db-acc-01",
            allocation_pct=10.0,
            currency_cap=500.0,
        )
    assert exc.value.code == "DATABASE_PERSISTENCE_ERROR"
    assert exc.value.status_code == 503


def test_strategy_evaluate_requires_auth_and_migration_manager_includes_all_phases():
    from routes.strategy_routes import router as strat_router
    from database.migration_manager import MigrationManager

    app = FastAPI()
    app.include_router(strat_router)
    client = TestClient(app)
    res = client.post("/v1/strategies/strat-1/evaluate", json={"sharpe_ratio": 1.2})
    assert res.status_code == 401

    files = [phase[2] for phase in MigrationManager.MIGRATION_PHASES]
    assert "migrations/001_strategies_architecture.sql" in files
    assert "migrations/002_route_hardening_rls.sql" in files
    assert "migrations/003_subscriber_experience.sql" in files
