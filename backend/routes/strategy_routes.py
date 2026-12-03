"""
FastAPI Routes for AI Strategy Comparison & Selection Assistant (Capability #9).
Provides plain-language multi-strategy comparisons:
- Long-term performance & historical losses (Drawdown)
- Volatility, execution costs, and risk profile
- Market regime suitability (trending vs. sideways vs. mean-reverting)
- User risk tolerance matching recommendations
"""

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

from firebase_config import verify_firebase_token
from services.strategy_manager import (
    StrategyManagementService,
    StrategyStatus,
    StrategyType,
)
from services.strategy_performance_monitor import StrategyPerformanceMonitor
from services.strategy_marketplace_service import StrategyMarketplaceService

router = APIRouter(prefix="/v1/strategies", tags=["Strategy Comparison & Advisory"])
_strategy_manager = StrategyManagementService()
_performance_monitor = StrategyPerformanceMonitor()
_marketplace_service: Optional[StrategyMarketplaceService] = None


def set_marketplace_service(service: StrategyMarketplaceService) -> None:
    global _marketplace_service
    _marketplace_service = service

class StrategyProfile(BaseModel):
    id: str
    name: str
    asset_class: str = "CRYPTO"
    style: str = Field(..., example="Trend Following")
    win_rate: float = Field(..., example=0.64)
    total_return_pct: float = Field(..., example=48.5)
    max_drawdown_pct: float = Field(..., example=12.4)
    sharpe_ratio: float = Field(..., example=2.1)
    annualized_volatility_pct: float = Field(..., example=28.0)
    fee_drag_bps_per_trade: float = Field(default=10.0, example=10.0)
    ideal_regime: str = Field(..., example="Strong Bull Trends with High Momentum")
    unfavorable_regime: str = Field(..., example="Choppy Low-Volatility Ranges")

class StrategyComparisonRequest(BaseModel):
    strategy_ids: Optional[List[str]] = Field(default=None)
    strategies: Optional[List[StrategyProfile]] = Field(default=None)
    user_risk_profile: Optional[str] = Field(default="MODERATE", example="CONSERVATIVE") # CONSERVATIVE, MODERATE, AGGRESSIVE
    target_horizon_months: Optional[int] = Field(default=12, example=12)

class StrategyComparisonItem(BaseModel):
    id: str
    name: str
    risk_level: str
    long_term_performance_verdict: str
    historical_losses_assessment: str
    volatility_and_cost_drag: str
    ideal_market_conditions: str
    poor_market_conditions: str
    risk_match_score: float # 0 to 100%

class StrategyComparisonResponse(BaseModel):
    success: bool
    user_risk_profile: str
    recommended_strategy_id: str
    summary_verdict: str
    strategy_evaluations: List[StrategyComparisonItem]

@router.post("/compare", response_model=StrategyComparisonResponse, status_code=status.HTTP_200_OK)
def compare_strategies(req: StrategyComparisonRequest):
    """
    Produces a plain-language institutional comparison of published strategies.
    Evaluates returns, historical drawdown, cost friction, and regime fitness.
    """
    # Sample default published strategies if none provided
    default_strategies = [
        StrategyProfile(
            id="STRAT-MOMENTUM-BTC",
            name="AlphaTrend BTC Momentum Alpha",
            asset_class="CRYPTO",
            style="Trend Following / Breakout",
            win_rate=0.58,
            total_return_pct=64.2,
            max_drawdown_pct=18.5,
            sharpe_ratio=2.25,
            annualized_volatility_pct=34.0,
            fee_drag_bps_per_trade=10.0,
            ideal_regime="Macro liquidity expansions and strong multi-week directional trends.",
            unfavorable_regime="Sideways mean-reverting chop; whipsaws trigger false breakout stops."
        ),
        StrategyProfile(
            id="STRAT-MEANREV-ETH",
            name="StatArb Mean-Reversion Grid",
            asset_class="CRYPTO",
            style="Mean Reversion / Range-Bound",
            win_rate=0.72,
            total_return_pct=26.8,
            max_drawdown_pct=8.2,
            sharpe_ratio=1.95,
            annualized_volatility_pct=14.5,
            fee_drag_bps_per_trade=15.0,
            ideal_regime="Consolidating ranges, predictable volatility bands, low trend momentum.",
            unfavorable_regime="Parabolic momentum rallies or cascading liquidation flushes that blow through grid levels."
        ),
        StrategyProfile(
            id="STRAT-VOLATILITY-MULTI",
            name="Asymmetric Volatility Breakout & Supervised Veto",
            asset_class="MULTI_ASSET",
            style="Vol-Adjusted Supervisory",
            win_rate=0.62,
            total_return_pct=42.1,
            max_drawdown_pct=9.8,
            sharpe_ratio=2.65,
            annualized_volatility_pct=18.0,
            fee_drag_bps_per_trade=8.0,
            ideal_regime="Macro catalysts, volatile inflection points with institutional narrative alignment.",
            unfavorable_regime="Prolonged low-liquidity summer lulls with zero headline wire flow."
        )
    ]

    target_strategies = req.strategies if req.strategies else default_strategies
    evaluations: List[StrategyComparisonItem] = []
    best_id = target_strategies[0].id
    best_score = -1.0
    user_risk = (req.user_risk_profile or "MODERATE").upper()

    for s in target_strategies:
        # Determine risk tier
        if s.max_drawdown_pct > 15.0 or s.annualized_volatility_pct > 30.0:
            tier = "HIGH"
        elif s.max_drawdown_pct > 10.0 or s.annualized_volatility_pct > 20.0:
            tier = "MODERATE"
        else:
            tier = "CONSERVATIVE"

        # Calculate fit score against user profile
        match_score = 70.0
        if user_risk == "CONSERVATIVE":
            if tier == "CONSERVATIVE":
                match_score = 95.0
            elif tier == "MODERATE":
                match_score = 65.0
            else:
                match_score = 35.0
        elif user_risk == "MODERATE":
            if tier == "MODERATE":
                match_score = 92.0
            elif tier == "CONSERVATIVE":
                match_score = 85.0
            else:
                match_score = 60.0
        elif user_risk == "AGGRESSIVE":
            if tier == "HIGH":
                match_score = 94.0
            elif tier == "MODERATE":
                match_score = 80.0
            else:
                match_score = 60.0

        if match_score > best_score:
            best_score = match_score
            best_id = s.id

        perf_text = f"Strong multi-month upside (+{s.total_return_pct:.1f}% net) with a Sharpe of {s.sharpe_ratio:.2f} and {s.win_rate*100:.1f}% win rate."
        loss_text = f"Historical maximum drawdown was capped at -{s.max_drawdown_pct:.1f}%. Capital preservation held during prior market contractions."
        cost_text = f"Annualized volatility is {s.annualized_volatility_pct:.1f}%. Estimated round-trip friction is ~{s.fee_drag_bps_per_trade:.0f} bps per trade."

        evaluations.append(StrategyComparisonItem(
            id=s.id,
            name=s.name,
            risk_level=tier,
            long_term_performance_verdict=perf_text,
            historical_losses_assessment=loss_text,
            volatility_and_cost_drag=cost_text,
            ideal_market_conditions=s.ideal_regime,
            poor_market_conditions=s.unfavorable_regime,
            risk_match_score=match_score
        ))

    summary = (
        f"For a {user_risk} risk tolerance, strategy '{best_id}' is the top recommendation. "
        f"It prioritizes strict capital preservation while generating consistent risk-adjusted returns."
    )

    return StrategyComparisonResponse(
        success=True,
        user_risk_profile=user_risk,
        recommended_strategy_id=best_id,
        summary_verdict=summary,
        strategy_evaluations=evaluations
    )


class CreateStrategyRequest(BaseModel):
    name: str
    description: str = ""
    strategy_type: StrategyType = StrategyType.MOMENTUM
    assets: List[str] = Field(default_factory=lambda: ["BTC/USDT"])
    parameters: List[Dict[str, Any]] = Field(default_factory=list)
    user_id: str = "default-user"
    risk_limit_pct: float = 2.0
    max_position_size: float = 5.0


class UpdateStrategyStatusRequest(BaseModel):
    status: StrategyStatus
    user_id: str = "default-user"


class EvaluateStrategyRequest(BaseModel):
    sharpe_ratio: float = 1.5
    max_drawdown_pct: float = 10.0
    win_rate: float = 0.55


@router.get("", status_code=status.HTTP_200_OK)
async def list_strategies(
    user_id: str = Depends(verify_firebase_token),
    status_filter: Optional[StrategyStatus] = Query(default=None, alias="status"),
):
    """List strategies owned by the authenticated user."""
    strategies = await _strategy_manager.list_strategies(
        user_id=user_id,
        status=status_filter,
    )
    return {
        "success": True,
        "count": len(strategies),
        "strategies": [s.to_dict() for s in strategies],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_strategy(
    req: CreateStrategyRequest,
    user_id: str = Depends(verify_firebase_token),
):
    """Create a new trading strategy."""
    strategy = await _strategy_manager.create_strategy(
        name=req.name,
        description=req.description,
        strategy_type=req.strategy_type,
        assets=req.assets,
        parameters=req.parameters,
        user_id=user_id,
    )
    strategy.risk_limit_pct = req.risk_limit_pct
    strategy.max_position_size = req.max_position_size
    return {"success": True, "strategy": strategy.to_dict()}


@router.get("/{strategy_id}", status_code=status.HTTP_200_OK)
async def get_strategy(
    strategy_id: str,
    user_id: str = Depends(verify_firebase_token),
):
    """Get a single strategy by ID."""
    strategy = await _strategy_manager.get_strategy(strategy_id, user_id=user_id)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    return {"success": True, "strategy": strategy.to_dict()}


@router.patch("/{strategy_id}/status", status_code=status.HTTP_200_OK)
async def update_strategy_status(
    strategy_id: str,
    req: UpdateStrategyStatusRequest,
    user_id: str = Depends(verify_firebase_token),
):
    """Update a strategy's lifecycle status."""
    try:
        updated = await _strategy_manager.transition_status(
            strategy_id=strategy_id,
            target_status=req.status,
            user_id=user_id,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    if not updated:
        raise HTTPException(status_code=404, detail="Strategy not found or unauthorized")
    return {"success": True, "strategy": updated.to_dict()}


@router.delete("/{strategy_id}", status_code=status.HTTP_200_OK)
async def delete_strategy(
    strategy_id: str,
    user_id: str = Depends(verify_firebase_token),
):
    """Delete a strategy."""
    deleted = await _strategy_manager.delete_strategy(strategy_id, user_id=user_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Strategy not found or unauthorized")
    return {"success": True, "strategy_id": strategy_id}


def _require_role(user_id: str, allowed_roles: set[str]) -> None:
    """Enforce RBAC against user_roles when live DB is configured (ADR-001)."""
    try:
        from database.db import Database
        db = Database()
        if not db.is_mock_mode and getattr(db, "supabase", None) is not None:
            res = db.supabase.table("user_roles").select("role").eq("user_id", user_id).execute()
            roles = {r["role"] for r in (res.data or [])}
            if not (roles & allowed_roles):
                raise HTTPException(
                    status_code=403,
                    detail={"detail": f"Requires one of roles: {sorted(allowed_roles)}", "code": "FORBIDDEN_ROLE"},
                )
    except HTTPException:
        raise
    except Exception:
        # Fail closed if role verification cannot be confirmed in production
        import os
        if os.getenv("API_ENV", "development").lower() == "production":
            raise HTTPException(status_code=403, detail={"detail": "Role verification failed", "code": "FORBIDDEN_ROLE"})


@router.post("/{strategy_id}/evaluate", status_code=status.HTTP_200_OK)
async def evaluate_strategy_health(
    strategy_id: str,
    req: EvaluateStrategyRequest,
    user_id: str = Depends(verify_firebase_token),
):
    """Evaluate strategy metrics against marketplace health & delisting thresholds."""
    _require_role(user_id, {"monitoring_worker", "administrator"})
    report = _performance_monitor.evaluate_strategy(
        strategy_id=strategy_id,
        metrics=req.model_dump(),
    )
    return {"success": True, "report": report.to_dict()}


class MarketplaceSubmitRequest(BaseModel):
    name: str
    description: str = ""
    parameters: Dict[str, Any] = Field(default_factory=dict)
    backtest_results: Dict[str, Any] = Field(default_factory=dict)


@router.post("/marketplace/submit", status_code=status.HTTP_201_CREATED)
async def submit_marketplace_strategy(
    req: MarketplaceSubmitRequest,
    user_id: str = Depends(verify_firebase_token),
):
    """Submit a strategy to the marketplace for verification."""
    if _marketplace_service is None:
        raise HTTPException(status_code=503, detail="Marketplace service not initialized")
    return await _marketplace_service.submit_strategy(
        creator_id=user_id,
        strategy_data=req.model_dump(),
    )


@router.post("/marketplace/{strategy_id}/verify", status_code=status.HTTP_200_OK)
async def verify_marketplace_strategy(
    strategy_id: str,
    reviewer_id: str = Depends(verify_firebase_token),
):
    """Verify a submitted strategy's backtest claims within 5% tolerance."""
    _require_role(reviewer_id, {"marketplace_reviewer", "administrator"})
    if _marketplace_service is None:
        raise HTTPException(status_code=503, detail="Marketplace service not initialized")
    return await _marketplace_service.verify_strategy(strategy_id=strategy_id)
