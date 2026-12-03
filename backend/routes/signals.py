"""
FastAPI Route for AI-Assisted Trading Signal Generation & Supervisory Risk Filter (AF-PROD-001).
Strictly enforces deterministic execution, risk budgeting caps, and structured audit contracts.
"""

import json
import logging
import math
import os
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any

from services.narrative_supervisory_filter import (
    NarrativeSupervisoryFilter,
    QuantSignal,
    LLMSentiment,
    SupervisoryAction,
    SupervisoryDecision
)
from services.quant_feature_contract import (
    FEATURE_CONTRACT_VERSION,
    FUNDING_PUBLICATION_DELAY_SECONDS,
    is_funding_publication_eligible,
)

try:
    from services.prospective_wire_listener import ProspectiveWireListener
except ImportError:
    ProspectiveWireListener = None

logger = logging.getLogger("alphaforge.routes.signals")


def _infer_macro_sentiment_with_qwen(
    instrument: str,
    headline_text: str,
    current_price: float,
    signal_id: str,
) -> tuple[LLMSentiment, Optional[float]]:
    """
    Queries the live Qwen2.5-7B + Decision 3 model on Colab via ProspectiveWireListener.
    Fails closed to (LLMSentiment.MALFORMED, None) if Colab is unreachable or returns malformed output.
    """
    if ProspectiveWireListener is None:
        return LLMSentiment.MALFORMED, None

    try:
        colab_url = os.getenv("COLAB_QWEN_URL", "").strip()
        bearer_token = os.getenv("COLAB_QWEN_TOKEN", "").strip()
        if not colab_url:
            return LLMSentiment.MALFORMED, None
        listener = ProspectiveWireListener(colab_base_url=colab_url, bearer_token=bearer_token)
        sentiment, conf = listener.extract_macro_sentiment(instrument, headline_text)
        if sentiment == LLMSentiment.MALFORMED:
            return LLMSentiment.MALFORMED, None
        return sentiment, conf
    except Exception as exc:
        logger.warning(f"Colab Qwen inference unavailable/failed for {instrument}: {exc}")
        return LLMSentiment.MALFORMED, None


# Funding-rate crowding thresholds (8h decimal rate; 0.0001 = 1 bps)
FUNDING_CROWDING_THRESHOLDS: Dict[str, float] = {
    "BTCUSDT": 0.0005,  # 5 bps
    "ETHUSDT": 0.0005,  # 5 bps
}
DEFAULT_FUNDING_CROWDING_THRESHOLD = 0.0003  # 3 bps
MAX_FUNDING_PENALTY = 0.15


def _evaluate_funding_adjustment(
    instrument: str,
    candidate_signal: QuantSignal,
    funding_rate: Optional[float],
    funding_exchange: Optional[str],
    funding_timestamp: Optional[str],
    funding_max_age_seconds: int,
    now_dt: datetime,
) -> tuple[float, Dict[str, Any]]:
    """
    Computes an auditable confidence penalty for crowded perpetual funding rates.
    Never reverses candidate_signal direction; returns (adjustment <= 0.0, telemetry_dict).
    """
    threshold = FUNDING_CROWDING_THRESHOLDS.get(instrument.upper(), DEFAULT_FUNDING_CROWDING_THRESHOLD)
    if funding_rate is None:
        return 0.0, {
            "indicator": "FUNDING_RATE",
            "value": None,
            "exchange": funding_exchange,
            "timestamp": funding_timestamp,
            "status": "MISSING",
            "threshold_8h": threshold,
            "penalty": 0.0,
        }

    if funding_timestamp:
        try:
            obs_dt = datetime.fromisoformat(funding_timestamp.replace("Z", "+00:00"))
            if obs_dt.tzinfo is None:
                obs_dt = obs_dt.replace(tzinfo=timezone.utc)
            t_settle = obs_dt.timestamp()
            t_decision = now_dt.timestamp()
            age_seconds = t_decision - t_settle
            if age_seconds < -60:
                return 0.0, {
                    "indicator": "FUNDING_RATE",
                    "value": funding_rate,
                    "exchange": funding_exchange,
                    "timestamp": funding_timestamp,
                    "status": "FUTURE_TIMESTAMP_LOOKAHEAD",
                    "age_seconds": round(age_seconds, 1),
                    "threshold_8h": threshold,
                    "penalty": 0.0,
                }
            if not is_funding_publication_eligible(t_settle, t_decision, FUNDING_PUBLICATION_DELAY_SECONDS):
                return 0.0, {
                    "indicator": "FUNDING_RATE",
                    "value": funding_rate,
                    "exchange": funding_exchange,
                    "timestamp": funding_timestamp,
                    "status": "NOT_YET_PUBLISHED",
                    "age_seconds": round(age_seconds, 1),
                    "publication_delay_seconds": FUNDING_PUBLICATION_DELAY_SECONDS,
                    "threshold_8h": threshold,
                    "penalty": 0.0,
                }
            if age_seconds > funding_max_age_seconds:
                return 0.0, {
                    "indicator": "FUNDING_RATE",
                    "value": funding_rate,
                    "exchange": funding_exchange,
                    "timestamp": funding_timestamp,
                    "status": "STALE",
                    "age_seconds": round(age_seconds, 1),
                    "threshold_8h": threshold,
                    "penalty": 0.0,
                }
        except ValueError:
            return 0.0, {
                "indicator": "FUNDING_RATE",
                "value": funding_rate,
                "exchange": funding_exchange,
                "timestamp": funding_timestamp,
                "status": "INVALID_TIMESTAMP",
                "threshold_8h": threshold,
                "penalty": 0.0,
            }

    crowded_long = candidate_signal == QuantSignal.BUY and funding_rate > threshold
    crowded_short = candidate_signal == QuantSignal.SELL and funding_rate < -threshold
    penalty = 0.0
    if crowded_long or crowded_short:
        excess_ratio = (abs(funding_rate) - threshold) / threshold
        penalty = round(min(MAX_FUNDING_PENALTY, 0.05 * (1.0 + excess_ratio)), 4)

    return -penalty, {
        "indicator": "FUNDING_RATE",
        "value": funding_rate,
        "exchange": funding_exchange or "UNSPECIFIED",
        "timestamp": funding_timestamp,
        "status": "CROWDED" if penalty > 0 else "FRESH_NORMAL",
        "threshold_8h": threshold,
        "penalty": -penalty,
    }

router = APIRouter(prefix="/v1/signals", tags=["Trading Signals (AF-PROD-001)"])

class SignalGenerationRequest(BaseModel):
    instrument: str = Field(..., min_length=2, max_length=32, example="BTCUSDT")
    timeframe: str = Field(default="1D", example="1D")
    current_price: float = Field(..., gt=0, example=96450.0)
    rsi_14: Optional[float] = Field(None, ge=0.0, le=100.0, example=67.5)
    macd_hist: Optional[float] = Field(None, example=-18.5)
    adx_14: Optional[float] = Field(None, ge=0.0, le=100.0, example=26.0)
    ema_ratio_12_26: Optional[float] = Field(None, example=0.012)
    vol_zscore_24: Optional[float] = Field(None, example=0.8)
    funding_rate: Optional[float] = Field(None, example=0.0004)
    funding_exchange: Optional[str] = Field(None, example="BINANCE")
    funding_timestamp: Optional[str] = Field(None, example="2026-11-25T05:00:00+00:00")
    funding_max_age_seconds: int = Field(default=28800, gt=0, example=28800)
    daily_volatility: Optional[float] = Field(default=0.025, gt=0, example=0.028)
    risk_reward_ratio: float = Field(default=2.5, gt=0, le=20.0, example=2.5)
    portfolio_equity: Optional[float] = Field(default=100000.0, gt=0, example=100000.0)
    committed_portfolio_risk_usd: Optional[float] = Field(default=1200.0, ge=0, example=1200.0)
    headline_text: Optional[str] = Field(None, example="Central banks coordinate emergency liquidity facility.")
    macro_sentiment: Optional[str] = Field(default="NEUTRAL", example="BULLISH")
    macro_confidence: Optional[float] = Field(default=0.5, ge=0.0, le=1.0, example=0.85)

class SignalResponseContract(BaseModel):
    signal_id: str
    instrument: str
    timeframe: str
    direction: str
    status: str
    entry: Optional[float] = None
    stop_loss: Optional[float] = None
    take_profit: Optional[float] = None
    risk_reward: Optional[float] = None
    confidence: Dict[str, Any]
    evidence: Dict[str, Any]
    risk: Dict[str, Any]
    invalidation_conditions: List[str]
    generated_at: str
    model_version: str = Field(default="AF-POLICY-V2.0-SUPERVISORY")
    reason_code: str

    model_config = {"protected_namespaces": ()}

@router.post("/generate", response_model=SignalResponseContract, status_code=status.HTTP_200_OK)
def generate_trading_signal(req: SignalGenerationRequest):
    """
    Evaluates market inputs, applies the deterministic 6-stage supervisory pipeline,
    and returns a structured, risk-budgeted SignalOutputContract.
    """
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()
    signal_id = f"AF-SIG-{int(now_dt.timestamp() * 1000)}-{req.instrument}"

    # 0. Numeric finiteness check (QP-01)
    for field_name, val in [
        ("current_price", req.current_price),
        ("macd_hist", req.macd_hist),
        ("adx_14", req.adx_14),
        ("ema_ratio_12_26", req.ema_ratio_12_26),
        ("vol_zscore_24", req.vol_zscore_24),
        ("daily_volatility", req.daily_volatility),
        ("funding_rate", req.funding_rate),
    ]:
        if val is not None and not math.isfinite(val):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Non-finite numeric value for '{field_name}'",
            )

    # 1. Missing Data Check (Stage 1 / US-007)
    if req.rsi_14 is None or req.macd_hist is None:
        return SignalResponseContract(
            signal_id=signal_id,
            instrument=req.instrument,
            timeframe=req.timeframe,
            direction="HOLD",
            status="RESEARCH_ONLY",
            confidence={
                "score": 0.0,
                "calibration_status": "DATA_INSUFFICIENT",
                "provenance": "PRE_FLIGHT_DATA_INTEGRITY_CHECK"
            },
            evidence={
                "quantitative": [],
                "narrative": [],
                "contradictions": ["Missing essential technical indicators (RSI or MACD timed out)"]
            },
            risk={
                "position_size": None,
                "position_size_usd": None,
                "stop_distance_pct": 0.0,
                "risk_budget_pct": 0.0,
                "portfolio_equity_usd": req.portfolio_equity,
                "max_risk_loss_usd": 0.0,
                "validation_status": "DATA_INCOMPLETE_REJECT"
            },
            invalidation_conditions=["Feeds incomplete or stale"],
            generated_at=now_iso,
            reason_code="REJECT_INSUFFICIENT_DATA"
        )

    # 2. Derive deterministic technical signal candidate & evidence-based score (QP-03 / QP-04)
    candidate_signal = QuantSignal.HOLD
    base_quant_evidence = 0.50

    if req.rsi_14 > 65 and req.macd_hist < 0:
        candidate_signal = QuantSignal.SELL
        rsi_extremity = min(0.15, ((req.rsi_14 - 65.0) / 35.0) * 0.15)
        base_quant_evidence = round(0.65 + rsi_extremity, 4)
    elif req.rsi_14 < 35 and req.macd_hist > 0:
        candidate_signal = QuantSignal.BUY
        rsi_extremity = min(0.15, ((35.0 - req.rsi_14) / 35.0) * 0.15)
        base_quant_evidence = round(0.65 + rsi_extremity, 4)

    # Regime classification (ADX-14)
    regime_label = "UNSPECIFIED"
    regime_adj = 0.0
    if req.adx_14 is not None:
        if req.adx_14 < 20.0:
            regime_label = "CHOPPY"
            regime_adj = -0.08 if candidate_signal != QuantSignal.HOLD else 0.0
        elif req.adx_14 >= 25.0:
            regime_label = "TRENDING"
            regime_adj = 0.03 if candidate_signal != QuantSignal.HOLD else 0.0
        else:
            regime_label = "TRANSITIONAL"

    # Volume confirmation (vol_zscore_24)
    volume_label = "UNSPECIFIED"
    volume_adj = 0.0
    if req.vol_zscore_24 is not None:
        if req.vol_zscore_24 >= 0.5:
            volume_label = "CONFIRMED"
            volume_adj = 0.04 if candidate_signal != QuantSignal.HOLD else 0.0
        elif req.vol_zscore_24 < -0.5:
            volume_label = "WEAK"
            volume_adj = -0.05 if candidate_signal != QuantSignal.HOLD else 0.0
        else:
            volume_label = "NEUTRAL"

    # 2b. Auditable Funding-Rate Confidence Adjustment
    funding_adj, funding_evidence = _evaluate_funding_adjustment(
        instrument=req.instrument,
        candidate_signal=candidate_signal,
        funding_rate=req.funding_rate,
        funding_exchange=req.funding_exchange,
        funding_timestamp=req.funding_timestamp,
        funding_max_age_seconds=req.funding_max_age_seconds,
        now_dt=now_dt,
    )
    adjusted_quant_confidence = round(
        max(0.0, min(1.0, base_quant_evidence + regime_adj + volume_adj + funding_adj)), 4
    )

    # Map sentiment enum safely, or infer via Qwen when headline_text is provided without explicit overrides
    sentiment_map = {
        "BULLISH": LLMSentiment.BULLISH,
        "BEARISH": LLMSentiment.BEARISH,
        "NEUTRAL": LLMSentiment.NEUTRAL
    }
    if req.headline_text and "macro_sentiment" not in req.model_fields_set and "macro_confidence" not in req.model_fields_set:
        nlp_sentiment, effective_macro_confidence = _infer_macro_sentiment_with_qwen(
            instrument=req.instrument,
            headline_text=req.headline_text,
            current_price=req.current_price,
            signal_id=signal_id,
        )
    else:
        nlp_sentiment = sentiment_map.get(req.macro_sentiment.upper() if req.macro_sentiment else "NEUTRAL", LLMSentiment.NEUTRAL)
        effective_macro_confidence = req.macro_confidence

    # 3. Execute 6-Stage Deterministic Supervisory Filter
    supervisor = NarrativeSupervisoryFilter()
    decision: SupervisoryDecision = supervisor.evaluate(
        candidate_signal=candidate_signal,
        llm_sentiment=nlp_sentiment,
        confidence=effective_macro_confidence,
        asset_symbol=req.instrument,
        current_price=req.current_price,
        headline_context=req.headline_text
    )

    # 4. Volatility-Adjusted Risk Sizing & Portfolio Cap Enforcement (US-004)
    # Stop distance = 1.5 * daily volatility
    stop_distance_pct = req.daily_volatility * 1.5
    stop_dollar_per_unit = req.current_price * stop_distance_pct

    # Max single trade budget = 1.5% of equity
    single_risk_budget_usd = req.portfolio_equity * 0.015

    # Max portfolio cap = 2.0% of equity
    max_portfolio_risk_usd = req.portfolio_equity * 0.02
    remaining_headroom_usd = max(0.0, max_portfolio_risk_usd - req.committed_portfolio_risk_usd)

    # Constrained budget is min(single_budget, remaining_headroom)
    allowed_dollar_risk = min(single_risk_budget_usd, remaining_headroom_usd)

    is_active_trade = (decision.final_signal in ["BUY", "SELL"]) and (allowed_dollar_risk > 0)

    if is_active_trade:
        raw_position_size = allowed_dollar_risk / stop_dollar_per_unit
        position_size = math.floor(raw_position_size * 10000) / 10000
        if position_size > 0:
            position_size_usd = round(position_size * req.current_price, 2)
            allocated_dollar_risk = round(position_size * stop_dollar_per_unit, 2)
        else:
            is_active_trade = False
            position_size = None
            position_size_usd = None
            allocated_dollar_risk = 0.0
    else:
        position_size = None
        position_size_usd = None
        allocated_dollar_risk = 0.0

    # 5. Format Quantitative and Contradiction Evidence
    quant_evidence = [
        {"indicator": "RSI_14", "value": req.rsi_14, "condition": "BEARISH" if req.rsi_14 > 65 else ("BULLISH" if req.rsi_14 < 35 else "NEUTRAL")},
        {"indicator": "MACD_HIST", "value": req.macd_hist, "condition": "NEGATIVE" if req.macd_hist < 0 else "POSITIVE"},
        funding_evidence,
    ]

    narr_evidence = []
    if req.headline_text:
        narr_evidence.append({
            "source": "WIRE_HEADLINE",
            "text": req.headline_text,
            "sentiment": nlp_sentiment.value,
            "confidence": req.macro_confidence
        })

    # Trade parameters if active
    entry = None
    stop_loss = None
    take_profit = None
    rrr = None
    invalidation = []

    if is_active_trade:
        entry = req.current_price
        if decision.final_signal == "BUY":
            stop_loss = round(entry - stop_dollar_per_unit, 2)
            take_profit = round(entry + (stop_dollar_per_unit * req.risk_reward_ratio), 2)
            rrr = req.risk_reward_ratio
            invalidation.append(f"Price closes below {stop_loss}")
        elif decision.final_signal == "SELL":
            stop_loss = round(entry + stop_dollar_per_unit, 2)
            take_profit = round(entry - (stop_dollar_per_unit * req.risk_reward_ratio), 2)
            rrr = req.risk_reward_ratio
            invalidation.append(f"Price closes above {stop_loss}")
    else:
        invalidation.append("No active trade entered")

    contradictions = []
    if decision.action == SupervisoryAction.VETOED:
        contradictions.append(f"Technical {candidate_signal.value} contradicted by macro narrative -> {decision.reason_code}")
    elif decision.action == SupervisoryAction.ESCALATED:
        contradictions.append(f"Uncertain macro catalyst triggered escalation to HOLD -> {decision.reason_code}")

    return SignalResponseContract(
        signal_id=signal_id,
        instrument=req.instrument,
        timeframe=req.timeframe,
        direction=decision.final_signal,
        status="RESEARCH_ONLY",
        entry=entry,
        stop_loss=stop_loss,
        take_profit=take_profit,
        risk_reward=rrr,
        confidence={
            "score": (
                adjusted_quant_confidence
                if decision.action in (SupervisoryAction.FALLBACK, SupervisoryAction.MAINTAIN)
                or nlp_sentiment == LLMSentiment.NEUTRAL
                else (effective_macro_confidence if effective_macro_confidence is not None else adjusted_quant_confidence)
            ),
            "base_quant_evidence": base_quant_evidence,
            "regime_classification": regime_label,
            "regime_adjustment": regime_adj,
            "volume_confirmation": volume_label,
            "volume_adjustment": volume_adj,
            "funding_adjustment": funding_adj,
            "calibration_status": "UNSCALED_EVIDENCE_SCORE",
            "provenance": "DETERMINISTIC_SUPERVISORY_ENGINE"
        },
        evidence={
            "quantitative": quant_evidence,
            "narrative": narr_evidence,
            "contradictions": contradictions
        },
        risk={
            "position_size": position_size,
            "position_size_usd": position_size_usd,
            "stop_distance_pct": round(stop_distance_pct * 100, 2),
            "risk_budget_pct": round((allocated_dollar_risk / req.portfolio_equity) * 100, 2) if is_active_trade else 0.0,
            "portfolio_equity_usd": req.portfolio_equity,
            "max_risk_loss_usd": allocated_dollar_risk,
            "validation_status": "APPROVED" if is_active_trade else "VETOED_OR_HOLD"
        },
        invalidation_conditions=invalidation,
        generated_at=now_iso,
        model_version="AF-POLICY-V2.0-SUPERVISORY",
        reason_code=decision.reason_code
    )
