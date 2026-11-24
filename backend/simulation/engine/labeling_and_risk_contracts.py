"""
AF-TS-003 Stage 1 Triple-Barrier Labeling Engine & Risk Contracts.
Remediated per AF-TS-003-STAGE1-STAGE2-TRAINING-GATE-DECISION-004:
- DISC-TS3-015: Directional Return Sign and Net-Return Consistency:
  * underlying_forward_return: (P_exit / P_entry) - 1.0 (unambiguous price change)
  * directional_gross_return: y * underlying_forward_return where y in {+1 (LONG), -1 (SHORT), 0 (NEUTRAL)}
  * round_turn_cost: 2 * (taker_fee_rate + slippage_rate) = 0.0025 (25 bps) for active trades, 0.0 for NEUTRAL
  * directional_net_return: directional_gross_return - round_turn_cost for active trades, 0.0 for NEUTRAL
  * Six explicit worked example outcomes supported (Profitable/Losing LONG, Profitable/Losing SHORT, Time-Expiration NEUTRAL, Dual-Touch NEUTRAL).
- DISC-TS3-017: Reference Price and Execution Latency Documentation:
  * P_{t+1}^{open} is an idealized research reference entry price; real-world fill execution assumes latency & taker spread.
"""

import math
from typing import List, Dict, Any, Tuple, Optional
import numpy as np

# Constant fee model: 7.5 bps taker fee + 5 bps slippage estimate = 12.5 bps one-way, 25 bps round-turn
DEFAULT_TAKER_FEE_RATE = 0.00075
DEFAULT_SLIPPAGE_RATE = 0.00050


class RemediatedTripleBarrierLabeler:
    """
    Labels historical bar observations using Point-in-Time Triple Barriers:
    1. Candle Open Timestamp: t_open = bar["timestamp"]
    2. Candle Close Timestamp: t_close = t_open + 3600
    3. Feature / Signal Availability: t_available = t_close
    4. Decision Timestamp: t_decision = t_close
    5. Earliest Permissible Execution: Next bar open (timestamp t_close)
    6. Entry Reference Price: Next bar open price P_{t+1}^{open}
    7. Vertical Barrier Timestamp: t_execution + (horizon * 3600)
    8. Intrabar Ambiguity Resolution:
       - Chronological 1m scanning when both barriers are touched within the same hour.
       - Opening gap classification when bar open gaps beyond a barrier.
       - Conservative fail-closed NEUTRAL when 1m data is unavailable or simultaneous within 1m bar.
    9. Directional Return Accounting (DISC-TS3-015):
       - underlying_forward_return = (P_exit / P_entry) - 1.0
       - directional_gross_return = y * underlying_forward_return
       - round_turn_cost = 2 * (fee + slippage) if active else 0.0
       - directional_net_return = directional_gross_return - round_turn_cost if active else 0.0
    """

    def __init__(
        self,
        upper_multiplier: float = 2.0,
        lower_multiplier: float = 2.0,
        holding_horizon_bars: int = 24,
        taker_fee_rate: float = DEFAULT_TAKER_FEE_RATE,
        slippage_rate: float = DEFAULT_SLIPPAGE_RATE
    ):
        self.upper_mult = upper_multiplier
        self.lower_mult = lower_multiplier
        self.horizon = holding_horizon_bars
        self.taker_fee_rate = taker_fee_rate
        self.slippage_rate = slippage_rate

    def label_series(
        self,
        candles: List[Dict[str, Any]],
        atrs: List[float],
        intraday_1m_map: Optional[Dict[int, List[Dict[str, Any]]]] = None
    ) -> List[Dict[str, Any]]:
        """
        Labels candle series with strict next-bar open entry anchoring and mathematically consistent directional returns.
        """
        n = len(candles)
        labels = []

        for i in range(n):
            t_open = int(candles[i]["timestamp"])
            t_close = t_open + 3600
            t_decision = t_close

            # Boundary purge for incomplete forward horizon
            if i + 1 + self.horizon >= n:
                labels.append({
                    "bar_index": i,
                    "candle_open_timestamp": t_open,
                    "candle_close_timestamp": t_close,
                    "decision_timestamp": t_decision,
                    "execution_timestamp": int(candles[i + 1]["timestamp"]) if i + 1 < n else None,
                    "entry_reference_price": candles[i + 1]["open"] if i + 1 < n else None,
                    "upper_barrier": None,
                    "lower_barrier": None,
                    "vertical_barrier_timestamp": None,
                    "target_label": "BOUNDARY_PURGED",
                    "target_code": 99,
                    "underlying_forward_return": 0.0,
                    "directional_gross_return": 0.0,
                    "round_turn_cost": 0.0,
                    "directional_net_return": 0.0,
                    "bars_held": 0,
                    "exit_price": None,
                    "exit_timestamp": None,
                    "resolution_method": "PURGE_BOUNDARY"
                })
                continue

            exec_bar = candles[i + 1]
            exec_ts = int(exec_bar["timestamp"])
            assert exec_ts == t_close, f"Execution timestamp {exec_ts} must match candle close {t_close}"

            entry_p = float(exec_bar["open"])  # Next bar open price
            atr_val = atrs[i] if atrs[i] and atrs[i] > 0 else (entry_p * 0.01)
            upper_barrier = entry_p + (self.upper_mult * atr_val)
            lower_barrier = entry_p - (self.lower_mult * atr_val)
            vertical_ts = exec_ts + (self.horizon * 3600)

            touched_label = "NEUTRAL"
            touched_code = 0
            exit_price = entry_p
            exit_ts = vertical_ts
            bars_held = self.horizon
            resolution_method = "TIME_EXPIRATION"

            for step in range(self.horizon):
                bar_idx = i + 1 + step
                bar = candles[bar_idx]
                b_open = float(bar["open"])
                b_high = float(bar["high"])
                b_low = float(bar["low"])
                b_close = float(bar["close"])
                b_ts = int(bar["timestamp"])

                # 1. Opening Gap Check
                if b_open >= upper_barrier and b_open <= lower_barrier:
                    touched_label = "NEUTRAL"
                    touched_code = 0
                    exit_price = b_open
                    exit_ts = b_ts
                    bars_held = step + 1
                    resolution_method = "GAP_AMBIGUOUS_NEUTRAL"
                    break
                elif b_open >= upper_barrier:
                    touched_label = "LONG"
                    touched_code = 1
                    exit_price = b_open
                    exit_ts = b_ts
                    bars_held = step + 1
                    resolution_method = "OPENING_GAP_UPPER"
                    break
                elif b_open <= lower_barrier:
                    touched_label = "SHORT"
                    touched_code = -1
                    exit_price = b_open
                    exit_ts = b_ts
                    bars_held = step + 1
                    resolution_method = "OPENING_GAP_LOWER"
                    break

                # 2. Intrabar Touch Evaluation
                upper_hit = b_high >= upper_barrier
                lower_hit = b_low <= lower_barrier

                if upper_hit and lower_hit:
                    # Ambiguous both touched in same hour
                    if intraday_1m_map and b_ts in intraday_1m_map:
                        res_1m = self._resolve_1m_breach(
                            intraday_1m_map[b_ts], upper_barrier, lower_barrier, b_ts
                        )
                        if res_1m:
                            touched_label, touched_code, exit_price, exit_ts, resolution_method = res_1m
                            bars_held = step + 1
                            break
                    # Fail-closed conservative NEUTRAL
                    touched_label = "NEUTRAL"
                    touched_code = 0
                    exit_price = b_close
                    exit_ts = b_ts + 3600
                    bars_held = step + 1
                    resolution_method = "AMBIGUOUS_DUAL_TOUCH_FAILCLOSED_NEUTRAL"
                    break

                elif upper_hit:
                    touched_label = "LONG"
                    touched_code = 1
                    exit_price = upper_barrier
                    exit_ts = b_ts + 1800
                    bars_held = step + 1
                    resolution_method = "UPPER_BARRIER_TOUCH"
                    break

                elif lower_hit:
                    touched_label = "SHORT"
                    touched_code = -1
                    exit_price = lower_barrier
                    exit_ts = b_ts + 1800
                    bars_held = step + 1
                    resolution_method = "LOWER_BARRIER_TOUCH"
                    break

            if resolution_method == "TIME_EXPIRATION":
                exit_price = float(candles[i + 1 + self.horizon]["open"])
                exit_ts = vertical_ts

            # DISC-TS3-015: Mathematically Rigorous Return Decomposition
            # 1. Underlying price return: (P_exit / P_entry) - 1.0
            underlying_ret = (exit_price - entry_p) / entry_p

            # 2. Directional gross return: y * underlying_return
            # If LONG (+1): gross = underlying_ret (positive if exit > entry)
            # If SHORT (-1): gross = -1 * underlying_ret = (entry_p - exit_price) / entry_p (positive if exit < entry)
            # If NEUTRAL (0): gross = 0.0 (no trade assumed)
            if touched_code == 1:
                dir_gross_ret = underlying_ret
                cost = 2.0 * (self.taker_fee_rate + self.slippage_rate)
                dir_net_ret = dir_gross_ret - cost
            elif touched_code == -1:
                dir_gross_ret = -1.0 * underlying_ret
                cost = 2.0 * (self.taker_fee_rate + self.slippage_rate)
                dir_net_ret = dir_gross_ret - cost
            else:
                dir_gross_ret = 0.0
                cost = 0.0
                dir_net_ret = 0.0

            labels.append({
                "bar_index": i,
                "candle_open_timestamp": t_open,
                "candle_close_timestamp": t_close,
                "decision_timestamp": t_decision,
                "execution_timestamp": exec_ts,
                "entry_reference_price": round(entry_p, 4),
                "upper_barrier": round(upper_barrier, 4),
                "lower_barrier": round(lower_barrier, 4),
                "vertical_barrier_timestamp": vertical_ts,
                "target_label": touched_label,
                "target_code": touched_code,
                "underlying_forward_return": round(underlying_ret, 6),
                "directional_gross_return": round(dir_gross_ret, 6),
                "round_turn_cost": round(cost, 6),
                "directional_net_return": round(dir_net_ret, 6),
                "bars_held": bars_held,
                "exit_price": round(exit_price, 4),
                "exit_timestamp": exit_ts,
                "resolution_method": resolution_method
            })

        return labels

    def _resolve_1m_breach(
        self,
        sub_bars: List[Dict[str, Any]],
        upper: float,
        lower: float,
        bar_ts: int
    ) -> Optional[Tuple[str, int, float, int, str]]:
        """Scans chronological 1-minute bars."""
        for minute_offset, b in enumerate(sub_bars):
            u_hit = b["high"] >= upper
            l_hit = b["low"] <= lower
            exact_ts = bar_ts + (minute_offset * 60)
            if u_hit and not l_hit:
                return ("LONG", 1, upper, exact_ts, "INTRADAY_1M_FIRST_TOUCH_LONG")
            elif l_hit and not u_hit:
                return ("SHORT", -1, lower, exact_ts, "INTRADAY_1M_FIRST_TOUCH_SHORT")
            elif u_hit and l_hit:
                return ("NEUTRAL", 0, b["close"], exact_ts, "INTRADAY_1M_COINCIDENT_FAILCLOSED_NEUTRAL")
        return None
