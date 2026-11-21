"""
Unit tests for AIL-001 reference financial validators.
"""

from decimal import Decimal
import pytest
from financial_validators import (
    calculate_raroc,
    calculate_sortino_ratio,
    calculate_position_size
)

def test_raroc_calculation():
    # Realized PnL: $15,000, Fees: $200, Financing: $300, Expected Loss: $1,500
    # Net Economic Income = 15000 - 200 - 300 - 1500 = 13000
    # Economic Capital: $100,000 -> RAROC = 13000 / 100000 = 0.1300 (13%)
    raroc = calculate_raroc(
        gross_realized_pnl=Decimal("15000"),
        trading_fees=Decimal("200"),
        financing_cost=Decimal("300"),
        expected_loss=Decimal("1500"),
        economic_capital=Decimal("100000")
    )
    assert raroc == Decimal("0.1300")

def test_sortino_ratio_calculation():
    returns = [
        Decimal("0.02"),
        Decimal("0.05"),
        Decimal("-0.01"),
        Decimal("0.03"),
        Decimal("-0.02")
    ]
    # Mean return = (0.02 + 0.05 - 0.01 + 0.03 - 0.02) / 5 = 0.07 / 5 = 0.014
    # Downside deviations vs MAR 0.0:
    # 0.02 -> 0; 0.05 -> 0; -0.01 -> -0.01; 0.03 -> 0; -0.02 -> -0.02
    # sum sq = (-0.01)^2 + (-0.02)^2 = 0.0001 + 0.0004 = 0.0005
    # downside var (N-1 = 4) = 0.0005 / 4 = 0.000125
    # downside dev = sqrt(0.000125) ≈ 0.0111803398875
    # Sortino = 0.014 / 0.0111803398875 ≈ 1.2522
    sortino = calculate_sortino_ratio(returns, mar=Decimal("0.0"))
    assert sortino == Decimal("1.2522")

def test_sortino_zero_downside_returns_none():
    all_positive = [Decimal("0.01"), Decimal("0.02"), Decimal("0.03")]
    sortino = calculate_sortino_ratio(all_positive, mar=Decimal("0.0"))
    assert sortino is None

def test_position_sizing_with_fees_and_rounding():
    # Equity: $100,000, Risk: 1% ($1,000)
    # Entry: $50,000, Stop: $48,000 -> Diff = $2,000
    # Slippage: $50 -> Price Risk/Unit = $2,050
    # Taker fee: 0.0005 * $50,000 = $25
    # Total Risk/Unit = $2,075
    # Raw Units = 1000 / 2075 ≈ 0.4819277...
    # Lot step: 0.01 -> Floor = 0.48
    units = calculate_position_size(
        account_equity=Decimal("100000"),
        risk_percent=Decimal("0.01"),
        entry_price=Decimal("50000"),
        stop_loss=Decimal("48000"),
        slippage_allowance=Decimal("50"),
        taker_fee_rate=Decimal("0.0005"),
        lot_step=Decimal("0.01")
    )
    assert units == Decimal("0.48")
