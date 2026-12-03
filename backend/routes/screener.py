"""
FastAPI Route for AI-Assisted Natural Language Screener & Strategy Filtering.
Translates plain language prompts (e.g. 'Find low-volatility crypto assets',
'Show strong stocks with increasing volume', 'Find mean-reversion strategies with low drawdown')
into structured AST filter conditions and asset recommendations.
"""

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import re

router = APIRouter(prefix="/v1/screener", tags=["AI Screener Filter Assistant"])

class FilterNode(BaseModel):
    metricId: str
    operator: str
    value: Any
    label: str
    displayText: str

class ParseFilterRequest(BaseModel):
    prompt: str = Field(..., example="Find low-volatility crypto assets with increasing volume")
    asset_class: Optional[str] = Field(default="ALL", example="CRYPTO")

class ParseFilterResponse(BaseModel):
    success: bool
    prompt: str
    interpreted_intent: str
    target_asset_class: str
    filters: List[FilterNode]
    suggested_sort: Optional[Dict[str, str]] = None
    matching_strategy_tags: List[str] = []

@router.post("/parse-filter", response_model=ParseFilterResponse, status_code=status.HTTP_200_OK)
def parse_natural_language_filter(req: ParseFilterRequest):
    """
    Parses plain language screening requests into deterministic metric filters.
    """
    text = req.prompt.strip().lower()
    filters: List[FilterNode] = []
    strategy_tags: List[str] = []
    sort_cfg: Optional[Dict[str, str]] = None
    intent_parts: List[str] = []
    
    # Asset class inference
    detected_class = req.asset_class
    if "crypto" in text or "bitcoin" in text or "token" in text:
        detected_class = "CRYPTO"
    elif "stock" in text or "equity" in text or "shares" in text:
        detected_class = "EQUITY"
    elif "forex" in text or "fx" in text or "currency" in text:
        detected_class = "FOREX"

    # 1. Volatility filtering
    if "low vol" in text or "low-volatility" in text or "stable" in text:
        val = 30.0 if detected_class == "CRYPTO" else 18.0
        filters.append(FilterNode(
            metricId="volatility_30d",
            operator="LT",
            value=val,
            label="30-Day Volatility",
            displayText=f"< {val}% (Low Volatility)"
        ))
        intent_parts.append("filtered for subdued volatility")
    elif "high vol" in text or "high-volatility" in text or "volatile" in text:
        val = 60.0 if detected_class == "CRYPTO" else 35.0
        filters.append(FilterNode(
            metricId="volatility_30d",
            operator="GT",
            value=val,
            label="30-Day Volatility",
            displayText=f"> {val}% (High Volatility)"
        ))
        intent_parts.append("filtered for high volatility breakout")

    # 2. Volume conditions
    if "increasing volume" in text or "volume spike" in text or "high volume" in text or "surge" in text:
        filters.append(FilterNode(
            metricId="volume_24h_ratio",
            operator="GT",
            value=1.5,
            label="Volume 24h / 20MA",
            displayText="> 1.5x 20MA (Volume Surge)"
        ))
        sort_cfg = {"metricId": "volume_24h", "direction": "DESC"}
        intent_parts.append("surging trading volume above 20MA")

    # 3. Momentum & Trend (RSI, Moving Averages, Strong Stocks)
    if "strong" in text or "momentum" in text or "bullish" in text:
        filters.append(FilterNode(
            metricId="rsi_14",
            operator="GT",
            value=55.0,
            label="RSI (14)",
            displayText="> 55.0 (Bullish Momentum)"
        ))
        filters.append(FilterNode(
            metricId="price_above_sma50",
            operator="EQ",
            value=True,
            label="Price > SMA50",
            displayText="Above 50-day SMA"
        ))
        intent_parts.append("positive technical momentum")

    # 4. Mean Reversion & Oversold
    if "mean-reversion" in text or "mean reversion" in text or "oversold" in text or "bounce" in text:
        filters.append(FilterNode(
            metricId="rsi_14",
            operator="LT",
            value=32.0,
            label="RSI (14)",
            displayText="< 32.0 (Oversold Mean-Reversion)"
        ))
        strategy_tags.append("MEAN_REVERSION")
        strategy_tags.append("RSI_EXTREME_BOUNCE")
        intent_parts.append("mean-reversion oversold conditions")

    # 5. Valuation (P/E, Market Cap)
    pe_match = re.search(r"(?:p/e|pe)\s*(?:under|<|less than)\s*(\d+)", text)
    if pe_match:
        pe_val = float(pe_match.group(1))
        filters.append(FilterNode(
            metricId="pe_ttm",
            operator="LT",
            value=pe_val,
            label="P/E (TTM)",
            displayText=f"< {pe_val}"
        ))
        intent_parts.append(f"P/E ratio under {pe_val}")

    # 6. Low Drawdown / Strategy performance
    if "drawdown" in text or "low risk" in text or "safe" in text:
        strategy_tags.append("MAX_DRAWDOWN_UNDER_15_PCT")
        strategy_tags.append("SHARPE_ABOVE_1_5")
        intent_parts.append("strategies with max drawdown < 15% and Sharpe > 1.5")

    # Fallback if no specific condition matched
    if not filters and not strategy_tags:
        intent_parts.append("broad market scan")

    interpreted = f"Identified {detected_class} assets and strategies: " + ", ".join(intent_parts)

    return ParseFilterResponse(
        success=True,
        prompt=req.prompt,
        interpreted_intent=interpreted,
        target_asset_class=detected_class,
        filters=filters,
        suggested_sort=sort_cfg,
        matching_strategy_tags=strategy_tags
    )
