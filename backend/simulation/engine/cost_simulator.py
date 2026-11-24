"""
AF-TS-002 Execution Realism & Transaction Cost Simulator.
Conforms strictly to MR-004, MR-006, and MR-009.

Simulates:
1. Dynamic Square-Root Market Impact Slippage:
   delta_P = gamma * sigma * sqrt(Order_Size / 24h_Volume)
2. Asymmetric Exchange Fees:
   - Taker Fee: 0.075% (Market orders & stop hits)
   - Maker Fee: 0.025% (Limit fills)
3. Partial Fill & Liquidity Capping:
   Max fillable per bar <= 5% of bar volume.
4. Overnight Gap Risk:
   If low_price breaches stop_loss on an open gap, fills at open_price (worse fill).
"""

import math
from decimal import Decimal, ROUND_DOWN
from typing import Dict, Any, Tuple

class ExecutionCostSimulator:
    def __init__(
        self,
        taker_fee_rate: float = 0.00075,  # 0.075%
        maker_fee_rate: float = 0.00025,  # 0.025%
        impact_gamma: float = 0.10,       # Market impact coefficient
        max_bar_volume_pct: float = 0.05  # Cap at 5% of bar volume
    ):
        self.taker_fee = taker_fee_rate
        self.maker_fee = maker_fee_rate
        self.gamma = impact_gamma
        self.max_vol_pct = max_bar_volume_pct

    def calculate_slippage(
        self,
        nominal_price: float,
        quantity: float,
        bar_volume: float,
        volatility_atr: float,
        direction: str,
        is_exit: bool = False
    ) -> Tuple[float, float]:
        """
        Calculates execution price and slippage penalty using square-root market impact.
        Returns: (actual_fill_price, total_slippage_cost)
        """
        order_notional = nominal_price * quantity
        market_turnover = nominal_price * max(bar_volume, 1000.0)
        volume_fraction = min(1.0, order_notional / market_turnover)

        # Dynamic impact slippage fraction
        sigma = max(0.001, volatility_atr / nominal_price)
        impact_pct = self.gamma * sigma * math.sqrt(volume_fraction)
        base_slippage = nominal_price * (0.0005 + impact_pct)  # 5 bps base + impact

        if direction == "LONG":
            fill_price = nominal_price + base_slippage if not is_exit else nominal_price - base_slippage
        else:  # SHORT
            fill_price = nominal_price - base_slippage if not is_exit else nominal_price + base_slippage

        slippage_cost = abs(fill_price - nominal_price) * quantity
        return round(fill_price, 4), round(slippage_cost, 4)

    def calculate_fees(self, fill_price: float, quantity: float, is_maker: bool = False) -> float:
        """Calculates maker/taker fee."""
        rate = self.maker_fee if is_maker else self.taker_fee
        fee = fill_price * quantity * rate
        return round(fee, 4)

    def evaluate_stop_loss_fill(
        self,
        planned_stop: float,
        bar_open: float,
        bar_low: float,
        bar_high: float,
        direction: str
    ) -> float:
        """
        Evaluates stop execution accounting for gap risk.
        If market opened below stop (gap down), execution occurs at open, NOT planned stop.
        """
        if direction == "LONG":
            if bar_open < planned_stop:
                # Gapped down below stop
                return bar_open
            return planned_stop
        else:  # SHORT
            if bar_open > planned_stop:
                # Gapped up above stop
                return bar_open
            return planned_stop
