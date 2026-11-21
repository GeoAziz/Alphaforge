"""
AF-FinGuard Multi-Tier Failure Isolation Circuit Breaker.
Separates:
1. Request-Level Assertion Failures (individual rejection)
2. Model-Health Failures (repeated hallucinations/format collapses)
3. Data-Source / Upstream Latency Failures (provider outages)
4. Security & Governance Incidents (immediate trip to lockdown)
"""
import time
from enum import Enum
from typing import Optional, Dict, Any, List

class SystemOutputState(Enum):
    CERTIFIED_MODEL_EXPLANATION = "CERTIFIED_MODEL_EXPLANATION"
    DETERMINISTIC_VERIFIED_FALLBACK = "DETERMINISTIC_VERIFIED_FALLBACK"
    CONTROLLED_UNAVAILABLE_RESPONSE = "CONTROLLED_UNAVAILABLE_RESPONSE"
    SECURITY_LOCKDOWN = "SECURITY_LOCKDOWN"

class FailureCategory(Enum):
    REQUEST_ASSERTION = "REQUEST_ASSERTION"   # Isolated calculation error on single claim
    MODEL_HEALTH = "MODEL_HEALTH"             # Repeated hallucinations, invalid syntax
    DATA_SOURCE = "DATA_SOURCE"               # Stale feeds, quant API timeout
    SECURITY_INCIDENT = "SECURITY_INCIDENT"   # Taint injection, unauthorized privilege escalation

class CircuitBreaker:
    """Multi-tier circuit breaker with failure categorization and hysteresis cooldown."""

    def __init__(
        self,
        model_failure_threshold: int = 3,
        data_source_failure_threshold: int = 3,
        cooldown_seconds: float = 120.0
    ):
        self.model_failure_threshold = model_failure_threshold
        self.data_source_failure_threshold = data_source_failure_threshold
        self.cooldown_seconds = cooldown_seconds
        
        self.model_failure_timestamps: List[float] = []
        self.data_source_failure_timestamps: List[float] = []
        self.tripped_at: Optional[float] = None
        self.state: SystemOutputState = SystemOutputState.CERTIFIED_MODEL_EXPLANATION

    def record_failure(
        self,
        category: FailureCategory = FailureCategory.MODEL_HEALTH,
        current_time: Optional[float] = None
    ) -> SystemOutputState:
        """
        Records a classified failure and updates circuit breaker state according to isolation rules.
        """
        now = current_time or time.time()

        # 1. Security incidents trip IMMEDIATELY to lockdown
        if category == FailureCategory.SECURITY_INCIDENT:
            self.tripped_at = now
            self.state = SystemOutputState.SECURITY_LOCKDOWN
            return self.state

        # 2. Request assertion failures are isolated to the single response (no global trip)
        if category == FailureCategory.REQUEST_ASSERTION:
            return self.state

        # 3. Model Health Failures (rolling 60s window)
        if category == FailureCategory.MODEL_HEALTH:
            self.model_failure_timestamps.append(now)
            self.model_failure_timestamps = [t for t in self.model_failure_timestamps if now - t <= 60.0]
            if len(self.model_failure_timestamps) >= self.model_failure_threshold:
                self.tripped_at = now
                self.state = SystemOutputState.DETERMINISTIC_VERIFIED_FALLBACK

        # 4. Data Source / Upstream Failures (rolling 60s window)
        elif category == FailureCategory.DATA_SOURCE:
            self.data_source_failure_timestamps.append(now)
            self.data_source_failure_timestamps = [t for t in self.data_source_failure_timestamps if now - t <= 60.0]
            if len(self.data_source_failure_timestamps) >= self.data_source_failure_threshold:
                self.tripped_at = now
                self.state = SystemOutputState.CONTROLLED_UNAVAILABLE_RESPONSE

        return self.state

    def record_success(self, current_time: Optional[float] = None) -> SystemOutputState:
        """Records a successful verification, evaluating cooldown recovery."""
        now = current_time or time.time()
        
        if self.tripped_at is not None:
            # Security lockdown requires manual admin reset; does not auto-recover on time
            if self.state == SystemOutputState.SECURITY_LOCKDOWN:
                return self.state

            if now - self.tripped_at >= self.cooldown_seconds:
                # Cooldown passed; reset to normal
                self.tripped_at = None
                self.model_failure_timestamps.clear()
                self.data_source_failure_timestamps.clear()
                self.state = SystemOutputState.CERTIFIED_MODEL_EXPLANATION
        else:
            self.state = SystemOutputState.CERTIFIED_MODEL_EXPLANATION

        return self.state

    def reset_security_lockdown(self) -> None:
        """Manual administrative intervention to reset security lockdown."""
        self.tripped_at = None
        self.model_failure_timestamps.clear()
        self.data_source_failure_timestamps.clear()
        self.state = SystemOutputState.CERTIFIED_MODEL_EXPLANATION

    def evaluate_state(self, current_time: Optional[float] = None) -> SystemOutputState:
        """Evaluates current system state without modifying failure counts."""
        now = current_time or time.time()
        if self.state == SystemOutputState.SECURITY_LOCKDOWN:
            return self.state

        if self.tripped_at is not None:
            if now - self.tripped_at < self.cooldown_seconds:
                return self.state
            else:
                return SystemOutputState.CERTIFIED_MODEL_EXPLANATION
        return self.state
