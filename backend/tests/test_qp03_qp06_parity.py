"""
QP-03, QP-04, QP-05, QP-06: Evidence-based confidence, regime/volume adjustments,
and historical/live feature parity verification.
"""

import sys
from unittest.mock import MagicMock

from fastapi import FastAPI
from fastapi.testclient import TestClient

if "services.execution_service" not in sys.modules:
    sys.modules["services.execution_service"] = MagicMock()

from routes.signals import router
from services.quant_feature_contract import (
    FUNDING_PUBLICATION_DELAY_SECONDS,
    is_funding_publication_eligible,
)
from simulation.data.feature_pipeline import compute_funding_features_at_timestamp

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_qp05_historical_live_funding_publication_parity():
    """
    Verify DISC-TS3-018 parity between simulation feature_pipeline and live contract:
    At 08:00:00 UTC, the 08:00:00 settlement is NOT yet published (300s delay),
    whereas at 08:05:00 UTC it IS published.
    """
    t_settle_08 = 1_700_035_200  # 08:00:00
    events = [(t_settle_08 - 28800, 0.0002), (t_settle_08, 0.0004)]

    # At exactly 08:00:00: only 1 event eligible in (t-24h, t] (08:00:00 excluded by 300s delay)
    sim_at_08 = compute_funding_features_at_timestamp(t_settle_08, events, FUNDING_PUBLICATION_DELAY_SECONDS)
    assert is_funding_publication_eligible(t_settle_08, t_settle_08) is False
    assert sim_at_08["funding_rate_cur"] == 0.0002

    # At 08:05:00: 08:00:00 settlement is now published
    t_0805 = t_settle_08 + 300
    sim_at_0805 = compute_funding_features_at_timestamp(t_0805, events, FUNDING_PUBLICATION_DELAY_SECONDS)
    assert is_funding_publication_eligible(t_settle_08, t_0805) is True
    assert sim_at_0805["funding_rate_cur"] == 0.0004


def test_qp03_qp04_regime_volume_and_evidence_observability():
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 28.0,
        "macd_hist": 10.0,
        "adx_14": 15.0,       # CHOPPY (-0.08)
        "vol_zscore_24": 1.2, # CONFIRMED (+0.04)
    })
    assert r.status_code == 200
    c = r.json()["confidence"]
    assert c["calibration_status"] == "UNSCALED_EVIDENCE_SCORE"
    assert c["regime_classification"] == "CHOPPY"
    assert c["regime_adjustment"] == -0.08
    assert c["volume_confirmation"] == "CONFIRMED"
    assert c["volume_adjustment"] == 0.04
    assert c["score"] == round(c["base_quant_evidence"] - 0.08 + 0.04, 4)


def test_qp06_extreme_volatility_still_respects_risk_cap():
    r = client.post("/v1/signals/generate", json={
        "instrument": "BTCUSDT",
        "current_price": 96450.0,
        "rsi_14": 25.0,
        "macd_hist": 15.0,
        "daily_volatility": 0.25,  # extreme 25% daily vol
        "portfolio_equity": 100000.0,
        "committed_portfolio_risk_usd": 0.0,
    })
    assert r.status_code == 200
    d = r.json()
    assert d["status"] == "RESEARCH_ONLY"
    assert d["risk"]["max_risk_loss_usd"] <= 1500.0
