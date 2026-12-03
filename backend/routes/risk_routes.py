"""
FastAPI Routes for Risk Management, Exposure Validation, and Leverage Enforcement.
Exposes POST /v1/risk/validate-trade to test real-time risk checks via CURL.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from database.db import get_db
from services.risk_manager import RiskManager

router = APIRouter(prefix="/v1/risk", tags=["Risk Management Engine"])

class TradeRiskCheckRequest(BaseModel):
    ticker: str = Field(..., example="BTCUSDT")
    signal_type: str = Field(..., example="BUY")
    confidence: float = Field(default=0.80, ge=0.0, le=1.0, example=0.85)
    stop_loss_price: Optional[float] = Field(None, example=93000.0)
    take_profit_price: Optional[float] = Field(None, example=101000.0)
    portfolio_balance: float = Field(default=100000.0, gt=0, example=100000.0)
    leverage: float = Field(default=1.0, gt=0, example=10.0)
    trade_type: str = Field(default="spot", example="perpetuals")
    current_volatility: Optional[float] = Field(default=0.02, example=0.06)
    historical_volatility: Optional[float] = Field(default=0.02, example=0.02)

class TradeRiskCheckResponse(BaseModel):
    approved: bool
    risk_score: float
    warnings: List[str]
    position_size: Optional[float] = None
    reason: str

@router.post("/validate-trade", response_model=TradeRiskCheckResponse, status_code=status.HTTP_200_OK)
async def validate_trade_risk(req: TradeRiskCheckRequest):
    """
    Validates a proposed trade against §7 Architecture risk boundaries:
    - Leverage limit check (Max 5x on perpetuals)
    - Mandatory stop-loss check (Hard reject if missing)
    - Position size and portfolio exposure checks
    - Volatility-adjusted sizing adaptation
    """
    db = get_db()
    risk_mgr = RiskManager(db)

    signal_dict = {
        "ticker": req.ticker,
        "signal_type": req.signal_type,
        "confidence": req.confidence,
        "stop_loss_price": req.stop_loss_price,
        "take_profit_price": req.take_profit_price,
    }

    result = await risk_mgr.validate_trade(
        user_id="anonymous_trader",
        signal=signal_dict,
        portfolio_balance=req.portfolio_balance,
        leverage=req.leverage,
        trade_type=req.trade_type,
        current_volatility=req.current_volatility or 0.0,
        historical_volatility=req.historical_volatility or 0.0
    )

    return TradeRiskCheckResponse(
        approved=result["approved"],
        risk_score=result["risk_score"],
        warnings=result.get("warnings", []),
        position_size=result.get("position_size"),
        reason=result.get("reason", "")
    )
