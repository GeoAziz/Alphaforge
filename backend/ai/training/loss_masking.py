"""
Loss Masking Token Processor for AlphaForge SFT / QLoRA.
Enforces the critical architectural invariant:
- System instructions: MASKED (labels = -100)
- User queries: MASKED (labels = -100)
- Tool execution payloads (role: "tool"): STRICTLY MASKED (labels = -100)
- Assistant tool_calls (name + JSON arguments): LOSS COMPUTED (labels = token_ids)
- Assistant final responses (analysis + decisions): LOSS COMPUTED (labels = token_ids)
"""

from typing import List, Dict, Any, Tuple

def create_masked_training_labels(
    token_spans: List[Dict[str, Any]],
    pad_token_id: int = 0
) -> Tuple[List[int], List[int]]:
    """
    Computes input_ids and labels for a multi-turn conversation sequence.
    Returns (input_ids, labels) where non-assistant tokens have labels set to -100.
    
    token_spans is a list of dicts:
    [
        {"role": "system", "tokens": [101, 102]},
        {"role": "user", "tokens": [201, 202]},
        {"role": "assistant_tool_call", "tokens": [301, 302]},
        {"role": "tool", "tokens": [401, 402]},
        {"role": "assistant_final", "tokens": [501, 502]}
    ]
    """
    input_ids = []
    labels = []

    for span in token_spans:
        role = span["role"]
        tokens = span["tokens"]
        
        input_ids.extend(tokens)
        
        # Loss Target Invariant:
        # Only tokens emitted by the assistant receive gradient updates
        if role in {"assistant_tool_call", "assistant_final"}:
            labels.extend(tokens)
        else:
            # Mask all environment, tool, user, and system tokens
            labels.extend([-100] * len(tokens))

    assert len(input_ids) == len(labels), "input_ids and labels must match in length"
    return input_ids, labels

def verify_zero_tool_loss(input_ids: List[int], labels: List[int], tool_token_indices: List[int]) -> bool:
    """Verifies that every token belonging to a tool result has label -100."""
    for idx in tool_token_indices:
        if labels[idx] != -100:
            return False
    return True
