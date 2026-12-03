"""FastAPI router for the AlphaForge Creator Studio (/api/v1/creator)."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api/v1/creator", tags=["creator"])


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# In-memory studio store (seeded with realistic Creator Studio state)
# ---------------------------------------------------------------------------

_STUDIO_STATE: Dict[str, Any] = {
    "profile": {
        "id": "cr_001",
        "name": "Alex Mercer",
        "short_name": "Alex",
        "handle": "@amercer_quant",
        "bio": "Systematic macro & cross-sectional momentum researcher.",
        "tier": "Verified Creator",
        "email": "alex.mercer@alphaforge.io",
        "mfa_enabled": True,
        "timezone": "America/New_York",
        "theme": "dark",
    },
    "notifications": [
        {
            "id": "notif_1",
            "title": "Backtest Run BT-409 Completed",
            "detail": "Momentum Alpha v2.1 passed Sharpe threshold (1.84) on 2020-2025 out-of-sample.",
            "category": "backtest",
            "read": False,
            "created_at": "2026-12-01T06:40:00Z",
        },
        {
            "id": "notif_2",
            "title": "IRB Review Update: MeanReversion-FX",
            "detail": "Independent Review Board requested slippage sensitivity breakdown.",
            "category": "verification",
            "read": False,
            "created_at": "2026-11-30T19:15:00Z",
        },
        {
            "id": "notif_3",
            "title": "Listing Health Check Passed",
            "detail": "Volatility Harvest Pro maintained 99.98% signal uptime over 30 days.",
            "category": "listing",
            "read": True,
            "created_at": "2026-11-29T12:00:00Z",
        },
    ],
    "strategies": [
        {
            "id": "strat_mom_alpha",
            "name": "Momentum Alpha",
            "slug": "momentum-alpha",
            "type": "Cross-Sectional Momentum",
            "asset_class": "US Equities",
            "stage": "paper_trading",
            "status": "active",
            "hypothesis": "12-1 month residual momentum outperforms during low-dispersion regimes.",
            "current_version": "v2.1.0",
            "sharpe": 1.84,
            "max_drawdown": -8.4,
            "cagr": 22.6,
            "win_rate": 58.2,
            "updated_at": "2026-12-01T06:40:00Z",
        },
        {
            "id": "strat_mean_rev_fx",
            "name": "MeanReversion-FX",
            "slug": "mean-reversion-fx",
            "type": "Statistical Arbitrage",
            "asset_class": "G10 FX",
            "stage": "verification",
            "status": "changes_requested",
            "hypothesis": "Intraday London/NY overlap z-score reversion on EUR/USD and GBP/USD.",
            "current_version": "v1.4.2",
            "sharpe": 1.62,
            "max_drawdown": -6.1,
            "cagr": 16.4,
            "win_rate": 63.0,
            "updated_at": "2026-11-30T19:15:00Z",
        },
        {
            "id": "strat_vol_harvest",
            "name": "Volatility Harvest Pro",
            "slug": "volatility-harvest-pro",
            "type": "Volatility Carry",
            "asset_class": "Index Options",
            "stage": "published",
            "status": "live",
            "hypothesis": "Delta-hedged short front-month VRP with tail-risk collar.",
            "current_version": "v3.0.1",
            "sharpe": 2.11,
            "max_drawdown": -5.3,
            "cagr": 19.8,
            "win_rate": 71.5,
            "updated_at": "2026-11-28T10:00:00Z",
        },
    ],
    "versions": {
        "strat_mom_alpha": [
            {"version": "v2.1.0", "status": "active", "notes": "Added volatility-scaled position sizing", "created_at": "2026-11-30T14:00:00Z", "sharpe": 1.84, "max_drawdown": -8.4},
            {"version": "v2.0.0", "status": "archived", "notes": "Switched universe to Russell 1000", "created_at": "2026-11-18T09:30:00Z", "sharpe": 1.59, "max_drawdown": -10.2},
            {"version": "v1.0.0", "status": "archived", "notes": "Initial baseline", "created_at": "2026-11-01T11:00:00Z", "sharpe": 1.31, "max_drawdown": -13.5},
        ],
        "strat_mean_rev_fx": [
            {"version": "v1.4.2", "status": "in_review", "notes": "Updated spread filter for Asian session", "created_at": "2026-11-29T16:20:00Z", "sharpe": 1.62, "max_drawdown": -6.1},
        ],
        "strat_vol_harvest": [
            {"version": "v3.0.1", "status": "published", "notes": "Production release with dynamic collar", "created_at": "2026-11-20T08:00:00Z", "sharpe": 2.11, "max_drawdown": -5.3},
        ],
    },
    "backtests": [
        {"id": "BT-409", "strategy_id": "strat_mom_alpha", "strategy_name": "Momentum Alpha", "version": "v2.1.0", "dataset": "US_EQ_2020_2025", "sharpe": 1.84, "cagr": 22.6, "max_drawdown": -8.4, "win_rate": 58.2, "status": "completed", "created_at": "2026-12-01T06:40:00Z"},
        {"id": "BT-402", "strategy_id": "strat_mom_alpha", "strategy_name": "Momentum Alpha", "version": "v2.0.0", "dataset": "US_EQ_2020_2025", "sharpe": 1.59, "cagr": 18.9, "max_drawdown": -10.2, "win_rate": 55.4, "status": "completed", "created_at": "2026-11-18T09:45:00Z"},
        {"id": "BT-395", "strategy_id": "strat_mean_rev_fx", "strategy_name": "MeanReversion-FX", "version": "v1.4.2", "dataset": "G10_FX_2021_2025", "sharpe": 1.62, "cagr": 16.4, "max_drawdown": -6.1, "win_rate": 63.0, "status": "completed", "created_at": "2026-11-29T16:30:00Z"},
    ],
    "paper_sessions": [
        {"id": "PT-881", "strategy_id": "strat_mom_alpha", "strategy_name": "Momentum Alpha", "version": "v2.1.0", "status": "running", "days_active": 18, "pnl_pct": 4.2, "sharpe": 1.91, "signals_emitted": 42, "started_at": "2026-11-13T09:30:00Z"},
        {"id": "PT-860", "strategy_id": "strat_mean_rev_fx", "strategy_name": "MeanReversion-FX", "version": "v1.4.2", "status": "completed", "days_active": 30, "pnl_pct": 3.1, "sharpe": 1.58, "signals_emitted": 118, "started_at": "2026-10-25T08:00:00Z"},
    ],
    "verification_requirements": [
        {"id": "REQ-01", "title": "Minimum Out-of-Sample Sharpe >= 1.25", "category": "Performance", "threshold": "1.25", "status": "enforced"},
        {"id": "REQ-02", "title": "Maximum Drawdown <= 15.0%", "category": "Risk", "threshold": "-15.0%", "status": "enforced"},
        {"id": "REQ-03", "title": "Paper Trading Track Record >= 14 Days", "category": "Live Validation", "threshold": "14 days", "status": "enforced"},
        {"id": "REQ-04", "title": "Zero Look-Ahead Bias & Leakage Audit", "category": "Integrity", "threshold": "Pass", "status": "enforced"},
    ],
    "verification_pipeline": [
        {"id": "SUB-204", "strategy_id": "strat_mean_rev_fx", "strategy_name": "MeanReversion-FX", "version": "v1.4.2", "stage": "IRB Review", "status": "changes_requested", "submitted_at": "2026-11-29T18:00:00Z"},
        {"id": "SUB-198", "strategy_id": "strat_vol_harvest", "strategy_name": "Volatility Harvest Pro", "version": "v3.0.1", "stage": "Approved", "status": "approved", "submitted_at": "2026-11-21T10:00:00Z"},
    ],
    "listings": [
        {"id": "LST-101", "strategy_id": "strat_vol_harvest", "strategy_name": "Volatility Harvest Pro", "status": "live", "subscribers": 148, "aum_usd": 4250000, "uptime_pct": 99.98, "monthly_fee_usd": 149, "health": "healthy"},
    ],
    "reviews": [
        {"id": "REV-77", "strategy_id": "strat_mean_rev_fx", "strategy_name": "MeanReversion-FX", "decision": "changes_requested", "reviewer": "IRB Panel B", "summary": "Provide 2x slippage stress test on EUR/USD during NFP releases.", "created_at": "2026-11-30T19:15:00Z"},
    ],
    "appeals": [
        {"id": "APL-12", "strategy_id": "strat_mean_rev_fx", "strategy_name": "MeanReversion-FX", "review_id": "REV-77", "status": "draft", "rationale": "Submitted 2x slippage sensitivity notebook.", "created_at": "2026-12-01T05:00:00Z"},
    ],
}


# ---------------------------------------------------------------------------
# Request Schemas
# ---------------------------------------------------------------------------

class CreateStrategyRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    type: str = Field(..., min_length=2, max_length=80)
    asset_class: str = Field(default="US Equities", max_length=60)
    hypothesis: str = Field(..., min_length=5, max_length=1000)


class RunBacktestRequest(BaseModel):
    strategy_id: str
    version: str = "v1.0.0"
    dataset: str = "US_EQ_2020_2025"


class StartPaperTradingRequest(BaseModel):
    strategy_id: str
    version: str = "v1.0.0"


class SubmitVerificationRequest(BaseModel):
    strategy_id: str
    version: str
    notes: Optional[str] = None


class CreateAppealRequest(BaseModel):
    strategy_id: str
    review_id: str
    rationale: str = Field(..., min_length=10, max_length=2000)


class UpdateProfileRequest(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    timezone: Optional[str] = None
    theme: Optional[str] = None


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/dashboard")
async def get_dashboard() -> Dict[str, Any]:
    strategies = _STUDIO_STATE["strategies"]
    unread = sum(1 for n in _STUDIO_STATE["notifications"] if not n["read"])
    return {
        "profile": _STUDIO_STATE["profile"],
        "unread_notifications": unread,
        "pipeline_counts": {
            "total": len(strategies),
            "draft": sum(1 for s in strategies if s["stage"] == "draft"),
            "paper_trading": sum(1 for s in strategies if s["stage"] == "paper_trading"),
            "verification": sum(1 for s in strategies if s["stage"] == "verification"),
            "published": sum(1 for s in strategies if s["stage"] == "published"),
        },
        "strategies": strategies,
        "recent_notifications": _STUDIO_STATE["notifications"][:5],
    }


@router.get("/notifications")
async def list_notifications() -> Dict[str, Any]:
    return {"notifications": _STUDIO_STATE["notifications"]}


@router.post("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str) -> Dict[str, Any]:
    for n in _STUDIO_STATE["notifications"]:
        if n["id"] == notification_id:
            n["read"] = True
            return {"notification": n}
    raise HTTPException(status_code=404, detail="Notification not found")


@router.get("/strategies")
async def list_strategies() -> Dict[str, Any]:
    return {"strategies": _STUDIO_STATE["strategies"]}


@router.post("/strategies")
async def create_strategy(payload: CreateStrategyRequest) -> Dict[str, Any]:
    strat_id = f"strat_{uuid4().hex[:8]}"
    slug = payload.name.lower().replace(" ", "-")
    strategy = {
        "id": strat_id,
        "name": payload.name,
        "slug": slug,
        "type": payload.type,
        "asset_class": payload.asset_class,
        "stage": "draft",
        "status": "active",
        "hypothesis": payload.hypothesis,
        "current_version": "v0.1.0",
        "sharpe": 0.0,
        "max_drawdown": 0.0,
        "cagr": 0.0,
        "win_rate": 0.0,
        "updated_at": _now_iso(),
    }
    _STUDIO_STATE["strategies"].insert(0, strategy)
    _STUDIO_STATE["versions"][strat_id] = [
        {
            "version": "v0.1.0",
            "status": "active",
            "notes": "Initial strategy draft",
            "created_at": _now_iso(),
            "sharpe": 0.0,
            "max_drawdown": 0.0,
        }
    ]
    return {"strategy": strategy}


@router.get("/strategies/{strategy_id}")
async def get_strategy(strategy_id: str) -> Dict[str, Any]:
    for s in _STUDIO_STATE["strategies"]:
        if s["id"] == strategy_id:
            return {
                "strategy": s,
                "versions": _STUDIO_STATE["versions"].get(strategy_id, []),
                "backtests": [b for b in _STUDIO_STATE["backtests"] if b["strategy_id"] == strategy_id],
                "paper_sessions": [p for p in _STUDIO_STATE["paper_sessions"] if p["strategy_id"] == strategy_id],
            }
    raise HTTPException(status_code=404, detail="Strategy not found")


@router.get("/backtests")
async def list_backtests() -> Dict[str, Any]:
    return {"backtests": _STUDIO_STATE["backtests"]}


@router.post("/backtests/run")
async def run_backtest(payload: RunBacktestRequest) -> Dict[str, Any]:
    strategy = next((s for s in _STUDIO_STATE["strategies"] if s["id"] == payload.strategy_id), None)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    bt = {
        "id": f"BT-{uuid4().hex[:4].upper()}",
        "strategy_id": strategy["id"],
        "strategy_name": strategy["name"],
        "version": payload.version,
        "dataset": payload.dataset,
        "sharpe": strategy["sharpe"] or 1.45,
        "cagr": strategy["cagr"] or 15.2,
        "max_drawdown": strategy["max_drawdown"] or -9.1,
        "win_rate": strategy["win_rate"] or 56.0,
        "status": "completed",
        "created_at": _now_iso(),
    }
    _STUDIO_STATE["backtests"].insert(0, bt)
    return {"backtest": bt}


@router.get("/paper-trading")
async def list_paper_sessions() -> Dict[str, Any]:
    return {"sessions": _STUDIO_STATE["paper_sessions"]}


@router.post("/paper-trading/start")
async def start_paper_session(payload: StartPaperTradingRequest) -> Dict[str, Any]:
    strategy = next((s for s in _STUDIO_STATE["strategies"] if s["id"] == payload.strategy_id), None)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    session = {
        "id": f"PT-{uuid4().hex[:4].upper()}",
        "strategy_id": strategy["id"],
        "strategy_name": strategy["name"],
        "version": payload.version,
        "status": "running",
        "days_active": 1,
        "pnl_pct": 0.0,
        "sharpe": 0.0,
        "signals_emitted": 0,
        "started_at": _now_iso(),
    }
    _STUDIO_STATE["paper_sessions"].insert(0, session)
    return {"session": session}


@router.get("/verification/requirements")
async def get_verification_requirements() -> Dict[str, Any]:
    return {
        "requirements": _STUDIO_STATE["verification_requirements"],
        "pipeline": _STUDIO_STATE["verification_pipeline"],
    }


@router.post("/verification/submit")
async def submit_for_verification(payload: SubmitVerificationRequest) -> Dict[str, Any]:
    strategy = next((s for s in _STUDIO_STATE["strategies"] if s["id"] == payload.strategy_id), None)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    sub = {
        "id": f"SUB-{uuid4().hex[:4].upper()}",
        "strategy_id": strategy["id"],
        "strategy_name": strategy["name"],
        "version": payload.version,
        "stage": "Automated Checks",
        "status": "pending",
        "submitted_at": _now_iso(),
    }
    _STUDIO_STATE["verification_pipeline"].insert(0, sub)
    strategy["stage"] = "verification"
    return {"submission": sub}


@router.get("/listings")
async def list_listings() -> Dict[str, Any]:
    return {"listings": _STUDIO_STATE["listings"]}


@router.get("/reviews")
async def list_reviews_and_appeals() -> Dict[str, Any]:
    return {
        "reviews": _STUDIO_STATE["reviews"],
        "appeals": _STUDIO_STATE["appeals"],
    }


@router.post("/appeals")
async def create_appeal(payload: CreateAppealRequest) -> Dict[str, Any]:
    strategy = next((s for s in _STUDIO_STATE["strategies"] if s["id"] == payload.strategy_id), None)
    if not strategy:
        raise HTTPException(status_code=404, detail="Strategy not found")
    appeal = {
        "id": f"APL-{uuid4().hex[:4].upper()}",
        "strategy_id": strategy["id"],
        "strategy_name": strategy["name"],
        "review_id": payload.review_id,
        "status": "submitted",
        "rationale": payload.rationale,
        "created_at": _now_iso(),
    }
    _STUDIO_STATE["appeals"].insert(0, appeal)
    return {"appeal": appeal}


@router.get("/profile")
async def get_profile() -> Dict[str, Any]:
    return {"profile": _STUDIO_STATE["profile"]}


@router.patch("/profile")
async def update_profile(payload: UpdateProfileRequest) -> Dict[str, Any]:
    for k, v in payload.model_dump(exclude_none=True).items():
        _STUDIO_STATE["profile"][k] = v
    return {"profile": _STUDIO_STATE["profile"]}
