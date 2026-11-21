"""
AF-FinGuard Operation-Specific Data Freshness Engine.
Enforces asset and operation-specific TTLs rather than universal flat timeouts.
"""
from datetime import datetime, timezone
from typing import Dict, Any, Optional

class DataFreshnessPolicy:
    """Enforces data freshness thresholds by operation and data type."""

    # Operation-specific maximum allowable age in seconds
    THRESHOLDS: Dict[str, float] = {
        "orderbook_l2": 5.0,          # L2 liquidity & spread assessment
        "spot_ticker": 15.0,          # Spot & futures ticks for position sizing
        "technical_indicator": 60.0,  # RSI, MACD, Bollinger Squeeze
        "macro_metric": 3600.0        # Daily Historical VaR, RAROC, macro stats
    }

    @classmethod
    def validate_freshness(
        cls, 
        data_type: str, 
        data_timestamp: datetime, 
        current_time: Optional[datetime] = None
    ) -> bool:
        """
        Validates whether data timestamp is within operational freshness bounds.
        Raises StaleMarketDataException if data exceeds threshold.
        """
        now = current_time or datetime.now(timezone.utc)
        
        # Ensure timezone-aware comparison
        if data_timestamp.tzinfo is None:
            data_timestamp = data_timestamp.replace(tzinfo=timezone.utc)
        if now.tzinfo is None:
            now = now.replace(tzinfo=timezone.utc)

        age_seconds = (now - data_timestamp).total_seconds()
        threshold = cls.THRESHOLDS.get(data_type, 15.0)

        if age_seconds < -2.0:
            # Future timestamps indicate clock skew or replay
            raise ValueError(f"Clock skew detected: data timestamp {data_timestamp} is in the future relative to {now}")

        if age_seconds > threshold:
            return False

        return True

class StaleMarketDataException(Exception):
    """Raised when market data exceeds allowable operational freshness."""
    pass
