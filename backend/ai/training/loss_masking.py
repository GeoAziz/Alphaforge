"""
Loss Masking Token Processor for AlphaForge SFT / QLoRA.
Enforces the critical architectural invariant:
- System instructions: MASKED (labels = -100)
- User queries: MASKED (labels = -100)
- Prior conversation turns: MASKED (labels = -100)
- Embedded marker-like text in prompt: MASKED (labels = -100)
- Padding tokens (left or right, attention_mask == 0): AUTHORITATIVELY MASKED (labels = -100)
- Assistant final responses (analysis + decisions): LOSS COMPUTED (labels = token_ids)
- End-of-Sequence token (<|im_end|>): SUPERVISED (labels = eos_token_id)

EOS/Padding Invariant:
When pad_token_id equals eos_token_id (common in Qwen/Llama tokenizers), attention_mask
is the authoritative discriminator:
- Where attention_mask == 1, the token is an attended sequence token (and if it is EOS, it receives loss).
- Where attention_mask == 0, the token is padding and is strictly masked to -100.
"""

from typing import List, Dict, Any, Tuple, Optional

def create_masked_training_labels(
    token_spans: List[Dict[str, Any]],
    pad_token_id: int = 0
) -> Tuple[List[int], List[int]]:
    """
    Computes input_ids and labels for a multi-turn conversation sequence.
    Returns (input_ids, labels) where non-assistant tokens have labels set to -100.
    """
    input_ids = []
    labels = []

    for span in token_spans:
        role = span["role"]
        tokens = span["tokens"]
        input_ids.extend(tokens)
        if role in {"assistant_tool_call", "assistant_final"}:
            labels.extend(tokens)
        else:
            labels.extend([-100] * len(tokens))

    assert len(input_ids) == len(labels), "input_ids and labels must match in length"
    return input_ids, labels

def mask_labels_from_unified_tokenization(
    input_ids: List[int],
    attention_mask: List[int],
    assistant_marker_token_ids: List[int],
    pad_token_id: Optional[int] = None,
    eos_token_id: Optional[int] = None
) -> List[int]:
    """
    Given a single unified tokenized sequence of ChatML prompt + completion:
    - Identifies the LAST occurrence of assistant_marker_token_ids within attended tokens (attention_mask == 1).
    - Sets all tokens prior to and including that final assistant marker to -100.
    - Preserves token IDs for all assistant completion tokens, including the terminating EOS token.
    - Authoritatively masks padding tokens using attention_mask (attention_mask == 0 -> -100).
      If attention_mask == 0, the position is masked to -100 regardless of whether pad_token_id == eos_token_id.
    - Attended tokens (attention_mask == 1) in the completion are supervised even if their token_id equals pad_token_id.
    - Fails loudly if the assistant marker is not found or if active completion tokens == 0.
    """
    labels = list(input_ids)
    marker_len = len(assistant_marker_token_ids)
    
    # Find the LAST occurrence of assistant_marker_token_ids within non-padded (attended) tokens
    last_marker_idx = -1
    for i in range(len(input_ids) - marker_len + 1):
        if input_ids[i:i + marker_len] == assistant_marker_token_ids and attention_mask[i] == 1:
            last_marker_idx = i

    if last_marker_idx == -1:
        raise ValueError("UNIFIED TOKENIZATION BOUNDARY FAILURE: Assistant marker not found in attended input_ids")

    completion_start_idx = last_marker_idx + marker_len

    # 1. Mask prompt, context, prior turns, and target assistant header
    for idx in range(completion_start_idx):
        labels[idx] = -100

    # 2. Authoritative padding masking via attention_mask
    # When attention_mask is 0, the token is non-attended padding -> MUST be -100.
    # When attention_mask is 1, the token is real sequence data -> retains token_id for loss.
    for idx in range(len(input_ids)):
        if attention_mask[idx] == 0:
            labels[idx] = -100

    # 3. Explicit EOS supervision assertion
    if eos_token_id is not None:
        eos_found = any(input_ids[idx] == eos_token_id and labels[idx] == eos_token_id 
                        for idx in range(completion_start_idx, len(input_ids)))
        if not eos_found:
            raise ValueError(f"UNIFIED TOKENIZATION BOUNDARY FAILURE: EOS token {eos_token_id} missing or unmasked in completion")

    # 4. Assert active completion tokens exist
    active_tokens = sum(1 for lbl in labels if lbl != -100)
    if active_tokens <= 0:
        raise ValueError("UNIFIED TOKENIZATION BOUNDARY FAILURE: 0 active completion tokens in sequence")

    return labels

def verify_zero_tool_loss(input_ids: List[int], labels: List[int], tool_token_indices: List[int]) -> bool:
    """Verifies that every token belonging to a tool result has label -100."""
    for idx in tool_token_indices:
        if labels[idx] != -100:
            return False
    return True
