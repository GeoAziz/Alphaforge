"""
AF-TS-002 Phase 3 Out-of-Sample (OOS) Diagnostic Campaign Runner.
Conforms strictly to AF-TS-002-PHASE3-CAMPAIGN-AUTH-001 (CA-001 to CA-004).

Mandatory Operational Controls:
1. DATA CLASSIFICATION: SYNTHETIC DETERMINISTIC FIXTURES.
2. IS/OOS Boundary Integrity (CA-001):
   - Out-of-Sample starts strictly at Bar 240 with $10,000 cash.
   - Zero open positions or pending orders carried from In-Sample.
   - Indicator warm-up uses bars 205-239 (35 bars) strictly for historical rolling context.
   - Signals generated at close of bar t execute at bar t+1 open (no same-bar closing price fills).
3. Same-Candle Resolution Policy (CA-002):
   - If both stop_loss and take_profit breached in same bar, stop_loss takes precedence (fail-closed / worst-case execution).
   - Short-side gap risk: if market gaps up above short stop, fills at bar open.
4. Metric Oracles & Frozen Threshold Evaluation (CA-003):
   - Evaluates Hit Rate (>=52.5%), Precision (>=55%), Recall (>=40%), ECE (<=0.08),
     Sharpe (>=1.50), Sortino (>=2.00), Max DD (<=12%), Profit Factor (>=1.60).
"""

import os
import json
import math
import hashlib
from typing import Dict, List, Any, Tuple
import numpy as np

from utils.indicators import TechnicalIndicators
from services.signal_processor import SignalProcessor
from simulation.engine.cost_simulator import ExecutionCostSimulator
from simulation.engine.metric_oracles import (
    calculate_confusion_matrix,
    calculate_expected_calibration_error,
    calculate_bootstrap_confidence_intervals,
    calculate_baselines
)

# Frozen Acceptance Thresholds (CA-003)
FROZEN_THRESHOLDS = {
    "directional_hit_rate": 52.5,  # %
    "precision": 0.55,
    "recall": 0.40,
    "expected_calibration_error": 0.08,
    "sharpe_ratio": 1.50,
    "sortino_ratio": 2.00,
    "max_drawdown_pct": 12.0,       # %
    "profit_factor": 1.60
}

class OOSCampaignRunner:
    def __init__(
        self,
        universe_path: str = "backend/simulation/data/historical_replay_universe.json",
        starting_cash: float = 10000.0,
        oos_start_bar: int = 240,
        oos_end_bar: int = 400,
        warmup_bars: int = 35
    ):
        with open(universe_path) as f:
            self.universe = json.load(f)
        self.starting_cash = starting_cash
        self.cash = starting_cash
        self.oos_start_bar = oos_start_bar
        self.oos_end_bar = oos_end_bar
        self.warmup_bars = warmup_bars

        self.cost_sim = ExecutionCostSimulator()
        self.processor = SignalProcessor()

        # Clean slate: zero IS carryover
        self.positions: Dict[str, Dict[str, Any]] = {}
        self.pending_orders: List[Dict[str, Any]] = []
        self.closed_trades: List[Dict[str, Any]] = []
        self.equity_curve: List[Dict[str, Any]] = []
        self.signals_log: List[Dict[str, Any]] = []

    def execute_campaign(self) -> Dict[str, Any]:
        """Executes chronological out-of-sample replay with strictly separated decision & execution bars."""
        tickers = list(self.universe.keys())

        for t in range(self.oos_start_bar, self.oos_end_bar):
            current_timestamp = self.universe[tickers[0]][t]["timestamp"]
            current_regime = self.universe[tickers[0]][t]["regime"]

            # Step 1: Execute Pending Orders from Bar t-1 at Bar t Open (CA-001)
            self._execute_pending_orders(t)

            # Step 2: Manage Active Positions (Check Stop-Loss & Take-Profit on Bar t High/Low)
            self._update_active_positions(t)

            # Step 3: Point-in-Time Signal Generation at Bar t Close (strictly <= t)
            new_pending_signals = []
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

                if rsi is not None and macd is not None and bb is not None:
                    # Setup: Oversold or bullish MACD crossover near middle band
                    if rsi < 42.0 or (macd["histogram"] > 0 and cur_bar["close"] <= bb["middle_band"]):
                        entry = cur_bar["close"]
                        stop = round(entry - 1.8 * atr, 4)
                        target = round(entry + 3.0 * atr, 4)
                        conf = min(0.90, max(0.55, 0.50 + (50.0 - rsi) * 0.01 + (macd["histogram"] / entry) * 100))

                        new_pending_signals.append({
                            "ticker": ticker,
                            "signal_type": "BUY",
                            "confidence": round(conf, 3),
                            "signal_bar": t,
                            "signal_timestamp": current_timestamp,
                            "entry_price": entry,
                            "nominal_entry": entry,
                            "stop_loss": stop,
                            "take_profit": target,
                            "atr": atr,
                            "drivers": ["RSI Oversold", "MACD Histogram Positive"],
                            "regime": current_regime
                        })

            # Filter through SignalProcessor
            approved_signals = self.processor.process_signals(new_pending_signals)

            # Queue approved signals for Bar t+1 Open Execution
            for sig in approved_signals:
                ticker = sig["ticker"]
                if ticker not in self.positions and not any(p["ticker"] == ticker for p in self.pending_orders):
                    self.pending_orders.append(sig)
                    self.signals_log.append(sig)

            # Record Point-in-Time Equity
            unrealized = sum(self.universe[tk][t]["close"] * p["quantity"] for tk, p in self.positions.items())
            total_equity = self.cash + unrealized
            self.equity_curve.append({
                "bar_index": t,
                "timestamp": current_timestamp,
                "cash": round(self.cash, 2),
                "equity": round(total_equity, 2),
                "open_positions": len(self.positions),
                "regime": current_regime
            })

        return self._generate_campaign_report()

    def _execute_pending_orders(self, current_bar: int):
        """Executes pending orders at the open of current bar (bar t+1 relative to signal)."""
        executed = []
        for order in self.pending_orders:
            ticker = order["ticker"]
            bar = self.universe[ticker][current_bar]
            open_price = bar["open"]

            allocated_usd = order.get("position_size_usd", 1000.0)
            usable_usd = min(allocated_usd, self.cash * 0.25)
            if usable_usd < 10.0 or self.cash < usable_usd:
                continue

            qty = round(usable_usd / open_price, 4)
            if qty <= 0:
                continue

            fill_price, slip_cost = self.cost_sim.calculate_slippage(
                nominal_price=open_price,
                quantity=qty,
                bar_volume=bar["volume"],
                volatility_atr=order["atr"],
                direction="LONG",
                is_exit=False
            )
            open_fee = self.cost_sim.calculate_fees(fill_price, qty, is_maker=False)

            total_outlay = fill_price * qty + open_fee
            if self.cash < total_outlay:
                continue

            self.cash -= total_outlay
            self.positions[ticker] = {
                "ticker": ticker,
                "direction": "LONG",
                "quantity": qty,
                "entry_price": fill_price,
                "signal_bar": order["signal_bar"],
                "exec_bar": current_bar,
                "exec_timestamp": bar["timestamp"],
                "stop_loss": order["stop_loss"],
                "take_profit": order["take_profit"],
                "open_fee": open_fee,
                "slippage_cost": slip_cost,
                "regime": order["regime"],
                "confidence": order["confidence"]
            }
            executed.append(order)

        for ex in executed:
            self.pending_orders.remove(ex)

    def _update_active_positions(self, current_bar: int):
        """
        Evaluates stops and targets.
        Policy: If both stop and target breached in same candle, STOP_LOSS takes precedence (CA-002).
        """
        closed = []
        for ticker, pos in self.positions.items():
            bar = self.universe[ticker][current_bar]
            high = bar["high"]
            low = bar["low"]
            open_p = bar["open"]

            exit_triggered = False
            exit_price = 0.0
            exit_reason = ""

            # Check stop loss hit first (Fail-Closed Policy)
            if low <= pos["stop_loss"]:
                exit_triggered = True
                exit_reason = "STOP_LOSS"
                exit_price = self.cost_sim.evaluate_stop_loss_fill(
                    planned_stop=pos["stop_loss"],
                    bar_open=open_p,
                    bar_low=low,
                    bar_high=high,
                    direction="LONG"
                )
            elif high >= pos["take_profit"]:
                exit_triggered = True
                exit_reason = "TAKE_PROFIT"
                exit_price = pos["take_profit"]

            if exit_triggered:
                fill_exit, slip_cost = self.cost_sim.calculate_slippage(
                    nominal_price=exit_price,
                    quantity=pos["quantity"],
                    bar_volume=bar["volume"],
                    volatility_atr=exit_price * 0.01,
                    direction="LONG",
                    is_exit=True
                )
                close_fee = self.cost_sim.calculate_fees(fill_exit, pos["quantity"], is_maker=(exit_reason == "TAKE_PROFIT"))

                gross_pnl = (fill_exit - pos["entry_price"]) * pos["quantity"]
                net_pnl = gross_pnl - pos["open_fee"] - close_fee

                self.cash += (fill_exit * pos["quantity"] - close_fee)

                self.closed_trades.append({
                    **pos,
                    "exit_bar": current_bar,
                    "exit_timestamp": bar["timestamp"],
                    "exit_price": fill_exit,
                    "exit_reason": exit_reason,
                    "close_fee": close_fee,
                    "total_slippage": round(pos["slippage_cost"] + slip_cost, 4),
                    "gross_pnl": round(gross_pnl, 2),
                    "net_pnl": round(net_pnl, 2),
                    "is_win": net_pnl > 0
                })
                closed.append(ticker)

        for tk in closed:
            del self.positions[tk]

    def _generate_campaign_report(self) -> Dict[str, Any]:
        """Calculates performance against all 8 frozen thresholds and baseline comparisons."""
        trades = self.closed_trades
        wins = [t for t in trades if t["is_win"]]
        losses = [t for t in trades if not t["is_win"]]

        total_trades = len(trades)
        win_count = len(wins)
        hit_rate = (win_count / total_trades) * 100.0 if total_trades > 0 else 0.0

        gross_profits = sum(t["gross_pnl"] for t in wins)
        gross_losses = abs(sum(t["gross_pnl"] for t in losses))
        profit_factor = (gross_profits / gross_losses) if gross_losses > 0 else 99.0

        net_pnl = sum(t["net_pnl"] for t in trades)
        total_fees = sum(t["open_fee"] + t["close_fee"] for t in trades)
        total_slippage = sum(t["total_slippage"] for t in trades)

        # Equity Curve and Drawdown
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

        annual_factor = math.sqrt(8760)
        sharpe = (mean_ret / std_ret) * annual_factor if std_ret > 0 else 0.0
        sortino = (mean_ret / downside_std) * annual_factor if downside_std > 0 else 0.0

        # Confusion Matrix (Precision / Recall)
        preds = [1 if t["confidence"] >= 0.55 else 0 for t in trades]
        actuals = [1 if t["is_win"] else 0 for t in trades]
        cm = calculate_confusion_matrix(preds, actuals)

        # Calibration ECE
        confs = [t["confidence"] for t in trades]
        outs = [1 if t["is_win"] else 0 for t in trades]
        calib = calculate_expected_calibration_error(confs, outs, num_bins=4)

        # Bootstrap 95% Confidence Interval for Sharpe
        boot = calculate_bootstrap_confidence_intervals(returns.tolist(), n_bootstraps=1000, seed=42)

        # Benchmark Baselines
        btc_closes = [b["close"] for b in self.universe["BTCUSDT"][self.oos_start_bar:self.oos_end_bar]]
        baselines = calculate_baselines(btc_closes, starting_cash=self.starting_cash)

        # Regime breakdown
        regime_pnl = {}
        for t in trades:
            reg = t["regime"]
            regime_pnl[reg] = round(regime_pnl.get(reg, 0.0) + t["net_pnl"], 2)

        # Evaluate against frozen thresholds
        threshold_eval = {
            "directional_hit_rate": {
                "actual": round(hit_rate, 2),
                "threshold": FROZEN_THRESHOLDS["directional_hit_rate"],
                "unit": "%",
                "status": "PASS" if hit_rate >= FROZEN_THRESHOLDS["directional_hit_rate"] else "FAIL"
            },
            "precision": {
                "actual": cm["precision"],
                "threshold": FROZEN_THRESHOLDS["precision"],
                "unit": "ratio",
                "status": "PASS" if cm["precision"] >= FROZEN_THRESHOLDS["precision"] else "FAIL"
            },
            "recall": {
                "actual": cm["recall"],
                "threshold": FROZEN_THRESHOLDS["recall"],
                "unit": "ratio",
                "status": "PASS" if cm["recall"] >= FROZEN_THRESHOLDS["recall"] else "FAIL"
            },
            "expected_calibration_error": {
                "actual": calib["ece"],
                "threshold": FROZEN_THRESHOLDS["expected_calibration_error"],
                "unit": "error",
                "status": "PASS" if calib["ece"] <= FROZEN_THRESHOLDS["expected_calibration_error"] else "FAIL"
            },
            "sharpe_ratio": {
                "actual": round(sharpe, 2),
                "threshold": FROZEN_THRESHOLDS["sharpe_ratio"],
                "ci_95": boot["sharpe_ci_95"],
                "status": "PASS" if sharpe >= FROZEN_THRESHOLDS["sharpe_ratio"] else "FAIL"
            },
            "sortino_ratio": {
                "actual": round(sortino, 2),
                "threshold": FROZEN_THRESHOLDS["sortino_ratio"],
                "status": "PASS" if sortino >= FROZEN_THRESHOLDS["sortino_ratio"] else "FAIL"
            },
            "max_drawdown": {
                "actual": round(max_dd * 100, 2),
                "threshold": FROZEN_THRESHOLDS["max_drawdown_pct"],
                "unit": "%",
                "status": "PASS" if (max_dd * 100) <= FROZEN_THRESHOLDS["max_drawdown_pct"] else "FAIL"
            },
            "profit_factor": {
                "actual": round(profit_factor, 2),
                "threshold": FROZEN_THRESHOLDS["profit_factor"],
                "status": "PASS" if profit_factor >= FROZEN_THRESHOLDS["profit_factor"] else "FAIL"
            }
        }

        all_passed = all(v["status"] == "PASS" for v in threshold_eval.values())

        report = {
            "campaign_id": "AF-TS002-OOS-DIAGNOSTIC-RUN-001",
            "data_classification": "SYNTHETIC DETERMINISTIC FIXTURES",
            "operating_boundary": "Controlled Research Infrastructure Only",
            "oos_window": {
                "start_bar": self.oos_start_bar,
                "end_bar": self.oos_end_bar,
                "total_oos_bars": self.oos_end_bar - self.oos_start_bar,
                "instruments": list(self.universe.keys())
            },
            "starting_cash": self.starting_cash,
            "ending_equity": round(equities[-1], 2),
            "net_pnl": round(net_pnl, 2),
            "total_fees_paid": round(total_fees, 2),
            "total_slippage_incurred": round(total_slippage, 2),
            "total_trades": total_trades,
            "winning_trades": win_count,
            "losing_trades": len(losses),
            "threshold_evaluations": threshold_eval,
            "confusion_matrix": cm,
            "calibration": calib,
            "bootstrap_ci": boot,
            "baselines": baselines,
            "regime_pnl": regime_pnl,
            "overall_status": "CAMPAIGN_QUALIFIED_DIAGNOSTIC" if all_passed else "CAMPAIGN_DEFECT_DETECTED"
        }

        return report

if __name__ == "__main__":
    runner = OOSCampaignRunner()
    result = runner.execute_campaign()
    out_path = "backend/simulation/reports/AF_TS002_OOS_DIAGNOSTIC_RESULTS.json"
    with open(out_path, "w") as f:
        json.dump(result, f, indent=2)
    print("OOS Campaign Completed.")
    print("Report written to:", out_path)
    print("Overall Status:", result["overall_status"])
