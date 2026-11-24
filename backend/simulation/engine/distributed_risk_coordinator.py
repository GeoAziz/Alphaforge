"""
AF-TS-002 Transactional Multi-Process Risk Reservation Coordinator.
Conforms strictly to DISC-TS-035 in AF-TS-002-PHASE4-SUPPLEMENTARY-VERIFICATION-DECISION-004.

Features:
1. Cross-process atomic risk reservation via POSIX file locking (fcntl.flock).
2. Prevents double-allocation across independent processes, workers, and containers.
3. Auto-expiring reservations to prevent deadlocks or orphaned allocations on worker crash.
4. Decimal-based aggregate portfolio risk enforcement (strict 2.0% ceiling).
"""

import os
import json
import time
import fcntl
from decimal import Decimal
from typing import Dict, Any, Optional

DEFAULT_LOCK_DIR = "/tmp/af_portfolio_risk_vault"

class DistributedRiskCoordinator:
    def __init__(
        self,
        lock_dir: str = DEFAULT_LOCK_DIR,
        portfolio_equity: float = 10000.0,
        max_aggregate_risk_pct: float = 0.02, # 2.0% ($200.00 on $10,000)
        reservation_ttl_seconds: int = 60      # Auto-expire orphaned reservations after 60s
    ):
        self.lock_dir = lock_dir
        os.makedirs(self.lock_dir, exist_ok=True)
        self.state_file = os.path.join(self.lock_dir, "portfolio_risk_state.json")
        self.lock_file = os.path.join(self.lock_dir, "portfolio_risk.lock")
        self.portfolio_equity = Decimal(str(portfolio_equity))
        self.max_aggregate_risk_pct = Decimal(str(max_aggregate_risk_pct))
        self.ttl = reservation_ttl_seconds

        # Initialize state if missing
        if not os.path.exists(self.state_file):
            self.reset_state()

    def reset_state(self):
        with open(self.lock_file, "w") as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
            try:
                state = {
                    "portfolio_equity": str(self.portfolio_equity),
                    "max_risk_pct": str(self.max_aggregate_risk_pct),
                    "active_reservations": {}
                }
                with open(self.state_file, "w") as sf:
                    json.dump(state, sf, indent=2)
            finally:
                fcntl.flock(lf, fcntl.LOCK_UN)

    def reserve_risk_atomic(
        self,
        request_id: str,
        ticker: str,
        requested_risk_usd: float,
        existing_positions_risk_usd: float = 0.0,
        pending_orders_risk_usd: float = 0.0
    ) -> Dict[str, Any]:
        """
        Atomically inspects and reserves risk across all independent processes.
        Returns: {"approved": bool, "allocated_risk_usd": float, "reason": str}
        """
        req_risk = Decimal(str(requested_risk_usd))
        ext_risk = Decimal(str(existing_positions_risk_usd))
        pnd_risk = Decimal(str(pending_orders_risk_usd))
        max_budget = self.portfolio_equity * self.max_aggregate_risk_pct

        with open(self.lock_file, "w") as lf:
            fcntl.flock(lf, fcntl.LOCK_EX)
            try:
                with open(self.state_file, "r") as sf:
                    state = json.load(sf)

                now = time.time()
                active = state.get("active_reservations", {})

                # Purge expired reservations (Worker failure recovery)
                valid_reservations = {}
                active_reserved_sum = Decimal("0.0")
                for rid, rdata in active.items():
                    if now - rdata["timestamp"] < self.ttl:
                        valid_reservations[rid] = rdata
                        active_reserved_sum += Decimal(str(rdata["risk_usd"]))

                # Check Idempotency
                if request_id in valid_reservations:
                    return {
                        "approved": False,
                        "allocated_risk_usd": 0.0,
                        "reason": "DUPLICATE_REQUEST_IDEMPOTENCY_BREACH"
                    }

                total_committed = ext_risk + pnd_risk + active_reserved_sum
                available_budget = max(Decimal("0.0"), max_budget - total_committed)

                if available_budget <= Decimal("0.0") or req_risk > available_budget:
                    state["active_reservations"] = valid_reservations
                    with open(self.state_file, "w") as sf:
                        json.dump(state, sf, indent=2)
                    return {
                        "approved": False,
                        "allocated_risk_usd": 0.0,
                        "available_budget_usd": float(available_budget),
                        "reason": f"PORTFOLIO_AGGREGATE_RISK_CAP_EXHAUSTED_{req_risk}_VS_{available_budget}"
                    }

                # Record atomic reservation
                valid_reservations[request_id] = {
                    "ticker": ticker,
                    "risk_usd": str(req_risk),
                    "timestamp": now,
                    "pid": os.getpid()
                }
                state["active_reservations"] = valid_reservations
                with open(self.state_file, "w") as sf:
                    json.dump(state, sf, indent=2)

                return {
                    "approved": True,
                    "allocated_risk_usd": float(req_risk),
                    "available_budget_usd": float(available_budget - req_risk),
                    "reason": "APPROVED"
                }
            finally:
                fcntl.flock(lf, fcntl.LOCK_UN)
