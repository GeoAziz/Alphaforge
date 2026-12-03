from datetime import datetime, timezone
from types import SimpleNamespace

from fastapi import FastAPI
from fastapi.testclient import TestClient

from firebase_config import verify_firebase_token
from routes import chart_workspaces


class _Mappings:
    def __init__(self, value):
        self.value = value

    def one(self):
        assert self.value is not None
        return self.value

    def one_or_none(self):
        return self.value

    def all(self):
        return self.value


class _Result:
    def __init__(self, value):
        self.value = value

    def mappings(self):
        return _Mappings(self.value)


class _Connection:
    def __init__(self, store):
        self.store = store

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def execute(self, statement, params):
        query = str(statement).lstrip()
        if query.startswith("INSERT"):
            now = datetime.now(timezone.utc)
            row = {
                "id": params["id"],
                "tenant_id": params["tenant_id"],
                "user_id": params["user_id"],
                "name": params["name"],
                "layout": __import__("json").loads(params["layout"]),
                "version": 1,
                "created_at": now,
                "updated_at": now,
            }
            self.store[str(row["id"])] = row
            return _Result(row)

        if query.startswith("SELECT") and "ORDER BY updated_at DESC" in query:
            rows = [
                row for row in self.store.values()
                if row["tenant_id"] == params["tenant_id"] and row["user_id"] == params["user_id"]
            ]
            return _Result(rows)

        row = self.store.get(str(params["id"]))
        owned = row and row["tenant_id"] == params["tenant_id"] and row["user_id"] == params["user_id"]
        if query.startswith("UPDATE"):
            if not owned or row["version"] != params["expected_version"]:
                return _Result(None)
            row.update(
                name=params["name"],
                layout=__import__("json").loads(params["layout"]),
                version=row["version"] + 1,
                updated_at=datetime.now(timezone.utc),
            )
            return _Result(row)
        if query.startswith("DELETE"):
            if not owned or row["version"] != params["version"]:
                return _Result(None)
            del self.store[str(params["id"])]
            return _Result({"id": params["id"]})
        return _Result(row if owned else None)


class _Engine:
    def __init__(self):
        self.store = {}

    def begin(self):
        return _Connection(self.store)


class _Database:
    is_mock_mode = False

    def __init__(self):
        self.engine = _Engine()


def _client(uid="user-a"):
    app = FastAPI()
    app.include_router(chart_workspaces.router)
    app.dependency_overrides[verify_firebase_token] = lambda: uid
    app.dependency_overrides[chart_workspaces.get_workspace_database] = lambda: database
    return TestClient(app)


database = _Database()


def test_workspace_owner_scope_and_optimistic_version_conflicts():
    database.engine.store.clear()
    owner_client = _client("user-a")
    created = owner_client.post("/api/v1/chart/workspaces", json={"name": "Research", "layout": {"panes": []}})
    assert created.status_code == 201
    workspace = created.json()

    other_client = _client("user-b")
    assert other_client.get(f"/api/v1/chart/workspaces/{workspace['id']}").status_code == 404
    assert other_client.get("/api/v1/chart/workspaces").json() == []

    updated = owner_client.put(
        f"/api/v1/chart/workspaces/{workspace['id']}",
        json={"name": "Research 2", "layout": {"panes": [{"id": "p1"}]}, "version": 1},
    )
    assert updated.status_code == 200
    conflict = owner_client.put(
        f"/api/v1/chart/workspaces/{workspace['id']}",
        json={"name": "Stale draft", "layout": {"panes": []}, "version": 1},
    )
    assert conflict.status_code == 409
    assert conflict.json()["detail"]["current"]["version"] == 2


def test_workspace_payload_cannot_choose_owner_and_missing_auth_fails_closed():
    client = _client()
    rejected = client.post(
        "/api/v1/chart/workspaces",
        json={"name": "Injected", "layout": {}, "user_id": "victim", "tenant_id": "victim-tenant"},
    )
    assert rejected.status_code == 422

    app = FastAPI()
    app.include_router(chart_workspaces.router)
    unauthenticated = TestClient(app)
    assert unauthenticated.get("/api/v1/chart/workspaces").status_code == 401
