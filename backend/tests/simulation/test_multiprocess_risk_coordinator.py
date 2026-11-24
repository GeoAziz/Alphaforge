"""
Verification test suite for Multi-Process Atomic Risk Coordination (DISC-TS-035).
Uses multiprocessing.Process to spawn independent OS processes competing concurrently
for the aggregate 2.0% ($200.00) portfolio risk budget.
"""

import os
import multiprocessing
import pytest
from simulation.engine.distributed_risk_coordinator import DistributedRiskCoordinator

def worker_proc(coord_dir, request_id, ticker, risk_usd, result_queue):
    coord = DistributedRiskCoordinator(lock_dir=coord_dir, portfolio_equity=10000.0, max_aggregate_risk_pct=0.02)
    res = coord.reserve_risk_atomic(request_id, ticker, risk_usd)
    result_queue.put((request_id, res))

def test_multi_process_concurrent_atomic_risk_reservation(tmp_path):
    coord_dir = str(tmp_path / "lock_vault")
    coord = DistributedRiskCoordinator(lock_dir=coord_dir, portfolio_equity=10000.0, max_aggregate_risk_pct=0.02)
    coord.reset_state()

    # 4 independent OS processes requesting $60.00 each concurrently.
    # Total available budget is $200.00 (2% of $10,000).
    # Exactly 3 processes ($60 * 3 = $180) must be approved. The 4th ($180 + $60 = $240 > $200) MUST be rejected.
    processes = []
    q = multiprocessing.Queue()

    for i in range(4):
        p = multiprocessing.Process(
            target=worker_proc,
            args=(coord_dir, f"REQ-{i}", f"TICKER-{i}", 60.0, q)
        )
        processes.append(p)
        p.start()

    for p in processes:
        p.join()

    results = []
    while not q.empty():
        results.append(q.get())

    approved = [r for r in results if r[1]["approved"]]
    rejected = [r for r in results if not r[1]["approved"]]

    assert len(approved) == 3
    assert len(rejected) == 1

    total_allocated = sum(r[1]["allocated_risk_usd"] for r in approved)
    assert total_allocated == 180.0
    assert total_allocated <= 200.00

def test_multi_process_crash_recovery_ttl_expiration(tmp_path):
    coord_dir = str(tmp_path / "lock_vault_ttl")
    # TTL of 1 second for fast test
    coord = DistributedRiskCoordinator(lock_dir=coord_dir, portfolio_equity=10000.0, max_aggregate_risk_pct=0.02, reservation_ttl_seconds=1)
    coord.reset_state()

    # Simulate a crashed process that reserved $190.00
    res1 = coord.reserve_risk_atomic("CRASHED-JOB-1", "BTCUSDT", 190.0)
    assert res1["approved"] is True

    # Immediate second request fails (available = $10.00)
    res2 = coord.reserve_risk_atomic("JOB-2", "ETHUSDT", 50.0)
    assert res2["approved"] is False

    # Wait for TTL to expire (simulate worker death recovery)
    import time
    time.sleep(1.2)

    # New request should now succeed as orphaned reservation is auto-purged
    res3 = coord.reserve_risk_atomic("JOB-3", "SOLUSDT", 50.0)
    assert res3["approved"] is True
    assert res3["allocated_risk_usd"] == 50.0
