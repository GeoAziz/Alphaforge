"""
AlphaForge Signal Decision Service API
Exposes the AF-PROD-001 6-stage deterministic supervisory decision engine as a FastAPI service.
"""

from fastapi import FastAPI, Depends, HTTPException, Header
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
import requests

from backend.services.narrative_supervisory_filter import (
    NarrativeSupervisoryFilter,
    Stage1QuantitativeSignal,
    Stage3NarrativeAssessment,
    SignalOutputContract
)

app = FastAPI(
    title="AlphaForge Trading Signal Engine",
    description="AF-PROD-001 Deterministic 6-Stage Signal Generation & Supervisory Risk Filter",
    version="1.0.0"
)

AUTH_TOKEN = "af-decision3-research-secret-2026"
filter_engine = NarrativeSupervisoryFilter()

class SignalGenerationRequest(BaseModel):
    instrument: str = Field(..., example="BTCUSDT")
    timeframe: str = Field("1D", example="1D")
    raw_direction: str = Field(..., example="SELL")
    entry_price: float = Field(..., example=96500.0)
    stop_loss: float = Field(..., example=99395.0)
    take_profit: float = Field(..., example=90710.0)
    volatility_atr: float = Field(..., example=2700.0)
    rsi: Optional[float] = Field(None, example=67.5)
    macd_histogram: Optional[float] = Field(None, example=-18.5)
    funding_rate: Optional[float] = Field(None, example=0.0012)
    portfolio_equity: float = Field(100000.0, example=100000.0)
    committed_portfolio_risk_usd: float = Field(1200.0, example=1200.0)
    news_headline: Optional[str] = Field(None, example="Central banks coordinate emergency liquidity facility.")
    nlp_ingress_url: Optional[str] = Field("https://hospitality-sharon-worship-alter.trycloudflare.com")

def verify_token(authorization: Optional[str] = Header(None)):
    if authorization != f"Bearer {AUTH_TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")
    return True

@app.get("/health")
def health():
    return {"status": "ok", "service": "alphaforge-signal-decision-service"}

@app.post("/v1/signals/evaluate", response_model=Dict[str, Any])
def evaluate_signal(req: SignalGenerationRequest, authorized: bool = Depends(verify_token)):
    # 1. Construct Stage 1 Quantitative Signal
    now_iso = datetime.now(timezone.utc).isoformat()
    quant_sig = Stage1QuantitativeSignal(
        instrument=req.instrument,
        raw_direction=req.raw_direction,
        entry_price=req.entry_price,
        stop_loss=req.stop_loss,
        take_profit=req.take_profit,
        volatility_atr=req.volatility_atr,
        rsi=req.rsi,
        macd_histogram=req.macd_histogram,
        funding_rate=req.funding_rate,
        timestamp=now_iso,
        data_quality_status="VALID"
    )

    # 2. Extract Stage 3 Narrative from Live Colab Endpoint if headline provided
    narrative_assessment = None
    if req.news_headline and req.nlp_ingress_url:
        try:
            resp = requests.post(
                f"{req.nlp_ingress_url}/v1/extract",
                headers={"Authorization": f"Bearer {AUTH_TOKEN}"},
                json={"text": req.news_headline, "max_new_tokens": 40, "temperature": 0.0},
                timeout=15
            )
            if resp.status_code == 200:
                data = resp.json().get("extracted", {})
                narrative_assessment = Stage3NarrativeAssessment(
                    sentiment=data.get("sentiment", "NEUTRAL"),
                    confidence=data.get("confidence", 0.5),
                    headline_text=req.news_headline,
                    timestamp=now_iso,
                    data_quality_status="VALID"
                )
        except Exception:
            pass

    # 3. Execute 6-Stage Deterministic Supervisory Filter
    result = filter_engine.evaluate(
        quant_signal=quant_sig,
        narrative=narrative_assessment,
        portfolio_equity=req.portfolio_equity,
        committed_risk_usd=req.committed_portfolio_risk_usd
    )

    return result.to_dict()
