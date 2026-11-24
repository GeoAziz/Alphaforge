"""
AF-TS-003 Stage 1: Triple-Barrier Dataset Labeling Pipeline (Authoritative).
Conforms strictly to DISC-TS3-015, DISC-TS3-016, and DISC-TS3-017.
"""

import os
import json
from typing import Dict, List, Any, Optional

from utils.indicators import TechnicalIndicators
from simulation.engine.labeling_and_risk_contracts import RemediatedTripleBarrierLabeler

DATA_ROOT = "backend/simulation/data/historical_phase4"
STAGE1_OUTPUT_DIR = "backend/simulation/data/stage1_labels"

def label_partition_dataset(
    input_file: str,
    output_file: str,
    upper_mult: float = 2.0,
    lower_mult: float = 2.0,
    horizon_bars: int = 24,
    intraday_1m_map: Optional[Dict[int, List[Dict[str, Any]]]] = None
) -> Dict[str, Any]:
    """
    Labels historical partition candles using point-in-time Remediated Triple Barrier method.
    """
    os.makedirs(STAGE1_OUTPUT_DIR, exist_ok=True)
    with open(input_file, "r") as f:
        partition_data = json.load(f)

    labeler = RemediatedTripleBarrierLabeler(
        upper_multiplier=upper_mult,
        lower_multiplier=lower_mult,
        holding_horizon_bars=horizon_bars
    )

    labeled_dataset = {}
    summary_stats = {}

    for ticker, candles in partition_data.items():
        closes = [float(b["close"]) for b in candles]
        highs = [float(b["high"]) for b in candles]
        lows = [float(b["low"]) for b in candles]

        # Point-in-time ATR calculation up to decision bar i close
        atrs = []
        for i in range(len(candles)):
            if i < 14:
                atrs.append(candles[i]["high"] - candles[i]["low"])
            else:
                atr_val = TechnicalIndicators.calculate_atr(
                    highs[:i+1], lows[:i+1], closes[:i+1], 14
                )
                atrs.append(atr_val or (candles[i]["high"] - candles[i]["low"]))

        # Execute labeling
        labels = labeler.label_series(candles, atrs, intraday_1m_map)

        labeled_bars = []
        counts = {"LONG": 0, "SHORT": 0, "NEUTRAL": 0, "BOUNDARY_PURGED": 0}
        resolution_counts = {}

        for i, b in enumerate(candles):
            lbl_info = labels[i]
            bar_record = {
                **b,
                "candle_open_timestamp": lbl_info["candle_open_timestamp"],
                "candle_close_timestamp": lbl_info["candle_close_timestamp"],
                "decision_timestamp": lbl_info["decision_timestamp"],
                "execution_timestamp": lbl_info["execution_timestamp"],
                "entry_reference_price": lbl_info["entry_reference_price"],
                "upper_barrier": lbl_info["upper_barrier"],
                "lower_barrier": lbl_info["lower_barrier"],
                "vertical_barrier_timestamp": lbl_info["vertical_barrier_timestamp"],
                "target_label": lbl_info["target_label"],
                "target_code": lbl_info["target_code"],
                "underlying_forward_return": lbl_info["underlying_forward_return"],
                "directional_gross_return": lbl_info["directional_gross_return"],
                "round_turn_cost": lbl_info["round_turn_cost"],
                "directional_net_return": lbl_info["directional_net_return"],
                "bars_held": lbl_info["bars_held"],
                "exit_price": lbl_info["exit_price"],
                "exit_timestamp": lbl_info["exit_timestamp"],
                "resolution_method": lbl_info["resolution_method"],
                "atr_at_decision": round(atrs[i], 4)
            }
            labeled_bars.append(bar_record)
            counts[lbl_info["target_label"]] = counts.get(lbl_info["target_label"], 0) + 1
            rm = lbl_info["resolution_method"]
            resolution_counts[rm] = resolution_counts.get(rm, 0) + 1

        labeled_dataset[ticker] = labeled_bars
        total_valid = counts["LONG"] + counts["SHORT"] + counts["NEUTRAL"]
        summary_stats[ticker] = {
            "total_bars": len(candles),
            "class_counts": counts,
            "class_proportions": {
                "LONG": round(counts["LONG"] / total_valid, 4) if total_valid > 0 else 0,
                "SHORT": round(counts["SHORT"] / total_valid, 4) if total_valid > 0 else 0,
                "NEUTRAL": round(counts["NEUTRAL"] / total_valid, 4) if total_valid > 0 else 0
            },
            "boundary_purged_bars": counts["BOUNDARY_PURGED"],
            "resolution_methods": resolution_counts
        }

    with open(output_file, "w") as f:
        json.dump(labeled_dataset, f, indent=2)

    return summary_stats


def run_stage1_pipeline():
    print("Executing Authoritative Stage 1 Triple-Barrier Labeling with Corrected Directional Returns...")
    train_input = os.path.join(DATA_ROOT, "phase4_train_dataset.json")
    val_input = os.path.join(DATA_ROOT, "phase4_val_dataset.json")

    train_output = os.path.join(STAGE1_OUTPUT_DIR, "stage1_train_labeled.json")
    val_output = os.path.join(STAGE1_OUTPUT_DIR, "stage1_val_labeled.json")

    train_stats = label_partition_dataset(train_input, train_output)
    val_stats = label_partition_dataset(val_input, val_output)

    print("\n--- Training Set Class Balance ---")
    for ticker, s in train_stats.items():
        print(f"{ticker}: {s['class_proportions']} (Purged: {s['boundary_purged_bars']})")

    print("\n--- Validation Set Class Balance ---")
    for ticker, s in val_stats.items():
        print(f"{ticker}: {s['class_proportions']} (Purged: {s['boundary_purged_bars']})")


if __name__ == "__main__":
    run_stage1_pipeline()
