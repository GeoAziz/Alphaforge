"""
Adversarial test suite for the AIL-001 ScenarioFamily backtracking allocator.
"""

import pytest
from family_allocator import (
    ScenarioFamily,
    allocate_category_families,
    allocate_all_scenario_families,
    AllocationInfeasibleError
)

def test_adversarial_backtracking_allocation():
    """
    Test scenario where greedy heuristic fails but backtracking succeeds.
    Sizes: 15, 14, 13, 12, 11, 10, 9, 8, 5, 3 = sum 100.
    Quotas: Dev=40, Val=20, Cert=40.
    """
    sizes = [15, 14, 13, 12, 11, 10, 9, 8, 5, 3]
    families = [ScenarioFamily(f"fam_{i}", "Quant", size) for i, size in enumerate(sizes)]
    
    alloc = allocate_category_families("Quant", families)
    
    dev_sum = sum(f.record_count for f in alloc["Dev"])
    val_sum = sum(f.record_count for f in alloc["Val"])
    cert_sum = sum(f.record_count for f in alloc["Cert"])
    
    assert dev_sum == 40
    assert val_sum == 20
    assert cert_sum == 40

def test_infeasible_allocation_raises():
    """Test that infeasible configurations cleanly raise AllocationInfeasibleError."""
    # 39, 39, 22 = 100, but cannot partition into 40, 20, 40
    sizes = [39, 39, 22]
    families = [ScenarioFamily(f"fam_{i}", "Market", size) for i, size in enumerate(sizes)]
    
    with pytest.raises(AllocationInfeasibleError):
        allocate_category_families("Market", families)

def test_incorrect_total_records_raises():
    """Test when total records != 100."""
    families = [ScenarioFamily("fam_1", "Risk", 50)]
    with pytest.raises(AllocationInfeasibleError):
        allocate_category_families("Risk", families)

def test_full_three_category_allocation():
    """Test end-to-end allocation for all three categories (Market, Quant, Risk)."""
    families = []
    # 10 families of size 10 for each category = 100 each (300 total)
    for cat in ["Market", "Quant", "Risk"]:
        for i in range(10):
            families.append(ScenarioFamily(f"{cat}_fam_{i}", cat, 10))
            
    alloc = allocate_all_scenario_families(families)
    
    for cat in ["Market", "Quant", "Risk"]:
        assert sum(f.record_count for f in alloc[cat]["Dev"]) == 40
        assert sum(f.record_count for f in alloc[cat]["Val"]) == 20
        assert sum(f.record_count for f in alloc[cat]["Cert"]) == 40
