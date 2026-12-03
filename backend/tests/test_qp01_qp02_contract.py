"""
Tests for QP-01 (Live Input Integrity & DISC-TS3-018 Publication Eligibility)
and QP-02 (Shared 32-Feature Contract & Manifest).
"""

import sys
from datetime import datetime, timedelta, timezone
from unittest.mock import MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient

if "services.execution_service" not in sys.modules:
    sys.modules["services.execution_service"] = MagicMock()

from routes.signals import router
from services.quant_feature_contract import (
    FEATURE_CONTRACT_VERSION,
    FUNDING_PUBLICATION_DELAY_SECONDS,
    LIVE_CONSUMED_FEATURES,
    build_feature_manifest,
    is_funding_publication_eligible,
)
from simulation.data.feature_pipeline import FEATURE_REGISTRY

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_qp02_manifest_covers_all_32_features_and_live_flags():
    manifest = build_feature_manifest(FEATURE_REGISTRY)
    assert FEATURE_CONTRACT_VERSION == "AF-QFC-V1.0"
    assert len(manifest) == 32
    live_consumed = {k for k, v in manifest.items() if v["consumed_by_live"]}
    assert live_consumed == {
        "rsi_14",
        "macd_hist",
        "funding_rate_cur",
        "adx_14",
        "ema_ratio_12_26",
        "vol_zscore_24",
    }
    assert live_consumed == LIVE_CONSUMED_FEATURES


def test_qp02_disc_ts3_018_publication_eligibility():
    t_dec = 1_700_000_000.0
    assert is_funding_publication_eligible(t_dec - 300, t_dec, FUNDING_PUBLICATION_DELAY_SECONDS) is True
    assert is_funding_publication_eligible(t_dec - 299, t_dec, FUNDING_PUBLICATION_DELAY_SECONDS) is False
    assert is_funding_publication_eligible(t_dec + 10, t_dec, FUNDING_PUBLICATION_DELAY_SECONDS) is False


def test_qp01_rsi_bounds_rejected():
    r_high = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "rsi_14": 105.0, "macd_hist": 1.0
    })
    assert r_high.status_code == 422

    r_low = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT", "current_price": 96450.0, "rsi_14": -1.0, "macd_hist": 1.0
    })
    assert r_low.status_code == 422


def test_qp01_funding_not_yet_published_within_300s():
    recent_ts = (datetime.now(timezone.utc) - timedelta(seconds=60)).isoformat()
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 30.0,
        "macd_hist": 12.0,
        "funding_rate": 0.0020,
        "funding_timestamp": recent_ts,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "RESEARCH_ONLY"
    assert d["confidence"]["funding_adjustment"] == 0.0
    funding_ev = [e for e in d["evidence"]["quantitative"] if e["indicator"] == "FUNDING_RATE"][0]
    assert funding_ev["status"] == "NOT_YET_PUBLISHED"
