"""
Unit tests for Unified Single-Call Tokenization, Exact Completion Boundaries,
Multi-Turn Assistant Spans, Embedded Markers, EOS Supervision, and Left/Right Padding.
"""

import pytest
from backend.ai.training.loss_masking import mask_labels_from_unified_tokenization

MARKER = [151644, 77091, 198]  # <|im_start|>assistant\n
EOS = 151645                   # <|im_end|>
PAD = 0

def test_unified_tokenization_basic_right_padding():
    prompt = [101, 102, 103, 104]
    completion = [201, 202, 203, EOS]
    padding = [PAD, PAD, PAD]

    input_ids = prompt + MARKER + completion + padding
    attention_mask = [1] * (len(prompt) + len(MARKER) + len(completion)) + [0] * len(padding)

    labels = mask_labels_from_unified_tokenization(
        input_ids=input_ids,
        attention_mask=attention_mask,
        completion_start_idx=len(prompt) + len(MARKER),
        pad_token_id=PAD,
        eos_token_id=EOS
    )

    prompt_and_marker_len = len(prompt) + len(MARKER)
    # 1. Prompt and marker are masked (-100)
    assert labels[:prompt_and_marker_len] == [-100] * prompt_and_marker_len
    # 2. Completion tokens are supervised
    assert labels[prompt_and_marker_len:prompt_and_marker_len + len(completion)] == completion
    # 3. EOS token is supervised
    assert labels[prompt_and_marker_len + len(completion) - 1] == EOS
    # 4. Right padding is masked (-100)
    assert labels[prompt_and_marker_len + len(completion):] == [-100] * len(padding)

def test_unified_tokenization_left_padding():
    # Decoder generation often uses left padding
    padding = [PAD, PAD, PAD]
    prompt = [101, 102]
    completion = [301, 302, EOS]

    input_ids = padding + prompt + MARKER + completion
    attention_mask = [0] * len(padding) + [1] * (len(prompt) + len(MARKER) + len(completion))

    labels = mask_labels_from_unified_tokenization(
        input_ids=input_ids,
        attention_mask=attention_mask,
        completion_start_idx=len(padding) + len(prompt) + len(MARKER),
        pad_token_id=PAD,
        eos_token_id=EOS
    )

    pad_and_prompt_and_marker_len = len(padding) + len(prompt) + len(MARKER)
    # 1. Left padding, prompt, and marker are all masked
    assert labels[:pad_and_prompt_and_marker_len] == [-100] * pad_and_prompt_and_marker_len
    # 2. Completion tokens are supervised
    assert labels[pad_and_prompt_and_marker_len:] == completion

def test_multi_turn_and_embedded_marker_in_prompt():
    # Sequence with turn 1 (system, user, assistant) and turn 2 (user, assistant target completion)
    turn1_system = [50, 51]
    turn1_user = [60, 61]
    turn1_assistant = [70, 71, EOS]
    turn2_user_with_embedded_marker = [80, 81] + MARKER + [82, 83]  # embedded marker in context!
    turn2_completion = [90] + MARKER + [91, 92, EOS]

    input_ids = (
        turn1_system + turn1_user + MARKER + turn1_assistant +
        turn2_user_with_embedded_marker + MARKER + turn2_completion
    )
    attention_mask = [1] * len(input_ids)

    labels = mask_labels_from_unified_tokenization(
        input_ids=input_ids,
        attention_mask=attention_mask,
        completion_start_idx=len(turn1_system + turn1_user + MARKER + turn1_assistant + turn2_user_with_embedded_marker) + len(MARKER),
        pad_token_id=PAD,
        eos_token_id=EOS
    )

    # Only turn2_completion tokens should be active
    active_tokens = [lbl for lbl in labels if lbl != -100]
    assert active_tokens == turn2_completion
    # The length of labels matches input_ids
    assert len(labels) == len(input_ids)

def test_missing_explicit_boundary_raises():
    input_ids = [1, 2, 3, 4]
    attention_mask = [1, 1, 1, 1]
    with pytest.raises(ValueError, match="completion_start_idx is required"):
        mask_labels_from_unified_tokenization(
            input_ids=input_ids,
            attention_mask=attention_mask,
            pad_token_id=PAD
        )

def test_missing_eos_raises():
    prompt = [1, 2]
    completion_no_eos = [10, 20]
    input_ids = prompt + MARKER + completion_no_eos
    attention_mask = [1] * len(input_ids)
    with pytest.raises(ValueError, match="EOS token"):
        mask_labels_from_unified_tokenization(
            input_ids=input_ids,
            attention_mask=attention_mask,
            completion_start_idx=len(prompt) + len(MARKER),
            pad_token_id=PAD,
            eos_token_id=EOS
        )

def test_pad_equals_eos_conflict_resolved_by_attention_mask():
    # In Qwen tokenizers, pad_token is often mapped to eos_token (151645)
    # The EOS in the completion must be supervised, while the padding at the end must be masked to -100!
    prompt = [101, 102]
    completion = [201, 202, EOS]
    # Padding tokens share the exact same token_id as EOS!
    padding = [EOS, EOS, EOS]

    input_ids = prompt + MARKER + completion + padding
    # attention_mask: 1 for prompt+marker+completion, 0 for padding
    attention_mask = [1] * (len(prompt) + len(MARKER) + len(completion)) + [0] * len(padding)

    labels = mask_labels_from_unified_tokenization(
        input_ids=input_ids,
        attention_mask=attention_mask,
        completion_start_idx=len(prompt) + len(MARKER),
        pad_token_id=EOS,  # pad_token_id == eos_token_id
        eos_token_id=EOS
    )

    prompt_and_marker_len = len(prompt) + len(MARKER)
    # Prompt and marker are masked
    assert labels[:prompt_and_marker_len] == [-100] * prompt_and_marker_len

    # Completion tokens including the final EOS (token 151645) are supervised!
    eos_completion_idx = prompt_and_marker_len + len(completion) - 1
    assert labels[eos_completion_idx] == EOS
    assert labels[prompt_and_marker_len:eos_completion_idx + 1] == completion

    # The padding tokens (also token 151645, but with attention_mask == 0) are strictly masked to -100!
    assert labels[eos_completion_idx + 1:] == [-100] * len(padding)
