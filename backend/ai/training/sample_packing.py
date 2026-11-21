"""
Sample Packing Boundary & Attention Isolation Engine.
Guarantees that when multiple training examples are packed into a single sequence (e.g. 2048 tokens),
token j from example B CANNOT attend to token i from example A.
"""

from typing import List, Tuple

def build_block_diagonal_attention_mask(sample_lengths: List[int]) -> List[List[int]]:
    """
    Constructs a 2D boolean/integer attention mask for packed sequences.
    mask[i][j] = 1 if token i and token j belong to the same example, else 0.
    """
    total_len = sum(sample_lengths)
    mask = [[0] * total_len for _ in range(total_len)]
    
    start_idx = 0
    for length in sample_lengths:
        end_idx = start_idx + length
        # Only tokens within the identical document boundary may attend to each other
        for i in range(start_idx, end_idx):
            for j in range(start_idx, end_idx):
                mask[i][j] = 1
        start_idx = end_idx
        
    return mask

def verify_cross_sample_isolation(mask: List[List[int]], sample_lengths: List[int]) -> bool:
    """Verifies that no cross-sample attention exists in the matrix."""
    start_a = 0
    for idx_a, len_a in enumerate(sample_lengths):
        end_a = start_a + len_a
        
        start_b = 0
        for idx_b, len_b in enumerate(sample_lengths):
            end_b = start_b + len_b
            if idx_a != idx_b:
                # Disjoint samples must have 0 attention
                for i in range(start_a, end_a):
                    for j in range(start_b, end_b):
                        if mask[i][j] != 0:
                            return False
            start_b = end_b
        start_a = end_a
        
    return True
