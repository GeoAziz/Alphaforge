"""
AlphaForge Institutional Intelligence Platform
Synthetic Market Data Contracts & Provenance Schema (AF-DATA-001)
Directive Reference: AF-DATA-001-SYNTHETIC-PIPELINE-IMPLEMENTATION-002

Mandatory Discrepancy Closures:
- DISC-DATA-009: Strict date-only semantics ('YYYY-MM-DD'). No fabricated 00:00:00 UTC assumption.
- DISC-DATA-010: Linear co-movement vs. independence distinction.
- DISC-DATA-011 & DISC-DATA-016: Synthetic weekend gold observations with explicit 252-day reporting assumption.
- DISC-DATA-012: Documented legal license (CC0: Public Domain) independent of engineering suitability.
- DISC-DATA-013: Explicit Daily Synthetic Feature Contract rejecting hourly/OHLCV signal-engine mapping.
- DISC-DATA-017: Pre-launch observation controls and downstream rejection guardrails.
"""

from dataclasses import dataclass, field
from datetime import date
from typing import Dict, List, Optional, Any
from enum import Enum


class ProvenanceClassification(str, Enum):
    AUTHENTIC_EXCHANGE = "AUTHENTIC_EXCHANGE"
    SYNTHETIC_SIMULATED_KAGGLE = "SYNTHETIC_SIMULATED_KAGGLE"
    SYNTHETIC_INTERPOLATED = "SYNTHETIC_INTERPOLATED"


class TimestampSemantics(str, Enum):
    DATE_ONLY = "DATE_ONLY"
    SESSION_CLOSE_ASSUMED = "SESSION_CLOSE_ASSUMED"
    EXCHANGE_OBSERVED_TIMESTAMP = "EXCHANGE_OBSERVED_TIMESTAMP"


@dataclass(frozen=True)
class DatasetProvenanceRecord:
    dataset_id: str = "muhamedumarjamil/crypto-and-gold-prices-dataset-20152025"
    source_name: str = "Kaggle Crypto and Gold Prices Dataset (2015-2025)"
    source_url: str = "https://www.kaggle.com/datasets/muhamedumarjamil/crypto-and-gold-prices-dataset-20152025"
    source_file_sha256: str = "22a1548135f40cdc89a08e22d0ee14330253e00f8f6868ddc401548834ef990d"
    provenance_type: ProvenanceClassification = ProvenanceClassification.SYNTHETIC_SIMULATED_KAGGLE
    license_type: str = "CC0: Public Domain"
    feature_version: str = "1.1.0-synthetic-daily"
    transformation_version: str = "1.1.0"
    is_synthetic: bool = True
    anachronistic_listing_notice: bool = True


# Canonical asset mapping from raw wide columns to AlphaForge standard ticker symbols
RAW_COLUMN_TO_ASSET_MAP: Dict[str, str] = {
    "Bitcoin (USD)": "BTC",
    "Ethereum (USD)": "ETH",
    "Gold (USD per oz)": "XAU",
    "Cardano (ADA)": "ADA",
    "Binance Coin (BNB)": "BNB",
    "Ripple (XRP)": "XRP",
    "Dogecoin (DOGE)": "DOGE",
    "Solana (SOL)": "SOL",
}

# DISC-DATA-017: Historical real launch dates for audit flagging and pre-launch isolation
REAL_WORLD_LAUNCH_DATES: Dict[str, str] = {
    "BTC": "2009-01-03",
    "ETH": "2015-07-30",
    "XAU": "1900-01-01",
    "ADA": "2017-09-29",
    "BNB": "2017-07-25",
    "XRP": "2013-01-01",
    "DOGE": "2013-12-06",
    "SOL": "2020-03-16",
}


# DISC-DATA-013 & DISC-DATA-015: Complete 16-Feature Daily Synthetic Feature Contract
DAILY_SYNTHETIC_FEATURE_REGISTRY: Dict[str, Dict[str, Any]] = {
    # 1. Returns
    "ret_daily_pct": {
        "domain": "Returns",
        "definition": "1-day arithmetic return: (Close[t] - Close[t-1]) / Close[t-1]",
        "lookback_bars": 1,
        "min_observations": 2,
        "units": "ratio",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "log_ret_daily": {
        "domain": "Returns",
        "definition": "1-day logarithmic return: ln(Close[t] / Close[t-1])",
        "lookback_bars": 1,
        "min_observations": 2,
        "units": "ratio",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    # 2. Moving Averages
    "sma_20": {
        "domain": "Trend",
        "definition": "20-day Simple Moving Average of daily close",
        "lookback_bars": 20,
        "min_observations": 20,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "sma_50": {
        "domain": "Trend",
        "definition": "50-day Simple Moving Average of daily close",
        "lookback_bars": 50,
        "min_observations": 50,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "ema_12": {
        "domain": "Trend",
        "definition": "12-day Exponential Moving Average of daily close (alpha=2/13)",
        "lookback_bars": 12,
        "min_observations": 12,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "ema_26": {
        "domain": "Trend",
        "definition": "26-day Exponential Moving Average of daily close (alpha=2/27)",
        "lookback_bars": 26,
        "min_observations": 26,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    # 3. Momentum
    "rsi_14_close": {
        "domain": "Momentum",
        "definition": "14-day Wilder's RSI computed strictly on close-to-close changes",
        "lookback_bars": 14,
        "min_observations": 15,
        "units": "index (0-100)",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "macd_line": {
        "domain": "Momentum",
        "definition": "MACD Line: EMA(12) - EMA(26)",
        "lookback_bars": 26,
        "min_observations": 26,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "macd_signal_9": {
        "domain": "Momentum",
        "definition": "9-day EMA of MACD Line (alpha=2/10)",
        "lookback_bars": 35,
        "min_observations": 35,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "macd_histogram": {
        "domain": "Momentum",
        "definition": "MACD Line - MACD Signal",
        "lookback_bars": 35,
        "min_observations": 35,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    # 4. Volatility & Dispersion
    "hist_vol_20": {
        "domain": "Volatility",
        "definition": "20-day sample standard deviation of daily log returns (ddof=1)",
        "lookback_bars": 20,
        "min_observations": 21,
        "units": "daily standard deviation",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "hist_vol_20_annualized": {
        "domain": "Volatility",
        "definition": "20-day annualized volatility (DISC-DATA-016: synthetic reporting convention sqrt(365) for crypto, sqrt(252) for gold)",
        "lookback_bars": 20,
        "min_observations": 21,
        "units": "annualized ratio",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "bb_mid_20": {
        "domain": "Volatility",
        "definition": "20-day SMA close (Bollinger Middle Band)",
        "lookback_bars": 20,
        "min_observations": 20,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "bb_upper_20_2": {
        "domain": "Volatility",
        "definition": "20-day SMA + 2 * 20-day Close Sample StdDev",
        "lookback_bars": 20,
        "min_observations": 20,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "bb_lower_20_2": {
        "domain": "Volatility",
        "definition": "20-day SMA - 2 * 20-day Close Sample StdDev",
        "lookback_bars": 20,
        "min_observations": 20,
        "units": "USD",
        "is_causal": True,
        "input_fields": ["close_usd"]
    },
    "drawdown_pct": {
        "domain": "Risk",
        "definition": "Running percentage drawdown from cumulative historical maximum close: (Close[t] - max_close) / max_close",
        "lookback_bars": 0,
        "min_observations": 1,
        "units": "ratio (<= 0)",
        "is_causal": True,
        "input_fields": ["close_usd"]
    }
}

# Explicit list of unavailable and strictly prohibited features
PROHIBITED_FEATURE_FIELDS = [
    "open",
    "high",
    "low",
    "volume",
    "quote_volume",
    "trades_count",
    "taker_buy_volume",
    "taker_sell_volume",
    "funding_rate_cur",
    "funding_acc_24h",
    "funding_zscore_72",
    "funding_pressure_24h",
    "open_interest",
    "orderbook_depth",
    "atr_14",
    "atr_ratio_14",
    "parkinson_vol_24",
    "obv_slope_12",
    "close_location_value"
]
