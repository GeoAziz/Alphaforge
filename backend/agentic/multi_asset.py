"""
AF-AG-001G: Multi-Asset Research Foundation.

Asset-agnostic core with market-specific adapters, trading calendar abstractions,
and feature applicability metadata for Crypto, Equities, FX, and Commodities.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Dict, Set

from .contracts import AssetClass, CanonicalInstrument


@dataclass(frozen=True)
class AssetClassProfile:
    asset_class: AssetClass
    trading_calendar: str  # "24/7", "NYSE", "FX_24_5", "CME_FUTURES"
    applicable_features: Set[str]
    supports_funding_rate: bool


ASSET_PROFILES: Dict[AssetClass, AssetClassProfile] = {
    AssetClass.CRYPTO: AssetClassProfile(
        asset_class=AssetClass.CRYPTO,
        trading_calendar="24/7",
        applicable_features={"momentum_score", "volatility", "funding_rate", "open_interest"},
        supports_funding_rate=True,
    ),
    AssetClass.EQUITIES: AssetClassProfile(
        asset_class=AssetClass.EQUITIES,
        trading_calendar="NYSE",
        applicable_features={"momentum_score", "volatility", "volume_profile", "earnings_catalyst"},
        supports_funding_rate=False,
    ),
    AssetClass.FX: AssetClassProfile(
        asset_class=AssetClass.FX,
        trading_calendar="FX_24_5",
        applicable_features={"momentum_score", "volatility", "rate_differential"},
        supports_funding_rate=False,
    ),
    AssetClass.COMMODITIES: AssetClassProfile(
        asset_class=AssetClass.COMMODITIES,
        trading_calendar="CME_FUTURES",
        applicable_features={"momentum_score", "volatility", "term_structure", "inventory_report"},
        supports_funding_rate=False,
    ),
}


def is_market_open(instrument: CanonicalInstrument, dt: datetime) -> bool:
    profile = ASSET_PROFILES[instrument.asset_class]
    if profile.trading_calendar == "24/7":
        return True
    if profile.trading_calendar == "FX_24_5":
        return dt.weekday() < 5
    # Equities / Commodities: simplified weekday check for research calendar abstraction
    return dt.weekday() < 5


def validate_feature_applicability(instrument: CanonicalInstrument, feature_name: str) -> bool:
    return feature_name in ASSET_PROFILES[instrument.asset_class].applicable_features
