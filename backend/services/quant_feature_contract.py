"""
AlphaForge Canonical Quantitative Feature Contract (QP-02).
Versioned manifest and point-in-time eligibility rules shared between
simulation (feature_pipeline.py) and live signal generation (signals.py).
"""

from typing import Dict, Any, Set

FEATURE_CONTRACT_VERSION = "AF-QFC-V1.0"
FUNDING_PUBLICATION_DELAY_SECONDS = 300  # DISC-TS3-018: 5-minute settlement publication delay

LIVE_CONSUMED_FEATURES: Set[str] = {
    "rsi_14",
    "macd_hist",
    "funding_rate_cur",
    "adx_14",
    "ema_ratio_12_26",
    "vol_zscore_24",
}


def is_funding_publication_eligible(
    t_settle_sec: float,
    t_decision_sec: float,
    pub_delay_sec: int = FUNDING_PUBLICATION_DELAY_SECONDS,
) -> bool:
    """
    DISC-TS3-018 point-in-time publication eligibility:
    A settlement event at t_settle_sec is eligible at t_decision_sec iff
    t_settle_sec <= t_decision_sec AND t_settle_sec + pub_delay_sec <= t_decision_sec.
    """
    return (t_settle_sec <= t_decision_sec) and ((t_settle_sec + pub_delay_sec) <= t_decision_sec)


def build_feature_manifest(feature_registry: Dict[str, Dict[str, Any]]) -> Dict[str, Dict[str, Any]]:
    """Builds the versioned 32-feature manifest with live consumption & validation metadata."""
    manifest: Dict[str, Dict[str, Any]] = {}
    for name, meta in feature_registry.items():
        domain = meta["domain"]
        is_funding = domain == "Perpetuals / Funding"
        manifest[name] = {
            "name": name,
            "domain": domain,
            "definition": meta["definition"],
            "window": meta["window"],
            "data_source": "perpetual_funding_feed" if is_funding else "ohlcv_market_feed",
            "timestamp_semantics": (
                f"t_settle + {FUNDING_PUBLICATION_DELAY_SECONDS}s <= t_decision (DISC-TS3-018)"
                if is_funding
                else "bar_close <= t_decision"
            ),
            "missing_behavior": "zero_penalty_logged" if is_funding else "reject_insufficient_data_if_required",
            "validation_rules": (
                "0.0 <= value <= 100.0, finite" if name == "rsi_14" else "finite float"
            ),
            "consumed_by_live": name in LIVE_CONSUMED_FEATURES,
        }
    return manifest
