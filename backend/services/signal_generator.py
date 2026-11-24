"""
AF-TS-002 Authoritative Signal Generator Engine (V4.5 - Supplementary Hardened).
Conforms strictly to AF-TS-002-PHASE4-FINAL-SIGNAL-ENGINE-QUALIFICATION-DECISION-003.

Key Capabilities:
1. Thread-safe atomic risk reservation with threading.Lock (DISC-TS-035).
   Atomically verifies and reserves risk against the 2.0% aggregate ceiling across concurrent threads.
2. Dynamic settlement-aware funding event counter based on decision timestamp and 24h holding horizon (DISC-TS-036).
   Calculates the exact number of 8h settlement boundaries (00:00, 08:00, 16:00 UTC) encountered.
   Clamps funding credits to zero (credits NEVER expand risk budgets).
3. Decimal-based precision-safe arithmetic for quantity rounding down and post-rounding risk constraints.
4. Separate event-time vs publication-time metadata and staleness enforcement (DISC-TS-038).
"""

from decimal import Decimal, ROUND_DOWN
import math
import hashlib
import threading
from typing import Dict, List, Any, Optional

from utils.indicators import TechnicalIndicators

class AuthoritativeSignalGenerator:
    """
    Authoritative, deterministic, rule-based signal generator engine.
    Enforces atomic thread-safe risk reservation, settlement-aware funding accounting,
    and a non-negotiable 2.0% aggregate portfolio risk ceiling.
    """
    def __init__(
        self,
        strategy_version: str = "AF-STRAT-V4.5-DETERMINISTIC",
        model_participation_status: str = "NOT_CONNECTED",
        feature_engine_version: str = "AF-FEAT-V2.3",
        config_version: str = "AF-CONF-V1.3",
        max_aggregate_portfolio_risk_pct: float = 0.02, # Non-negotiable 2.0% ceiling
        warmup_required_bars: int = 50,
        max_candle_publication_delay_seconds: int = 300,
        max_funding_publication_delay_seconds: int = 600,
        taker_fee_rate: float = 0.00075,
        slippage_buffer_rate: float = 0.0005,
        gap_risk_buffer_rate: float = 0.0010,
        assumed_holding_horizon_bars: int = 24
    ):
        self.strategy_version = strategy_version
        self.model_participation_status = model_participation_status
        self.feature_engine_version = feature_engine_version
        self.config_version = config_version
        self.max_portfolio_risk_pct = max_aggregate_portfolio_risk_pct
        self.warmup_bars = warmup_required_bars
        self.max_candle_delay = max_candle_publication_delay_seconds
        self.max_funding_delay = max_funding_publication_delay_seconds
        self.taker_fee = Decimal(str(taker_fee_rate))
        self.slippage_buffer = Decimal(str(slippage_buffer_rate))
        self.gap_risk_buffer = Decimal(str(gap_risk_buffer_rate))
        self.horizon_bars = assumed_holding_horizon_bars

        self.processed_idempotency_keys = set()
        self._lock = threading.Lock()
        self.reserved_concurrent_risk_usd = Decimal("0.0")

    def reset_concurrent_reservations(self):
        """Resets in-memory concurrent risk reservations."""
        with self._lock:
            self.reserved_concurrent_risk_usd = Decimal("0.0")

    def _count_funding_settlements(self, start_ts: int, horizon_hours: int = 24) -> int:
        """
        Calculates the exact number of 8-hour funding settlement events (00:00, 08:00, 16:00 UTC)
        that will occur in the interval (start_ts, start_ts + horizon_hours * 3600].
        Settlements occur at timestamps where ts % 28800 == 0.
        """
        end_ts = start_ts + (horizon_hours * 3600)
        # The first settlement occurs at the smallest multiple of 28800 that is > start_ts
        first_settlement = ((start_ts // 28800) + 1) * 28800
        if first_settlement > end_ts:
            return 0
        # The last settlement is the largest multiple of 28800 that is <= end_ts
        last_settlement = (end_ts // 28800) * 28800
        return int((last_settlement - first_settlement) // 28800) + 1

    def generate_signal(
        self,
        ticker: str,
        market_type: str,
        current_bar: Dict[str, Any],
        history: List[Dict[str, Any]],
        system_time_utc: int,
        portfolio_equity: float,
        existing_portfolio_risk_usd: float = 0.0,
        pending_orders_risk_usd: float = 0.0,
        funding_snapshot: Optional[Dict[str, Any]] = None,
        sentiment_snapshot: Optional[Dict[str, Any]] = None,
        existing_exposure_cluster: Optional[str] = None,
        circuit_breaker_tripped: bool = False,
        ai_explanation: Optional[Dict[str, Any]] = None,
        instrument_precision: int = 4,
        min_notional_usd: float = 10.0
    ) -> Dict[str, Any]:
        decision_ts = current_bar.get("timestamp", 0)

        # Idempotency Key
        idempotency_raw = f"{ticker}:{decision_ts}:{self.strategy_version}"
        idempotency_key = hashlib.sha256(idempotency_raw.encode("utf-8")).hexdigest()[:16]
        signal_id = f"SIG-{idempotency_key.upper()}"

        d_equity = Decimal(str(portfolio_equity))
        d_max_risk_pct = Decimal(str(self.max_portfolio_risk_pct))
        d_total_portfolio_budget = d_equity * d_max_risk_pct  # $200.00 on $10,000 equity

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
            "confidence_semantic_type": "UNCHECKED_STRATEGY_SCORE",
            "confidence_provenance": "DETERMINISTIC_INDICATOR_HEURISTIC",
            "model_participation_status": self.model_participation_status,
            "prediction_horizon_bars": self.horizon_bars,
            "prediction_target_definition": "TRIPLE_BARRIER_TOUCH_2_ATR",
            "suggested_quantity": 0.0,
            "position_notional_usd": 0.0,
            "max_permitted_trade_risk_usd": 0.0,
            "aggregate_portfolio_risk_limit_usd": float(round(d_total_portfolio_budget, 4)),
            "allocated_portfolio_risk_usd": 0.0,
            "expected_transaction_costs_usd": 0.0,
            "expected_total_position_risk_usd": 0.0,
            "risk_reward_ratio": 0.0,
            "supporting_features": {},
            "feature_timestamps": {},
            "strategy_version": self.strategy_version,
            "feature_engine_version": self.feature_engine_version,
            "config_version": self.config_version,
            "risk_filter_status": "PENDING",
            "rejection_reasons": [],
            "ai_explanation": None
        }

        # Gate 1: Circuit Breaker Check
        if circuit_breaker_tripped:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("CIRCUIT_BREAKER_TRIPPED")
            return signal

        # Gate 2: Idempotency Check
        with self._lock:
            if idempotency_key in self.processed_idempotency_keys:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("DUPLICATE_SIGNAL_IDEMPOTENCY_BREACH")
                return signal

        # Gate 3: Point-in-Time Availability & Staleness Checks (DISC-TS-038)
        if decision_ts > system_time_utc:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("FUTURE_TIMESTAMP_LOOKAHEAD_DETECTED")
            return signal

        candle_age = system_time_utc - decision_ts
        if candle_age > 7200:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append(f"STALE_MARKET_DATA_AGE_{candle_age}S")
            return signal

        # Gate 4: Warmup Requirements
        if len(history) < self.warmup_bars:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append(f"INSUFFICIENT_WARMUP_{len(history)}_OF_{self.warmup_bars}")
            return signal

        # Gate 5: Funding Availability & Directional Reserve (DISC-TS-036 & DISC-TS-038)
        funding_rate = None
        funding_ts = None
        funding_available_ts = None
        if funding_snapshot:
            funding_rate = funding_snapshot.get("rate")
            funding_ts = funding_snapshot.get("timestamp", 0)
            funding_available_ts = funding_snapshot.get("available_timestamp", funding_ts)
            
            if funding_available_ts > system_time_utc:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("FUTURE_FUNDING_TIMESTAMP_DETECTED")
                return signal
            if (system_time_utc - funding_ts) > 36000:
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

        # Technical Indicators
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
            "candle_available_ts": decision_ts,
            "funding_settle_ts": funding_ts,
            "funding_available_ts": funding_available_ts,
            "sentiment_ts": sentiment_ts,
            "calculation_ts": system_time_utc
        }

        if rsi is None or macd is None or bb is None or atr <= 0:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INDICATOR_COMPUTATION_FAILED")
            return signal

        entry_price = current_bar["close"]

        # Directional Conflict Detection
        bullish_evidence = (rsi < 42.0) or (macd["histogram"] > 0 and entry_price <= bb["middle_band"])
        bearish_evidence = (rsi > 65.0) or (macd["histogram"] < 0 and entry_price >= bb["middle_band"])

        if bullish_evidence and bearish_evidence:
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("CONTRADICTORY_DIRECTIONAL_EVIDENCE_BULLISH_AND_BEARISH_SIMULTANEOUS")
            return signal

        direction = "NO_TRADE"
        score = 0.50

        if bullish_evidence:
            direction = "LONG"
            stop_loss = round(entry_price - (1.8 * atr), 4)
            take_profit = round(entry_price + (3.0 * atr), 4)
            score = min(0.90, max(0.55, 0.50 + (50.0 - rsi) * 0.01 + (macd["histogram"] / entry_price) * 100))
        elif bearish_evidence:
            direction = "SHORT"
            stop_loss = round(entry_price + (1.8 * atr), 4)
            take_profit = round(entry_price - (3.0 * atr), 4)
            score = min(0.90, max(0.55, 0.50 + (rsi - 50.0) * 0.01 + abs(macd["histogram"] / entry_price) * 100))

        if direction == "NO_TRADE":
            signal["risk_filter_status"] = "NO_SIGNAL"
            return signal

        # Mandatory Invariant Verification
        if direction == "LONG" and not (stop_loss < entry_price < take_profit):
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INVALID_LONG_PRICE_ORDERING_INVARIANT")
            return signal
        if direction == "SHORT" and not (take_profit < entry_price < stop_loss):
            signal["risk_filter_status"] = "REJECTED"
            signal["rejection_reasons"].append("INVALID_SHORT_PRICE_ORDERING_INVARIANT")
            return signal

        # Full-Cost Risk Calculation with Settlement-Aware Funding Counter (DISC-TS-036)
        d_entry = Decimal(str(entry_price))
        d_stop = Decimal(str(stop_loss))
        d_stop_dist = abs(d_entry - d_stop)

        d_entry_fee = d_entry * self.taker_fee
        d_exit_fee = d_stop * self.taker_fee
        d_slippage = (d_entry + d_stop) * self.slippage_buffer
        d_gap = d_stop * self.gap_risk_buffer

        # Exact settlement event counting over 24h horizon
        funding_events_count = self._count_funding_settlements(decision_ts, self.horizon_bars)
        d_events = Decimal(str(funding_events_count))

        f_rate = Decimal(str(funding_rate if funding_rate is not None else 0.0001))
        d_funding_reserve = Decimal("0.0")

        # Directional funding reserve policy:
        # Long pays when f_rate > 0; Short pays when f_rate < 0.
        # Credits are clamped to 0.0 (credits NEVER expand risk budgets).
        if direction == "LONG":
            if f_rate > Decimal("0.0"):
                d_funding_reserve = d_entry * f_rate * d_events
        elif direction == "SHORT":
            if f_rate < Decimal("0.0"):
                d_funding_reserve = d_entry * abs(f_rate) * d_events

        d_total_cost_per_unit = d_stop_dist + d_entry_fee + d_exit_fee + d_slippage + d_gap + d_funding_reserve

        # ATOMIC RISK BUDGET CHECK & RESERVATION (DISC-TS-035)
        with self._lock:
            d_existing_risk = Decimal(str(existing_portfolio_risk_usd))
            d_pending_risk = Decimal(str(pending_orders_risk_usd))
            d_allocated_risk = d_existing_risk + d_pending_risk + self.reserved_concurrent_risk_usd

            d_available_budget = max(Decimal("0.0"), d_total_portfolio_budget - d_allocated_risk)

            if d_available_budget <= Decimal("0.0"):
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("PORTFOLIO_AGGREGATE_RISK_CAP_EXHAUSTED")
                return signal

            d_raw_qty = d_available_budget / d_total_cost_per_unit
            q_quant = Decimal("10") ** -instrument_precision
            d_sized_qty = d_raw_qty.quantize(q_quant, rounding=ROUND_DOWN)
            d_notional = d_sized_qty * d_entry

            d_final_price_risk = d_sized_qty * d_stop_dist
            d_final_fees = (d_sized_qty * d_entry * self.taker_fee) + (d_sized_qty * d_stop * self.taker_fee)
            d_final_slippage = d_sized_qty * (d_entry + d_stop) * self.slippage_buffer
            d_final_gap = d_sized_qty * d_stop * self.gap_risk_buffer
            d_final_funding = d_sized_qty * d_funding_reserve

            d_expected_total_risk = d_final_price_risk + d_final_fees + d_final_slippage + d_final_gap + d_final_funding

            if d_expected_total_risk > d_available_budget:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append(
                    f"FULL_COST_RISK_EXCEEDS_BUDGET_{d_expected_total_risk}_VS_{d_available_budget}"
                )
                return signal

            if d_notional < Decimal(str(min_notional_usd)) or d_sized_qty <= Decimal("0.0"):
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("INSUFFICIENT_POSITION_NOTIONAL")
                return signal

            if existing_exposure_cluster and existing_exposure_cluster == ticker:
                signal["risk_filter_status"] = "REJECTED"
                signal["rejection_reasons"].append("CORRELATION_CLUSTER_EXPOSURE_SATURATED")
                return signal

            # Atomically reserve risk for this signal
            self.reserved_concurrent_risk_usd += d_expected_total_risk
            self.processed_idempotency_keys.add(idempotency_key)

        # AI Explanation Passive Isolation
        if ai_explanation:
            signal["ai_explanation"] = {
                "summary": str(ai_explanation.get("summary", "")),
                "rationale": str(ai_explanation.get("rationale", "")),
                "is_isolated": True
            }

        # Populate Approved Signal
        signal["direction"] = direction
        signal["entry_price"] = entry_price
        signal["stop_loss"] = stop_loss
        signal["take_profit"] = take_profit
        signal["confidence_value"] = round(score, 4)
        signal["risk_reward_ratio"] = float(round(abs(Decimal(str(take_profit)) - d_entry) / d_stop_dist, 2))
        signal["suggested_quantity"] = float(d_sized_qty)
        signal["position_notional_usd"] = float(round(d_notional, 4))
        signal["max_permitted_trade_risk_usd"] = float(round(d_available_budget, 4))
        signal["allocated_portfolio_risk_usd"] = float(round(d_allocated_risk + d_expected_total_risk, 4))
        signal["expected_transaction_costs_usd"] = float(round(d_final_fees + d_final_slippage + d_final_gap + d_final_funding, 4))
        signal["expected_total_position_risk_usd"] = float(round(d_expected_total_risk, 4))
        signal["risk_filter_status"] = "APPROVED"

        return signal
