"""
Unit & Regression Tests for SFT / QLoRA Training Engine:
- Loss masking on role: 'tool' outputs (preventing hallucinated environment data)
- Assistant target loss inclusion (tool_calls + final response)
- Block-diagonal cross-sample attention isolation during sample packing
"""

import pytest
from backend.ai.training.loss_masking import create_masked_training_labels, verify_zero_tool_loss
from backend.ai.training.sample_packing import build_block_diagonal_attention_mask, verify_cross_sample_isolation

def test_loss_masking_enforcement():
    """
    Validates that:
    - user and system tokens have label = -100
    - tool response tokens have label = -100
    - assistant tool call tokens have label = token_id
    - assistant final text tokens have label = token_id
    """
    spans = [
        {"role": "system", "tokens": [10, 11]},
        {"role": "user", "tokens": [20, 21, 22]},
        {"role": "assistant_tool_call", "tokens": [30, 31]},
        {"role": "tool", "tokens": [40, 41, 42, 43]}, # E.g. simulated orderbook JSON
        {"role": "assistant_final", "tokens": [50, 51, 52]}
    ]

    input_ids, labels = create_masked_training_labels(spans)

    assert len(input_ids) == len(labels)
    assert input_ids == [10, 11, 20, 21, 22, 30, 31, 40, 41, 42, 43, 50, 51, 52]
    
    # Expected labels:
    # system (10, 11) -> [-100, -100]
    # user (20, 21, 22) -> [-100, -100, -100]
    # assistant_tool_call (30, 31) -> [30, 31] (COMPUTED)
    # tool (40, 41, 42, 43) -> [-100, -100, -100, -100] (MASKED)
    # assistant_final (50, 51, 52) -> [50, 51, 52] (COMPUTED)
    expected_labels = [-100, -100, -100, -100, -100, 30, 31, -100, -100, -100, -100, 50, 51, 52]
    assert labels == expected_labels

    # Verify tool token indices (indices 7, 8, 9, 10) are strictly masked
    assert verify_zero_tool_loss(input_ids, labels, [7, 8, 9, 10]) is True

def test_sample_packing_attention_isolation():
    """
    Validates that when 3 examples of lengths [4, 5, 3] are packed into a 12-token sequence,
    attention is strictly block-diagonal and tokens from sample 0 cannot attend to sample 1 or 2.
    """
    sample_lengths = [4, 5, 3]
    mask = build_block_diagonal_attention_mask(sample_lengths)
    
    assert len(mask) == 12
    assert len(mask[0]) == 12

    # Verify cross-sample isolation
    assert verify_cross_sample_isolation(mask, sample_lengths) is True

    # Check positive within-sample attention
    assert mask[0][3] == 1 # Sample 0 token attends to sample 0 token
    assert mask[4][8] == 1 # Sample 1 token attends to sample 1 token
    assert mask[9][11] == 1 # Sample 2 token attends to sample 2 token

    # Check zero cross-sample attention
    assert mask[0][4] == 0 # Sample 0 token cannot attend to sample 1 token
    assert mask[3][9] == 0 # Sample 0 token cannot attend to sample 2 token
    assert mask[8][10] == 0 # Sample 1 token cannot attend to sample 2 token

def test_full_training_accumulation_arithmetic_and_residual_window():
    sample_count = 600
    per_device_batch_size = 2
    gradient_accumulation_steps = 8
    epochs = 3

    micro_batches = sample_count // per_device_batch_size
    full_windows = micro_batches // gradient_accumulation_steps
    residual = micro_batches % gradient_accumulation_steps
    updates_per_epoch = full_windows + (1 if residual else 0)

    assert micro_batches == 300
    assert residual == 4
    assert residual * per_device_batch_size == 8
    assert full_windows == 37
    assert updates_per_epoch == 38
    assert updates_per_epoch * epochs == 114
