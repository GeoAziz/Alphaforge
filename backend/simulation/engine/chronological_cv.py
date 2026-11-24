"""
AF-TS-003 Stage 3 Chronological Cross-Validation Splitter & Leakage Audit.
Remediated per AF-TS-003-STAGE3-TRAINING-GATE-REVIEW-DIRECTIVE-001:
- DISC-TS3-025: Cross-Validation Temporal Isolation & Embargo:
  * Forward labeling horizon: H = 24 bars.
  * Embargo / Purge between Training slice and Evaluation slice in each fold:
    For a training slice ending at index T_train, its forward label window accesses bars up to T_train + 1 + 24 = T_train + 25.
    Therefore, to prevent any overlap between training-label information intervals and evaluation-label information intervals,
    an embargo buffer of exactly 25 bars is purged between the training slice and evaluation slice.
  * Rigorously calculates exact effective training counts, embargoed counts, evaluation counts, and boundary timestamps.
"""

from typing import List, Dict, Any, Tuple
import numpy as np

class ChronologicalFoldSplitter:
    """
    Constructs 4 expanding-window chronological cross-validation folds strictly within the Training partition (7,839 valid bars).
    Enforces a strict 25-bar purge/embargo buffer between the end of each training slice
    and the start of the evaluation slice, preventing forward label information leakage.
    """

    HORIZON_BARS = 24
    EMBARGO_BARS = 25  # (1 bar execution delay + 24 bars forward horizon)

    @classmethod
    def get_expanding_folds(cls, valid_bars: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """
        Generates the 4 chronological expanding-window folds over valid training bars.
        valid_bars must be strictly sorted by timestamp.
        """
        N = len(valid_bars)
        assert N == 7839, f"Expected 7,839 valid training bars, got {N}"

        # 4 expanding windows:
        # Base train fractions: 50%, 62.5%, 75%, 87.5%
        # Evaluation slice: remaining portion of the step after a 25-bar embargo
        # For embargo_slice = valid_bars[train_end + 1 : eval_start] to have exactly EMBARGO_BARS (25) elements,
        # eval_start must equal train_end + 1 + EMBARGO_BARS.
        fold_definitions = [
            {"train_end": 3919, "eval_start": 3919 + 1 + cls.EMBARGO_BARS, "eval_end": 4899},
            {"train_end": 4899, "eval_start": 4899 + 1 + cls.EMBARGO_BARS, "eval_end": 5879},
            {"train_end": 5879, "eval_start": 5879 + 1 + cls.EMBARGO_BARS, "eval_end": 6859},
            {"train_end": 6859, "eval_start": 6859 + 1 + cls.EMBARGO_BARS, "eval_end": 7838}
        ]

        folds = []
        for fold_idx, fdef in enumerate(fold_definitions, start=1):
            train_slice = valid_bars[0:fdef["train_end"] + 1]
            embargo_slice = valid_bars[fdef["train_end"] + 1:fdef["eval_start"]]
            eval_slice = valid_bars[fdef["eval_start"]:fdef["eval_end"] + 1]

            # Verify embargo length
            assert len(embargo_slice) == cls.EMBARGO_BARS, (
                f"Fold {fold_idx}: Expected {cls.EMBARGO_BARS} embargo bars, got {len(embargo_slice)}"
            )

            # Verify temporal boundary isolation
            train_max_label_ts = train_slice[-1]["vertical_barrier_timestamp"]
            eval_min_decision_ts = eval_slice[0]["decision_timestamp"]

            assert eval_min_decision_ts >= train_max_label_ts, (
                f"Fold {fold_idx} LEAKAGE: eval start {eval_min_decision_ts} < train max horizon {train_max_label_ts}"
            )

            folds.append({
                "fold_id": fold_idx,
                "train_bars_count": len(train_slice),
                "embargo_bars_count": len(embargo_slice),
                "eval_bars_count": len(eval_slice),
                "train_start_index": 0,
                "train_end_index": fdef["train_end"],
                "train_start_ts": train_slice[0]["candle_open_timestamp"],
                "train_end_ts": train_slice[-1]["candle_open_timestamp"],
                "train_max_label_ts": train_max_label_ts,
                "eval_start_index": fdef["eval_start"],
                "eval_end_index": fdef["eval_end"],
                "eval_start_ts": eval_slice[0]["candle_open_timestamp"],
                "eval_end_ts": eval_slice[-1]["candle_open_timestamp"],
                "eval_min_decision_ts": eval_min_decision_ts,
                "train_slice": train_slice,
                "eval_slice": eval_slice
            })

        return folds
