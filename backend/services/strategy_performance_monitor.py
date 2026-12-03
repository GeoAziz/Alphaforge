"""
Strategy Performance Monitor Service
Monitors live/paper strategy performance for marketplace delisting and risk triggers
(Sharpe degradation, drawdown breach, win-rate collapse) with data-sufficiency gates,
non-overlapping consecutive-breach escalation, and idempotent evaluation keys.
"""

import logging
from dataclasses import dataclass, asdict
from datetime import datetime, timezone
from enum import Enum
from typing import Any, Dict, List, Optional, Set, Tuple

logger = logging.getLogger(__name__)


class MonitorHealthStatus(str, Enum):
    HEALTHY = "HEALTHY"
    WARNING = "WARNING"
    SUSPENDED = "SUSPENDED"
    INSUFFICIENT_DATA = "INSUFFICIENT_DATA"


@dataclass
class MonitorThresholds:
    min_sharpe_ratio: float = 0.5
    warning_sharpe_ratio: float = 1.0
    max_drawdown_pct: float = 25.0
    warning_drawdown_pct: float = 15.0
    min_win_rate: float = 0.35
    min_sample_size: int = 30
    min_observation_days: int = 14


@dataclass
class StrategyMonitorReport:
    strategy_id: str
    status: MonitorHealthStatus
    triggers: List[str]
    warnings: List[str]
    recommended_action: str
    consecutive_breach_count: int
    idempotency_key: str
    evaluated_at: str

    def to_dict(self) -> Dict[str, Any]:
        data = asdict(self)
        data["status"] = self.status.value
        return data


class StrategyPerformanceMonitor:
    """Evaluates strategy metrics against marketplace health and escalation thresholds."""

    def __init__(self, thresholds: Optional[MonitorThresholds] = None):
        self.thresholds = thresholds or MonitorThresholds()
        self._breach_counts: Dict[str, int] = {}
        self._evaluated_keys: Set[Tuple[str, str]] = set()
        self._reports: Dict[Tuple[str, str], StrategyMonitorReport] = {}

    def evaluate_strategy(
        self,
        strategy_id: str,
        metrics: Dict[str, Any],
        config_version_id: Optional[str] = None,
        evaluation_window_end: Optional[str] = None,
    ) -> StrategyMonitorReport:
        """Evaluate a strategy's performance metrics with sufficiency and idempotency."""
        version_key = config_version_id or strategy_id
        window_key = evaluation_window_end or datetime.now(timezone.utc).strftime("%Y-%m-%d")
        idem_tuple = (version_key, window_key)
        idem_str = f"{version_key}:{window_key}"

        if idem_tuple in self._evaluated_keys:
            return self._reports[idem_tuple]

        triggers: List[str] = []
        warnings: List[str] = []

        sample_size = int(metrics.get("sample_size", self.thresholds.min_sample_size))
        observation_days = int(metrics.get("observation_days", self.thresholds.min_observation_days))
        sharpe_raw = metrics.get("sharpe_ratio", 0.0)

        if (
            sample_size < self.thresholds.min_sample_size
            or observation_days < self.thresholds.min_observation_days
            or sharpe_raw is None
        ):
            report = StrategyMonitorReport(
                strategy_id=strategy_id,
                status=MonitorHealthStatus.INSUFFICIENT_DATA,
                triggers=[],
                warnings=["Insufficient sample size, observation window, or undefined Sharpe"],
                recommended_action="NONE",
                consecutive_breach_count=self._breach_counts.get(strategy_id, 0),
                idempotency_key=idem_str,
                evaluated_at=datetime.now(timezone.utc).isoformat(),
            )
            self._evaluated_keys.add(idem_tuple)
            self._reports[idem_tuple] = report
            return report

        sharpe = float(sharpe_raw)
        drawdown = float(metrics.get("max_drawdown_pct", metrics.get("max_drawdown", 0.0)))
        win_rate = float(metrics.get("win_rate", 0.0))

        if sharpe < self.thresholds.min_sharpe_ratio:
            triggers.append(
                f"Sharpe ratio {sharpe:.2f} below floor {self.thresholds.min_sharpe_ratio:.2f}"
            )
        elif sharpe < self.thresholds.warning_sharpe_ratio:
            warnings.append(
                f"Sharpe ratio {sharpe:.2f} below warning threshold {self.thresholds.warning_sharpe_ratio:.2f}"
            )

        if drawdown > self.thresholds.max_drawdown_pct:
            triggers.append(
                f"Max drawdown {drawdown:.1f}% breached limit {self.thresholds.max_drawdown_pct:.1f}%"
            )
        elif drawdown > self.thresholds.warning_drawdown_pct:
            warnings.append(
                f"Max drawdown {drawdown:.1f}% above warning threshold {self.thresholds.warning_drawdown_pct:.1f}%"
            )

        if win_rate > 0 and win_rate < self.thresholds.min_win_rate:
            warnings.append(
                f"Win rate {win_rate:.1%} below minimum target {self.thresholds.min_win_rate:.1%}"
            )

        prev_breaches = self._breach_counts.get(strategy_id, 0)
        if triggers or warnings:
            new_breaches = prev_breaches + 1
            self._breach_counts[strategy_id] = new_breaches
            if new_breaches >= 2 and triggers:
                status = MonitorHealthStatus.SUSPENDED
                action = "SUSPEND_AND_REVIEW"
            else:
                status = MonitorHealthStatus.WARNING
                action = "MONITOR_CLOSELY"
        else:
            self._breach_counts[strategy_id] = 0
            status = MonitorHealthStatus.HEALTHY
            action = "NONE"

        report = StrategyMonitorReport(
            strategy_id=strategy_id,
            status=status,
            triggers=triggers,
            warnings=warnings,
            recommended_action=action,
            consecutive_breach_count=self._breach_counts.get(strategy_id, 0),
            idempotency_key=idem_str,
            evaluated_at=datetime.now(timezone.utc).isoformat(),
        )
        self._evaluated_keys.add(idem_tuple)
        self._reports[idem_tuple] = report
        self._persist_snapshot_and_outbox(report, version_key, window_key, sample_size, metrics)
        return report

    def _persist_snapshot_and_outbox(
        self,
        report: StrategyMonitorReport,
        config_version_id: str,
        evaluation_window_end: str,
        sample_size: int,
        metrics: Dict[str, Any],
    ) -> None:
        """Persist performance snapshot and outbox event to Supabase when live DB is active."""
        try:
            import uuid
            from database.db import Database
            db = Database()
            if db.is_mock_mode or getattr(db, "supabase", None) is None:
                return
            db.supabase.table("performance_snapshots").upsert({
                "config_version_id": config_version_id,
                "evaluation_window_end": evaluation_window_end,
                "source_type": "MONITOR_EVALUATION",
                "sample_size": sample_size,
                "metrics": metrics,
                "health_status": report.status.value,
            }).execute()
            event_id = str(uuid.uuid4())
            db.supabase.table("outbox_events").insert({
                "event_id": event_id,
                "aggregate_id": report.strategy_id,
                "event_type": f"STRATEGY_HEALTH_{report.status.value}",
                "payload": report.to_dict(),
            }).execute()
            db.supabase.table("outbox_delivery_state").insert({
                "event_id": event_id,
                "status": "PENDING",
            }).execute()
        except Exception as exc:
            logger.warning("Monitor snapshot DB persistence skipped/failed: %s", exc)
