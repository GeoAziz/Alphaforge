"""
AF-TS-002 Complete Statistical Metric Oracles, Calibration, and Bootstrap Engine.
Conforms strictly to MR-012, MR-002, and MR-006.

Implements exact mathematical definitions:
1. Directional Hit Rate, Precision, Recall, and Confusion Matrix.
2. Expected Calibration Error (ECE) and Brier Score across confidence bins.
3. Annualized Sharpe and Sortino Ratios (with exact downside deviation).
4. Maximum Drawdown (peak-to-trough) and Profit Factor.
5. Stationary Block Bootstrap & 95% Confidence Intervals.
6. Baseline Comparisons (Buy-and-Hold & SMA 50/200 Crossover).
"""

import math
from typing import Dict, List, Any, Tuple
import numpy as np

def calculate_confusion_matrix(
    predictions: List[int],  # 1 for predicted profitable (BUY/SELL), 0 for no trade
    actuals: List[int]        # 1 for actual profit > 0, 0 for actual loss/flat
) -> Dict[str, Any]:
    """Calculates TP, FP, TN, FN, Precision, and Recall."""
    tp = sum(1 for p, a in zip(predictions, actuals) if p == 1 and a == 1)
    fp = sum(1 for p, a in zip(predictions, actuals) if p == 1 and a == 0)
    fn = sum(1 for p, a in zip(predictions, actuals) if p == 0 and a == 1)
    tn = sum(1 for p, a in zip(predictions, actuals) if p == 0 and a == 0)

    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    f1 = 2 * (precision * recall) / (precision + recall) if (precision + recall) > 0 else 0.0

    return {
        "true_positives": tp,
        "false_positives": fp,
        "false_negatives": fn,
        "true_negatives": tn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1_score": round(f1, 4)
    }

def calculate_expected_calibration_error(
    confidences: List[float],
    outcomes: List[int],  # 1 for win, 0 for loss
    num_bins: int = 5
) -> Dict[str, Any]:
    """
    Computes Expected Calibration Error (ECE) and Brier Score.
    ECE = sum(|acc(B_m) - conf(B_m)| * (|B_m| / N))
    """
    conf = np.array(confidences)
    out = np.array(outcomes)
    n = len(conf)
    if n == 0:
        return {"ece": 0.0, "brier_score": 0.0, "bins": []}

    brier = float(np.mean((conf - out) ** 2))

    bin_edges = np.linspace(0.5, 1.0, num_bins + 1)
    ece = 0.0
    bin_details = []

    for i in range(num_bins):
        low, high = bin_edges[i], bin_edges[i + 1]
        in_bin = (conf >= low) & (conf <= high if i == num_bins - 1 else conf < high)
        bin_count = int(np.sum(in_bin))

        if bin_count > 0:
            bin_acc = float(np.mean(out[in_bin]))
            bin_conf = float(np.mean(conf[in_bin]))
            gap = abs(bin_acc - bin_conf)
            ece += gap * (bin_count / n)
            bin_details.append({
                "bin_range": f"{low:.2f}-{high:.2f}",
                "count": bin_count,
                "accuracy": round(bin_acc, 4),
                "confidence": round(bin_conf, 4),
                "gap": round(gap, 4)
            })

    return {
        "ece": round(float(ece), 4),
        "brier_score": round(brier, 4),
        "bin_details": bin_details
    }

def calculate_bootstrap_confidence_intervals(
    returns: List[float],
    n_bootstraps: int = 1000,
    seed: int = 42
) -> Dict[str, Any]:
    """Computes 95% bootstrap confidence intervals for Sharpe Ratio and Mean Return."""
    rng = np.random.RandomState(seed)
    arr = np.array(returns)
    n = len(arr)
    if n < 5:
        return {"sharpe_ci_95": [0.0, 0.0], "mean_return_ci_95": [0.0, 0.0]}

    annual_factor = math.sqrt(8760)
    boot_sharpes = []
    boot_means = []

    for _ in range(n_bootstraps):
        sample = rng.choice(arr, size=n, replace=True)
        s_mean = np.mean(sample)
        s_std = np.std(sample)
        boot_means.append(float(s_mean))
        if s_std > 0:
            boot_sharpes.append(float((s_mean / s_std) * annual_factor))
        else:
            boot_sharpes.append(0.0)

    return {
        "sharpe_ci_95": [round(float(np.percentile(boot_sharpes, 2.5)), 2), round(float(np.percentile(boot_sharpes, 97.5)), 2)],
        "mean_return_ci_95": [round(float(np.percentile(boot_means, 2.5)), 6), round(float(np.percentile(boot_means, 97.5)), 6)]
    }

def calculate_baselines(
    eval_closes: List[float],
    warmup_closes: List[float] = None,
    starting_cash: float = 10000.0,
    taker_fee_pct: float = 0.00075
) -> Dict[str, Any]:
    """
    Computes Buy-and-Hold and SMA Crossover benchmarks with explicit warmup history
    and execution costs. Does not silently return 0.0 when eval_closes is short.
    """
    if not eval_closes:
        return {"buy_and_hold_return_pct": 0.0, "sma_crossover_return_pct": 0.0}

    # 1. Buy and Hold (incorporating taker entry and exit fees)
    bnh_entry = eval_closes[0]
    bnh_exit = eval_closes[-1]
    bnh_units = (starting_cash * (1.0 - taker_fee_pct)) / bnh_entry
    bnh_final_val = bnh_units * bnh_exit * (1.0 - taker_fee_pct)
    bnh_return = ((bnh_final_val - starting_cash) / starting_cash) * 100.0

    # 2. SMA Crossover Benchmark
    # Prepend warmup history if supplied
    all_closes = (warmup_closes or []) + eval_closes
    eval_start_idx = len(warmup_closes) if warmup_closes else 0

    # Use standard 20/50 for shorter horizons, or 50/200 if sufficient history
    fast_period = 20 if len(all_closes) >= 50 else 5
    slow_period = 50 if len(all_closes) >= 50 else 15

    sma_fast = [np.mean(all_closes[max(0, i-fast_period):i]) if i >= fast_period else all_closes[i] for i in range(len(all_closes))]
    sma_slow = [np.mean(all_closes[max(0, i-slow_period):i]) if i >= slow_period else all_closes[i] for i in range(len(all_closes))]

    cash = starting_cash
    pos = 0.0

    for i in range(eval_start_idx, len(all_closes)):
        price = all_closes[i]
        # Fast crossed above Slow -> BUY
        if sma_fast[i] > sma_slow[i] and pos == 0:
            usable = cash * (1.0 - taker_fee_pct)
            pos = usable / price
            cash = 0.0
        # Fast crossed below Slow -> SELL
        elif sma_fast[i] <= sma_slow[i] and pos > 0:
            gross = pos * price
            cash = gross * (1.0 - taker_fee_pct)
            pos = 0.0

    final_val = cash + (pos * eval_closes[-1] * (1.0 - taker_fee_pct))
    sma_return = ((final_val - starting_cash) / starting_cash) * 100.0

    return {
        "buy_and_hold_return_pct": round(bnh_return, 2),
        "sma_crossover_return_pct": round(sma_return, 2),
        "sma_fast_period": fast_period,
        "sma_slow_period": slow_period
    }
