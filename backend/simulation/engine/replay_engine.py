"""
AF-TS-002 Walk-Forward Historical Chronological Replay Engine.
Conforms strictly to MR-001, MR-002, MR-003, and MR-006.

Features:
- Step-by-step chronological bar emission across multi-asset universe (zero future leakage).
- Point-in-time TechnicalIndicators and SignalProcessor pipeline execution.
- Realistic Bracket Order tracking (Entry, Stop-Loss, Take-Profit).
- Performance calculation: Win Rate, Sharpe Ratio, Sortino Ratio, Max Drawdown, Profit Factor.
- Regime-stratified accounting.
"""

import math
from typing import Dict, List, Any, Optional
from decimal import Decimal
import numpy as np

from utils.indicators import TechnicalIndicators
from services.signal_processor import SignalProcessor
from simulation.engine.cost_simulator import ExecutionCostSimulator

class ChronologicalReplayEngine:
    def __init__(
        self,
        universe_data: Dict[str, List[Dict[str, Any]]],
        starting_cash: float = 10000.0,
        warmup_bars: int = 35
    ):
        self.universe = universe_data
        self.cash = starting_cash
        self.starting_cash = starting_cash
        self.warmup_bars = warmup_bars
        self.cost_sim = ExecutionCostSimulator()
        self.processor = SignalProcessor()

        self.positions: Dict[str, Dict[str, Any]] = {}
        self.closed_trades: List[Dict[str, Any]] = []
        self.equity_curve: List[Dict[str, Any]] = []

    def run_replay(self, start_bar: int = 0, end_bar: int = 400) -> Dict[str, Any]:
        """Runs chronological bar-by-bar walk-forward simulation."""
        # Get total bars
        tickers = list(self.universe.keys())
        total_bars = len(self.universe[tickers[0]])

        for t in range(max(self.warmup_bars, start_bar), min(total_bars, end_bar)):
            current_timestamp = self.universe[tickers[0]][t]["timestamp"]
            current_regime = self.universe[tickers[0]][t]["regime"]
            partition = self.universe[tickers[0]][t]["partition"]

            # 1. Manage Active Positions & Orders at current bar open/high/low
            self._update_active_positions(t)

            # 2. Extract Point-in-Time History for each ticker (strictly <= t)
            raw_signals = []
            for ticker in tickers:
                history = self.universe[ticker][:t+1]
                closes = [b["close"] for b in history]
                highs = [b["high"] for b in history]
                lows = [b["low"] for b in history]

                cur_bar = history[-1]
                rsi = TechnicalIndicators.calculate_rsi(closes, 14)
                macd = TechnicalIndicators.calculate_macd(closes, 12, 26, 9)
                bb = TechnicalIndicators.calculate_bollinger_bands(closes, 20, 2.0)
                atr = TechnicalIndicators.calculate_atr(highs, lows, closes, 14) or (cur_bar["high"] - cur_bar["low"])

                # Deterministic Technical Signal Generation
                # Bullish setup: RSI oversold (< 40) or MACD crossover with price near lower band
                if rsi is not None and macd is not None and bb is not None:
                    if rsi < 42.0 or (macd["histogram"] > 0 and cur_bar["close"] <= bb["middle_band"]):
                        entry = cur_bar["close"]
                        stop = round(entry - 1.8 * atr, 4)
                        target = round(entry + 3.0 * atr, 4)
                        conf = min(0.90, max(0.55, 0.50 + (50.0 - rsi) * 0.01 + (macd["histogram"] / entry) * 100))

                        raw_signals.append({
                            "ticker": ticker,
                            "signal_type": "BUY",
                            "confidence": round(conf, 3),
                            "entry_price": entry,
                            "stop_loss": stop,
                            "take_profit": target,
                            "atr": atr,
                            "drivers": ["RSI Oversold", "MACD Histogram Positive"],
                            "created_at": current_timestamp,
                            "regime": current_regime,
                            "partition": partition
                        })

            # 3. Pass through SignalProcessor (filtering, deduplication, correlation, sizing)
            approved_signals = self.processor.process_signals(raw_signals)

            # 4. Execute Approved Signals into Portfolio
            for sig in approved_signals:
                ticker = sig["ticker"]
                # Skip if already holding position in ticker
                if ticker in self.positions:
                    continue

                allocated_usd = sig.get("position_size_usd", 1000.0)
                # Bounded by current cash
                usable_usd = min(allocated_usd, self.cash * 0.25)
                if usable_usd < 10.0 or self.cash < usable_usd:
                    continue

                nominal_entry = sig["entry_price"]
                nominal_qty = round(usable_usd / nominal_entry, 4)
                if nominal_qty <= 0:
                    continue

                cur_bar = self.universe[ticker][t]
                fill_price, slip_cost = self.cost_sim.calculate_slippage(
                    nominal_price=nominal_entry,
                    quantity=nominal_qty,
                    bar_volume=cur_bar["volume"],
                    volatility_atr=sig["atr"],
                    direction="LONG",
                    is_exit=False
                )
                fee = self.cost_sim.calculate_fees(fill_price, nominal_qty, is_maker=False)

                total_outlay = fill_price * nominal_qty + fee
                if self.cash < total_outlay:
                    continue

                self.cash -= total_outlay
                self.positions[ticker] = {
                    "ticker": ticker,
                    "direction": "LONG",
                    "quantity": nominal_qty,
                    "entry_price": fill_price,
                    "nominal_entry": nominal_entry,
                    "stop_loss": sig["stop_loss"],
                    "take_profit": sig["take_profit"],
                    "open_fee": fee,
                    "slippage_cost": slip_cost,
                    "open_bar": t,
                    "open_time": current_timestamp,
                    "regime": current_regime,
                    "partition": partition
                }

            # 5. Record Equity Curve
            unrealized_val = 0.0
            for pos_ticker, pos in self.positions.items():
                cur_p = self.universe[pos_ticker][t]["close"]
                unrealized_val += cur_p * pos["quantity"]

            total_equity = self.cash + unrealized_val
            self.equity_curve.append({
                "bar_index": t,
                "timestamp": current_timestamp,
                "cash": round(self.cash, 2),
                "equity": round(total_equity, 2),
                "open_positions": len(self.positions),
                "regime": current_regime,
                "partition": partition
            })

        return self._compute_performance_metrics()

    def _update_active_positions(self, current_bar_idx: int):
        """Checks stop-loss and take-profit triggers on active positions."""
        closed_tickers = []

        for ticker, pos in self.positions.items():
            bar = self.universe[ticker][current_bar_idx]
            high = bar["high"]
            low = bar["low"]
            open_p = bar["open"]

            exit_triggered = False
            raw_exit_price = 0.0
            exit_reason = ""

            # Check stop loss hit
            if low <= pos["stop_loss"]:
                exit_triggered = True
                exit_reason = "STOP_LOSS"
                raw_exit_price = self.cost_sim.evaluate_stop_loss_fill(
                    planned_stop=pos["stop_loss"],
                    bar_open=open_p,
                    bar_low=low,
                    bar_high=high,
                    direction="LONG"
                )
            # Check take profit hit
            elif high >= pos["take_profit"]:
                exit_triggered = True
                exit_reason = "TAKE_PROFIT"
                raw_exit_price = pos["take_profit"]

            if exit_triggered:
                # Apply exit slippage and fees
                fill_exit, slip_cost = self.cost_sim.calculate_slippage(
                    nominal_price=raw_exit_price,
                    quantity=pos["quantity"],
                    bar_volume=bar["volume"],
                    volatility_atr=raw_exit_price * 0.01,
                    direction="LONG",
                    is_exit=True
                )
                close_fee = self.cost_sim.calculate_fees(fill_exit, pos["quantity"], is_maker=(exit_reason == "TAKE_PROFIT"))

                gross_pnl = (fill_exit - pos["entry_price"]) * pos["quantity"]
                net_pnl = gross_pnl - pos["open_fee"] - close_fee
                cash_return = fill_exit * pos["quantity"] - close_fee
                self.cash += cash_return

                closed_record = {
                    **pos,
                    "exit_bar": current_bar_idx,
                    "exit_time": bar["timestamp"],
                    "exit_price": fill_exit,
                    "exit_reason": exit_reason,
                    "close_fee": close_fee,
                    "total_slippage": round(pos["slippage_cost"] + slip_cost, 4),
                    "gross_pnl": round(gross_pnl, 2),
                    "net_pnl": round(net_pnl, 2),
                    "pnl_pct": round((net_pnl / (pos["entry_price"] * pos["quantity"])) * 100, 2),
                    "is_win": net_pnl > 0
                }
                self.closed_trades.append(closed_record)
                closed_tickers.append(ticker)

        for tk in closed_tickers:
            del self.positions[tk]

    def _compute_performance_metrics(self) -> Dict[str, Any]:
        """Calculates exact statistical metrics across closed trades and equity curve."""
        if not self.closed_trades:
            return {"status": "NO_TRADES"}

        wins = [t for t in self.closed_trades if t["is_win"]]
        losses = [t for t in self.closed_trades if not t["is_win"]]

        win_rate = (len(wins) / len(self.closed_trades)) * 100.0
        gross_profits = sum(t["gross_pnl"] for t in wins)
        gross_losses = abs(sum(t["gross_pnl"] for t in losses))
        profit_factor = (gross_profits / gross_losses) if gross_losses > 0 else 99.0

        net_pnl_total = sum(t["net_pnl"] for t in self.closed_trades)
        total_fees = sum(t["open_fee"] + t["close_fee"] for t in self.closed_trades)
        total_slippage = sum(t["total_slippage"] for t in self.closed_trades)

        # Equity metrics
        equities = [e["equity"] for e in self.equity_curve]
        peak = equities[0]
        max_dd = 0.0
        for eq in equities:
            if eq > peak:
                peak = eq
            dd = (peak - eq) / peak if peak > 0 else 0
            if dd > max_dd:
                max_dd = dd

        # Hourly returns for Sharpe / Sortino
        returns = np.diff(equities) / equities[:-1]
        mean_ret = float(np.mean(returns)) if len(returns) > 0 else 0.0
        std_ret = float(np.std(returns)) if len(returns) > 0 else 1.0

        downside_returns = returns[returns < 0]
        downside_std = float(np.std(downside_returns)) if len(downside_returns) > 0 else 1.0

        # Annualized (assuming 8760 hours per year)
        annual_factor = math.sqrt(8760)
        sharpe = (mean_ret / std_ret) * annual_factor if std_ret > 0 else 0.0
        sortino = (mean_ret / downside_std) * annual_factor if downside_std > 0 else 0.0

        # Regime breakdown
        regime_pnl: Dict[str, float] = {}
        for t in self.closed_trades:
            reg = t["regime"]
            regime_pnl[reg] = round(regime_pnl.get(reg, 0.0) + t["net_pnl"], 2)

        return {
            "total_trades": len(self.closed_trades),
            "winning_trades": len(wins),
            "losing_trades": len(losses),
            "win_rate_pct": round(win_rate, 2),
            "profit_factor": round(profit_factor, 2),
            "starting_cash": self.starting_cash,
            "ending_equity": round(equities[-1], 2),
            "net_pnl": round(net_pnl_total, 2),
            "total_fees_paid": round(total_fees, 2),
            "total_slippage_incurred": round(total_slippage, 2),
            "max_drawdown_pct": round(max_dd * 100, 2),
            "sharpe_ratio": round(sharpe, 2),
            "sortino_ratio": round(sortino, 2),
            "regime_pnl": regime_pnl
        }
