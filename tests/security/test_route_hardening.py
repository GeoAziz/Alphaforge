import urllib.request
import urllib.error


BASE_URL = "http://127.0.0.1:9002"


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


opener = urllib.request.build_opener(NoRedirect)


def test_protected_routes_redirect_unauthenticated():
    for route in [
        "/portfolio",
        "/portfolio/positions",
        "/overview",
        "/reviewer/queue",
        "/capital",
        "/transactions",
        "/incidents",
    ]:
        try:
            opener.open(f"{BASE_URL}{route}")
            raise AssertionError(f"Expected 307 for {route}")
        except urllib.error.HTTPError as e:
            assert e.code == 307, f"{route} returned {e.code}, expected 307"


def test_signals_evaluate_requires_session():
    req = urllib.request.Request(
        f"{BASE_URL}/api/signals/evaluate",
        data=b"{}",
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        opener.open(req)
        raise AssertionError("Expected 401 for /api/signals/evaluate")
    except urllib.error.HTTPError as e:
        assert e.code == 401, f"Expected 401, got {e.code}"


if __name__ == "__main__":
    test_protected_routes_redirect_unauthenticated()
    test_signals_evaluate_requires_session()
    print("ALL ROUTE HARDENING CHECKS PASSED")
