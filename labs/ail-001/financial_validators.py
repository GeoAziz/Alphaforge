"""
Reference financial calculation validators for AlphaForge AIL-001.
Implements mathematically and financially unambiguous Decimal formulas with explicit tolerances.
"""

from decimal import Decimal, ROUND_DOWN, ROUND_HALF_UP, getcontext
from typing import Dict, Any, Optional
import math

getcontext().prec = 28

def calculate_raroc(
    gross_realized_pnl: Decimal,
    trading_fees: Decimal,
    financing_cost: Decimal,
    expected_loss: Decimal,
    economic_capital: Decimal
) -> Decimal:
    """
    RAROC (Risk-Adjusted Return on Capital):
    Numerator: Gross Realized PnL - Trading Fees - Financing Cost - Expected Loss
    Denominator: Economic Capital (EC)
    """
    if economic_capital <= Decimal("0"):
        raise ValueError("Economic capital must be strictly positive")
    
    net_economic_income = gross_realized_pnl - trading_fees - financing_cost - expected_loss
    raroc = net_economic_income / economic_capital
    return raroc.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)

def calculate_sortino_ratio(
    returns: list[Decimal],
    mar: Decimal = Decimal("0.0")
) -> Optional[Decimal]:
    """
    Sortino Ratio:
    Denominator: Downside deviation (sample standard deviation over negative deviations vs MAR).
    If downside deviation == 0, returns None (undefined/infinite).
    """
    n = len(returns)
    if n < 2:
        raise ValueError("Requires at least 2 return observations")
    
    mean_return = sum(returns) / Decimal(n)
    downside_sq_sum = Decimal("0")
    for r in returns:
        diff = min(Decimal("0"), r - mar)
        downside_sq_sum += diff * diff
        
    if downside_sq_sum == Decimal("0"):
        return None  # Undefined / infinite
        
    downside_var = downside_sq_sum / Decimal(n - 1)
    downside_dev = Decimal(str(math.sqrt(float(downside_var))))
    
    sortino = (mean_return - mar) / downside_dev
    return sortino.quantize(Decimal("0.0001"), rounding=ROUND_HALF_UP)

def calculate_position_size(
    account_equity: Decimal,
    risk_percent: Decimal,
    entry_price: Decimal,
    stop_loss: Decimal,
    slippage_allowance: Decimal = Decimal("0.0"),
    taker_fee_rate: Decimal = Decimal("0.0005"),
    lot_step: Decimal = Decimal("0.001")
) -> Decimal:
    """
    Deterministic position sizing with risk bounds, taker fees, and floor lot-step rounding.
    risk_percent is ratio, e.g. 0.01 for 1%.
    """
    if risk_percent <= Decimal("0") or risk_percent > Decimal("1"):
        raise ValueError("risk_percent must be in range (0, 1]")
    if entry_price <= Decimal("0") or stop_loss <= Decimal("0"):
        raise ValueError("Prices must be positive")
    if entry_price == stop_loss:
        raise ValueError("Entry price cannot equal stop loss")
        
    capital_at_risk = account_equity * risk_percent
    price_risk_per_unit = abs(entry_price - stop_loss) + slippage_allowance
    fee_per_unit = entry_price * taker_fee_rate
    total_risk_per_unit = price_risk_per_unit + fee_per_unit
    
    raw_units = capital_at_risk / total_risk_per_unit
    
    # Floor quantization to lot_step
    steps = (raw_units / lot_step).to_integral_value(rounding=ROUND_DOWN)
    final_units = steps * lot_step
    return final_units
