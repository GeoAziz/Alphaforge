"""
AF-TS-002 Integrated Signal Generator Engine (Requalified V4.2).
Conforms strictly to AF-TS-002-PHASE4-SIGNAL-GENERATION-REQUALIFICATION-001.

Remediations Addressed:
- DISC-TS-025: Full-Cost Position Risk Enforcement (entry fee, exit fee, expected slippage, quantity precision rounding down, total risk <= budget).
- DISC-TS-026: Kelly Criterion disabled by default / experimental; deterministic stop-distance sizing primary.
- DISC-TS-027: Extended Signal Contract with explicit confidence semantics (UNCHECKED_SCORE vs CALIBRATED_PROBABILITY), prediction horizon, idempotency keys, feature snapshots, versioning.
- DISC-TS-028: Point-in-time timestamp validation, stale data rejection (max candle age, max funding age).
- DISC-TS-030: Deterministic Risk Gateway enforcing price-ordering invariants, circuit breakers, AI explanation isolation, and duplicate rejection.
"""

import uuid
import math
import hashlib
from typing import Dict, List, Any, Optional

from utils.indicators import TechnicalIndicators

class RequalifiedSignalGenerator:
    def __init__(
        self,
        strategy_version: str = "AF-STRAT-V4.2",
        model_version: str = "AF-MODEL-PROV-001",
        feature_engine_version: str = "AF-FEAT-V2.0",
        config_version: str = "AF-CONF-V1.0",
        risk_per_trade_pct: float = 0.02,     # 2.0% Maximum Risk per Trade
        portfolio_equity: float = 10000.0,
        warmup_required_bars: int = 50,
        max_candle_age_seconds: int = 7200,   # Max 2 hours stale
        max_funding_age_seconds: int = 36000, # Max 10 hours stale (8h cycle + 2h grace)
        taker_fee_rate: float = 0.00075,      # 0.075% taker fee
        slippage_buffer_rate: float = 0.0005, # 5 bps expected slippage
        use_experimental_kelly: bool = False  # Deterministic stop-distance sizing is primary
    ):
        self.strategy_version = strategy_version
        self.model_version = model_version
        self.feature_engine_version = feature_engine_version
        self.config_version = config_version
        self.risk_per_trade = risk_per_trade_pct
        self.portfolio_equity = portfolio_equity
        self.warmup_bars = warmup_required_bars
        self.max_candle_age = max_candle_age_seconds
        self.max_funding_age = max_funding_age_seconds
        self.taker_fee = taker_fee_rate
        self.slippage_buffer = slippage_buffer_rate
        self.use_kelly = use_experimental_kelly

        self.processed_idempotency_keys = set()

    def generate_signal(
        self,
        ticker: str,
        market_type: str,
        current_bar: Dict[str, Any],
        history: List[Dict[str, Any]],
        system_time_utc: int,
        funding_snapshot: Optional[Dict[str, Any]] = None,
        sentiment_snapshot: Optional[Dict[str, Any]] = None,
        existing_exposure_cluster: Optional[str] = None,
        circuit_breaker_tripped: bool = False,
        ai_explanation: Optional[Dict[str, Any]] = None,
        instrument_precision: int = 4,
        min_notional_usd: float = 10.0
    ) -> Dict[str, Any]:
        """
        Generates a versioned, fully-costed, risk-adjusted trading signal.
        Strictly enforces all LONG/SHORT price invariants, stale data checks, and risk budgets.
        """
        decision_ts = current_bar.get("timestamp", 0)

        # Deterministic Idempotency Key (ticker + decision_ts + strategy_version)
        idempotency_raw = f"{ticker}:{decision_ts}:{self.strategy_version}"
        idempotency_key = hashlib.sha256(idempotency_raw.encode("utf-8")).hexdigest()[:16]
        signal_id = f"SIG-{idempotency_key.upper()}"

        # Base Signal Contract Payload (DISC-TS-027)
        signal = {
            "signal_id": signal_id,
            "idempotency_key": idempotency_key,
            "decision_timestamp": decision_ts,
            "ticker": ticker,
            "market_type": market_type,
            "direction": "NO_TRADE",
            "entry_methodology": "MARKET_OPEN_BAR_T_PLUS_1",
            "entry_price": 0.0,
            "stop_loss": 0.0,
            "take_profit": 0.0,
            "confidence_value": 0.0,
            "confidence_semantic_type": "UNCHECKED_MODEL_SCORE",  # Explicit distinction (DISC-TS-027)
            "prediction_horizon_bars": 24,
            "prediction_target_definition": "TRIPLE_BARRIER_TOUCH_2_ATR",
            "suggested_quantity": 0.0,
            "position_notional_usd": 0.0,
            "max_permitted_risk_usd": round(self.portfolio_equity * self.risk_per_trade, 4),
            "expected_transaction_costs_usd": 0.0,
            "expected_total_position_risk_usd": 0.0,
            "risk_reward_ratio": 0.0,
            "supporting_features": {},
            "feature_timestamps": {},
            "strategy_version": self.strategy_version,
            "model_version": self.model_version,
            "feature_engine_version": self.feature_engine_version,
            "config_version": self.config_version,
            "risk_filter_status": "PENDING",
            "rejection_reasons": [],
            "ai_explanation": None  # Isolated
        }

        # Gate 1: Duplicate / Idempotency Check (DISC-TS-030)
        if idempotency_key in self.processed_idempotency_keys:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("DUPLICATE_SIGNAL_IDEMPOTENCY_BREACH")
            return signal

        # Gate 2: Circuit Breaker Check (DISC-TS-030)
        if circuit_breaker_tripped:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("CIRCUIT_BREAKER_TRIPPED")
            return signal

        # Gate 3: Point-in-Time Data Integrity & Lookahead Protection (DISC-TS-028)
        if decision_ts > system_time_utc:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("FUTURE_TIMESTAMP_LOOKAHEAD_DETECTED")
            return signal

        candle_age = system_time_utc - decision_ts
        if candle_age > self.max_candle_age:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append(f"STALE_MARKET_DATA_AGE_{candle_age}S")
            return signal

        # Gate 4: Indicator Warm-up Enforcement (DISC-TS-028)
        if len(history) < self.warmup_bars:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append(f"INSUFFICIENT_WARMUP_{len(history)}_OF_{self.warmup_bars}")
            return signal

        # Gate 5: Funding Feature Integrity (DISC-TS-028)
        funding_rate = None
        funding_ts = None
        if funding_snapshot:
            funding_rate = funding_snapshot.get("rate")
            funding_ts = funding_snapshot.get("timestamp", 0)
            if funding_ts > system_time_utc:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("FUTURE_FUNDING_TIMESTAMP_DETECTED")
                return signal
            if (system_time_utc - funding_ts) > self.max_funding_age:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("STALE_FUNDING_DATA")
                return signal

        # Sentiment Feature Snapshot (Graceful None fallback)
        sentiment_score = None
        sentiment_ts = None
        if sentiment_snapshot:
            sentiment_score = sentiment_snapshot.get("score")
            sentiment_ts = sentiment_snapshot.get("timestamp", 0)
            if sentiment_ts > system_time_utc:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("FUTURE_SENTIMENT_TIMESTAMP_DETECTED")
                return signal

        # Point-in-Time Indicator Calculations (Strictly <= decision_ts)
        closes = [b["close"] for b in history]
        highs = [b["high"] for b in history]
        lows = [b["low"] for b in history]

        rsi = TechnicalIndicators.calculate_rsi(closes, 14)
        macd = TechnicalIndicators.calculate_macd(closes, 12, 26, 9)
        bb = TechnicalIndicators.calculate_bollinger_bands(closes, 20, 2.0)
        atr = TechnicalIndicators.calculate_atr(highs, lows, closes, 14) or (current_bar["high"] - current_bar["low"])

        signal["supporting_features"] = {
            "close": current_bar["close"],
            "rsi_14": round(rsi, 2) if rsi is not None else None,
            "macd_hist": round(macd["histogram"], 4) if macd else None,
            "bb_middle": round(bb["middle_band"], 2) if bb else None,
            "atr_14": round(atr, 4),
            "funding_rate": funding_rate,
            "sentiment_score": sentiment_score
        }
        signal["feature_timestamps"] = {
            "candle_close_ts": decision_ts,
            "funding_ts": funding_ts,
            "sentiment_ts": sentiment_ts,
            "calculation_ts": system_time_utc
        }

        if rsi is None or macd is None or bb is None or atr <= 0:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INDICATOR_COMPUTATION_FAILED")
            return signal

        entry_price = current_bar["close"]
        direction = "NO_TRADE"
        score = 0.50

        # Technical Direction Logic
        if rsi < 42.0 or (macd["histogram"] > 0 and entry_price <= bb["middle_band"]):
            direction = "LONG"
            stop_loss = round(entry_price - (1.8 * atr), 4)
            take_profit = round(entry_price + (3.0 * atr), 4)
            score = min(0.90, max(0.55, 0.50 + (50.0 - rsi) * 0.01 + (macd["histogram"] / entry_price) * 100))
        elif rsi > 65.0 or (macd["histogram"] < 0 and entry_price >= bb["middle_band"]):
            direction = "SHORT"
            stop_loss = round(entry_price + (1.8 * atr), 4)
            take_profit = round(entry_price - (3.0 * atr), 4)
            score = min(0.90, max(0.55, 0.50 + (rsi - 50.0) * 0.01 + abs(macd["histogram"] / entry_price) * 100))

        if direction == "NO_TRADE":
            signal["risk_filter_status"] = "NO_SIGNAL"
            return signal

        # Mandatory Invariant Verification (DISC-TS-030 & Section 3)
        if direction == "LONG" and not (stop_loss < entry_price < take_profit):
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INVALID_LONG_PRICE_ORDERING_INVARIANT")
            return signal
        if direction == "SHORT" and not (take_profit < entry_price < stop_loss):
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INVALID_SHORT_PRICE_ORDERING_INVARIANT")
            return signal

        # Full-Cost Risk Budget & Position Sizing Derivation (DISC-TS-025)
        # Risk per unit = Price Stop Distance + Entry Fee + Exit Stop Fee + Expected Slippage
        # Price Stop Distance:
        stop_dist_per_unit = abs(entry_price - stop_loss)
        # Entry Fee per unit = entry_price * taker_fee
        entry_fee_per_unit = entry_price * self.taker_fee
        # Exit Fee per unit at Stop = stop_loss * taker_fee
        exit_fee_per_unit = stop_loss * self.taker_fee
        # Expected Slippage per unit = (entry_price + stop_loss) * slippage_buffer
        slippage_per_unit = (entry_price + stop_loss) * self.slippage_buffer

        total_cost_per_unit = stop_dist_per_unit + entry_fee_per_unit + exit_fee_per_unit + slippage_per_unit

        max_risk_budget_usd = self.portfolio_equity * self.risk_per_trade  # e.g., $200.00
        raw_qty = max_risk_budget_usd / total_cost_per_unit

        # Precision rounding down: e.g. round down to instrument_precision decimals
        factor = 10 ** instrument_precision
        sized_qty = math.floor(raw_qty * factor) / factor

        notional_usd = round(sized_qty * entry_price, 4)

        # Recalculate Final Full-Cost Exposure after Rounding (DISC-TS-025)
        final_price_risk = sized_qty * stop_dist_per_unit
        final_fees = (sized_qty * entry_price * self.taker_fee) + (sized_qty * stop_loss * self.taker_fee)
        final_slippage = sized_qty * (entry_price + stop_loss) * self.slippage_buffer
        expected_total_risk_usd = round(final_price_risk + final_fees + final_slippage, 4)

        # Strict Assertion: Expected Total Risk MUST NOT exceed budget (DISC-TS-025)
        if expected_total_risk_usd > max_risk_budget_usd:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append(f"FULL_COST_RISK_EXCEEDS_BUDGET_{expected_total_risk_usd}_VS_{max_risk_budget_usd}")
            return signal

        # Minimum Notional Check
        if notional_usd < min_notional_usd or sized_qty <= 0:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INSUFFICIENT_POSITION_NOTIONAL")
            return signal

        # Correlation Cluster Gating (DISC-TS-025 & DISC-TS-030)
        if existing_exposure_cluster and existing_exposure_cluster == ticker:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("CORRELATION_CLUSTER_EXPOSURE_SATURATED")
            return signal

        # AI Explanation Isolation (DISC-TS-030)
        # AI descriptions are purely passive metadata and CANNOT alter price, qty, or status
        if ai_explanation:
            signal["ai_explanation"] = {
                "summary": str(ai_explanation.get("summary", "")),
                "rationale": str(ai_explanation.get("rationale", "")),
                "is_isolated": True
            }

        # Final Approved Signal Population
        signal["direction"] = direction
        signal["entry_price"] = entry_price
        signal["stop_loss"] = stop_loss
        signal["take_profit"] = take_profit
        signal["confidence_value"] = round(score, 4)
        signal["risk_reward_ratio"] = round(abs(take_profit - entry_price) / stop_dist_per_unit, 2)
        signal["suggested_quantity"] = sized_qty
        signal["position_notional_usd"] = notional_usd
        signal["expected_transaction_costs_usd"] = round(final_fees + final_slippage, 4)
        signal["expected_total_position_risk_usd"] = expected_total_risk_usd
        signal["risk_filter_status"] = "APPROVED"

        self.processed_idempotency_keys.add(idempotency_key)
        return signal
