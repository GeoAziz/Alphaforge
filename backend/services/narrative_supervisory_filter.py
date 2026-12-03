"""
AlphaForge Institutional Intelligence Platform
Narrative Supervisory Filter Service (WP-04)
Governing Policy: AF-NA-001-RECONCILIATION-REV3

Enforces a strict 6-stage deterministic precedence pipeline for supervisory
veto, confirmation, and escalation of candidate quantitative trading signals
using point-in-time macro narrative extractions.

Operating Boundaries:
- Asymmetric downside risk gatekeeper (VETOED, RETAINED, ESCALATED).
- Never independently authorizes new trade tickets or widens stop loss.
- Full structured audit logging with standardized reason codes.
"""

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from enum import Enum
from typing import Optional, Dict, Any

logger = logging.getLogger("alphaforge.services.narrative_filter")


class QuantSignal(str, Enum):
    BUY = "BUY"
    SELL = "SELL"
    HOLD = "HOLD"
    REJECTED = "REJECTED"


class LLMSentiment(str, Enum):
    BULLISH = "BULLISH"
    BEARISH = "BEARISH"
    NEUTRAL = "NEUTRAL"
    MALFORMED = "MALFORMED"


class SupervisoryAction(str, Enum):
    RETAINED = "RETAINED"
    VETOED = "VETOED"
    ESCALATED = "ESCALATED"
    MAINTAIN = "MAINTAIN"
    FALLBACK = "FALLBACK"


@dataclass(frozen=True)
class SupervisoryDecision:
    final_signal: str
    action: SupervisoryAction
    reason_code: str
    confidence: Optional[float]
    timestamp: str
    audit_telemetry: Dict[str, Any]


class NarrativeSupervisoryFilter:
    """
    Production-grade 6-stage linear precedence supervisory filter.
    Enforces deterministic fail-closed quant preservation and capital-protection vetoes.
    """

    CONFIDENCE_VETO_THRESHOLD = 0.80
    CONFIDENCE_UNCERTAINTY_FLOOR = 0.70

    def __init__(self, service_version: str = "AF-NA-FILTER-V1.0"):
        self.service_version = service_version

    def evaluate(
        self,
        candidate_signal: QuantSignal,
        llm_sentiment: LLMSentiment,
        confidence: Optional[float],
        asset_symbol: str,
        current_price: float,
        headline_context: Optional[str] = None
    ) -> SupervisoryDecision:
        """
        Executes the 6-stage precedence pipeline.
        Emits structured telemetry for auditability.
        """
        now_iso = datetime.now(timezone.utc).isoformat()
        telemetry = {
            "version": self.service_version,
            "asset_symbol": asset_symbol,
            "current_price": current_price,
            "candidate_signal": candidate_signal.value,
            "llm_sentiment": llm_sentiment.value,
            "confidence": confidence,
            "headline_snippet": headline_context[:80] if headline_context else None
        }

        # Stage 1: Input Validation & Model Availability
        if llm_sentiment == LLMSentiment.MALFORMED or confidence is None:
            reason = "MALFORMED_NLP_FAIL_CLOSED_QUANT_PRESERVED"
            logger.warning(f"NarrativeFilter [{asset_symbol}]: Malformed/missing NLP payload. Preserving quant signal.")
            return SupervisoryDecision(
                final_signal=candidate_signal.value,
                action=SupervisoryAction.FALLBACK,
                reason_code=reason,
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Stage 2: Inactive Technical Signal Check
        if candidate_signal == QuantSignal.HOLD:
            return SupervisoryDecision(
                final_signal="HOLD",
                action=SupervisoryAction.MAINTAIN,
                reason_code="NO_TECHNICAL_TRIGGER",
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )
        if candidate_signal == QuantSignal.REJECTED:
            return SupervisoryDecision(
                final_signal="REJECTED",
                action=SupervisoryAction.MAINTAIN,
                reason_code="TECHNICAL_CONTRADICTION",
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Stage 3: Low-Confidence NLP Guardrail (< 0.70)
        if confidence < self.CONFIDENCE_UNCERTAINTY_FLOOR:
            reason = "LOW_CONFIDENCE_QUANT_PRESERVED"
            logger.info(f"NarrativeFilter [{asset_symbol}]: Confidence {confidence:.2f} < 0.70. Failing closed to quant signal.")
            return SupervisoryDecision(
                final_signal=candidate_signal.value,
                action=SupervisoryAction.FALLBACK,
                reason_code=reason,
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Stage 4: Neutral Macro Regime Evaluation
        if llm_sentiment == LLMSentiment.NEUTRAL:
            reason = "NEUTRAL_MACRO_PASS_THROUGH"
            return SupervisoryDecision(
                final_signal=candidate_signal.value,
                action=SupervisoryAction.RETAINED,
                reason_code=reason,
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Stage 5: Directional Confirmation
        if (candidate_signal == QuantSignal.BUY and llm_sentiment == LLMSentiment.BULLISH):
            return SupervisoryDecision(
                final_signal="BUY",
                action=SupervisoryAction.RETAINED,
                reason_code="CONVICTION_CONFIRMED_BULL",
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )
        if (candidate_signal == QuantSignal.SELL and llm_sentiment == LLMSentiment.BEARISH):
            return SupervisoryDecision(
                final_signal="SELL",
                action=SupervisoryAction.RETAINED,
                reason_code="CONVICTION_CONFIRMED_BEAR",
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Stage 6: Contradiction Veto & Escalation Filter
        if candidate_signal == QuantSignal.BUY and llm_sentiment == LLMSentiment.BEARISH:
            if confidence >= self.CONFIDENCE_VETO_THRESHOLD:
                action = SupervisoryAction.VETOED
                reason = "VETO_BEARISH_MACRO_CONTRADICTION"
                logger.info(f"NarrativeFilter [{asset_symbol}]: VETOED BUY signal due to high-conviction bearish narrative.")
            else:
                action = SupervisoryAction.ESCALATED
                reason = "UNCERTAIN_NEGATIVE_CATALYST"
                logger.info(f"NarrativeFilter [{asset_symbol}]: ESCALATED BUY signal to HOLD due to uncertain negative narrative.")
            return SupervisoryDecision(
                final_signal="HOLD",
                action=action,
                reason_code=reason,
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        if candidate_signal == QuantSignal.SELL and llm_sentiment == LLMSentiment.BULLISH:
            if confidence >= self.CONFIDENCE_VETO_THRESHOLD:
                action = SupervisoryAction.VETOED
                reason = "VETO_BULLISH_MACRO_CONTRADICTION"
                logger.info(f"NarrativeFilter [{asset_symbol}]: VETOED SELL signal due to high-conviction bullish narrative.")
            else:
                action = SupervisoryAction.ESCALATED
                reason = "UNCERTAIN_POSITIVE_CATALYST"
                logger.info(f"NarrativeFilter [{asset_symbol}]: ESCALATED SELL signal to HOLD due to uncertain positive narrative.")
            return SupervisoryDecision(
                final_signal="HOLD",
                action=action,
                reason_code=reason,
                confidence=confidence,
                timestamp=now_iso,
                audit_telemetry=telemetry
            )

        # Catch-all
        return SupervisoryDecision(
            final_signal=candidate_signal.value,
            action=SupervisoryAction.FALLBACK,
            reason_code="UNHANDLED_INPUT_STATE",
            confidence=confidence,
            timestamp=now_iso,
            audit_telemetry=telemetry
        )
