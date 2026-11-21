"""
Deterministic scenario-family allocation solver for AlphaForge AIL-001.
Implements exact backtracking constraint satisfaction to guarantee:
- Exactly 120 Dev, 60 Val, 120 Cert records globally.
- Exactly 40 Dev, 20 Val, 40 Cert records per category (Market, Quant, Risk).
- One partition per scenario family (all family variants inherit family partition).
"""

from typing import Dict, List, Tuple
from dataclasses import dataclass

@dataclass(frozen=True)
class ScenarioFamily:
    family_id: str
    category: str  # "Market", "Quant", "Risk"
    record_count: int

PARTITION_QUOTAS = {
    "Dev": 40,
    "Val": 20,
    "Cert": 40,
}

class AllocationInfeasibleError(Exception):
    """Raised when scenario families cannot satisfy exact category-partition quotas."""
    pass

def allocate_category_families(
    category: str,
    families: List[ScenarioFamily]
) -> Dict[str, List[ScenarioFamily]]:
    """
    Deterministic backtracking solver for a single category to satisfy exact quotas:
    Dev=40, Val=20, Cert=40.
    """
    # Deterministic sort: largest families first (pruning search tree), tie-broken by family_id
    sorted_families = sorted(families, key=lambda f: (-f.record_count, f.family_id))
    
    total_records = sum(f.record_count for f in sorted_families)
    target_total = PARTITION_QUOTAS["Dev"] + PARTITION_QUOTAS["Val"] + PARTITION_QUOTAS["Cert"]
    if total_records != target_total:
        raise AllocationInfeasibleError(
            f"Category '{category}' has {total_records} records; required exactly {target_total}."
        )

    partitions: Dict[str, List[ScenarioFamily]] = {"Dev": [], "Val": [], "Cert": []}
    current_sums: Dict[str, int] = {"Dev": 0, "Val": 0, "Cert": 0}
    
    def backtrack(idx: int) -> bool:
        if idx == len(sorted_families):
            return (
                current_sums["Dev"] == PARTITION_QUOTAS["Dev"] and
                current_sums["Val"] == PARTITION_QUOTAS["Val"] and
                current_sums["Cert"] == PARTITION_QUOTAS["Cert"]
            )
        
        fam = sorted_families[idx]
        for part in ("Dev", "Val", "Cert"):
            if current_sums[part] + fam.record_count <= PARTITION_QUOTAS[part]:
                partitions[part].append(fam)
                current_sums[part] += fam.record_count
                
                if backtrack(idx + 1):
                    return True
                
                partitions[part].pop()
                current_sums[part] -= fam.record_count
                
        return False

    if not backtrack(0):
        raise AllocationInfeasibleError(
            f"No exact integer combination of families in category '{category}' can satisfy "
            f"the 40/20/40 quotas. Family record distribution: {[f.record_count for f in sorted_families]}"
        )
        
    return partitions

def allocate_all_scenario_families(
    families: List[ScenarioFamily]
) -> Dict[str, Dict[str, List[ScenarioFamily]]]:
    """Allocates all families across all categories with full boundary verification."""
    categorized: Dict[str, List[ScenarioFamily]] = {"Market": [], "Quant": [], "Risk": []}
    for f in families:
        if f.category not in categorized:
            raise ValueError(f"Unknown category: {f.category}")
        categorized[f.category].append(f)
        
    full_allocation: Dict[str, Dict[str, List[ScenarioFamily]]] = {}
    for cat, fam_list in categorized.items():
        full_allocation[cat] = allocate_category_families(cat, fam_list)
        
    # Global verification: exactly 120 Dev, 60 Val, 120 Cert
    dev_total = sum(sum(f.record_count for f in full_allocation[c]["Dev"]) for c in categorized)
    val_total = sum(sum(f.record_count for f in full_allocation[c]["Val"]) for c in categorized)
    cert_total = sum(sum(f.record_count for f in full_allocation[c]["Cert"]) for c in categorized)
    
    assert dev_total == 120, f"Dev count violated: {dev_total}"
    assert val_total == 60, f"Val count violated: {val_total}"
    assert cert_total == 120, f"Cert count violated: {cert_total}"
    
    return full_allocation
