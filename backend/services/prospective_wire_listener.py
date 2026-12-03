"""
AlphaForge Track C: Prospective Wire Feed Ingestion & Signal Evaluator
Directive Reference: AF-TRACK-C-PROSPECTIVE-PROTOCOL-001

Listens to incoming point-in-time wire headlines and live market exchange ticks.
Evaluates quantitative signals against live Colab LLM extractions via the
NarrativeSupervisoryFilter, recording immutable prospective journals BEFORE forward returns occur.
"""

import os
import json
import time
import hashlib
from datetime import datetime, timezone
from dataclasses import dataclass, asdict
from typing import Optional, Dict, Any, List
import requests

from services.narrative_supervisory_filter import (
    NarrativeSupervisoryFilter,
    QuantSignal,
    LLMSentiment,
    SupervisoryDecision
)


@dataclass(frozen=True)
class ProspectiveJournalRecord:
    event_id: str
    decision_timestamp_utc: str
    asset_symbol: str
    entry_price: float
    raw_headline: str
    headline_sha256: str
    source_channel: str
    quant_candidate_signal: str
    llm_sentiment: str
    llm_confidence: float
    supervisory_action: str
    final_signal: str
    reason_code: str
    eval_horizon_days: int = 20
    forward_realized_price: Optional[float] = None
    realized_pnl_pct: Optional[float] = None
    status: str = "PRE_REGISTERED_PENDING_OUTCOME"


class ProspectiveWireListener:
    """
    Ingests live headlines and market state, routes to remote Colab extraction,
    and appends immutable records to the prospective journal before price resolution.
    """

    def __init__(
        self,
        colab_base_url: Optional[str] = None,
        bearer_token: Optional[str] = None,
        journal_path: str = "labs/af-ml-001/protocol/prospective_journal.jsonl"
    ):
        raw_url = colab_base_url if colab_base_url is not None else os.getenv("COLAB_QWEN_URL", "")
        self.colab_base_url = raw_url.strip().rstrip("/")
        self.bearer_token = bearer_token if bearer_token is not None else os.getenv("COLAB_QWEN_TOKEN", "")
        self.journal_path = journal_path
        self.filter = NarrativeSupervisoryFilter()
        os.makedirs(os.path.dirname(self.journal_path), exist_ok=True)

    def check_health(self, timeout: int = 5) -> bool:
        """Verifies Colab Qwen endpoint reachability."""
        if not self.colab_base_url:
            return False
        try:
            r = requests.get(f"{self.colab_base_url}/health", timeout=timeout)
            return r.status_code == 200
        except Exception:
            return False

    def extract_macro_sentiment(self, asset: str, headline: str, timeout: int = 30) -> tuple[LLMSentiment, float]:
        """
        Queries the live Qwen2.5-7B + Decision 3 model on Colab.
        Enforces strict JSON schema validation for structured responses;
        allows controlled keyword fallback only for genuine plain-text responses.
        """
        if not self.colab_base_url:
            return LLMSentiment.MALFORMED, 0.0

        prompt = (
            f"You are AlphaForge Decision 3. Classify the macro financial sentiment of this event for {asset} "
            f'as BULLISH, BEARISH, or NEUTRAL, and return strict JSON: '
            f'{{"macro_sentiment": "BULLISH|BEARISH|NEUTRAL", "macro_confidence": 0.85}}.\n\n'
            f"Event: {headline}"
        )
        headers = {
            "Authorization": f"Bearer {self.bearer_token}",
            "Content-Type": "application/json"
        }
        try:
            r = requests.post(
                f"{self.colab_base_url}/v1/extract",
                headers=headers,
                json={"text": prompt, "max_new_tokens": 64},
                timeout=timeout
            )
            if r.status_code != 200:
                return LLMSentiment.MALFORMED, 0.0

            payload = r.json()
            extracted = payload.get("extracted")
            if isinstance(extracted, dict):
                raw_sent = extracted.get("sentiment")
                raw_conf = extracted.get("confidence")
                if isinstance(raw_sent, str) and raw_conf is not None and not isinstance(raw_conf, bool):
                    sentiment = {
                        "BULLISH": LLMSentiment.BULLISH,
                        "BEARISH": LLMSentiment.BEARISH,
                        "NEUTRAL": LLMSentiment.NEUTRAL,
                    }.get(raw_sent.strip().upper())
                    try:
                        conf = float(raw_conf)
                    except (TypeError, ValueError):
                        conf = -1.0
                    if sentiment is not None and 0.0 <= conf <= 1.0:
                        return sentiment, conf
                return LLMSentiment.MALFORMED, 0.0

            raw_gen = payload.get("raw_generation", "").strip()
            if not raw_gen:
                return LLMSentiment.MALFORMED, 0.0

            # Structured JSON path: never rescue malformed JSON with keyword fallback
            if raw_gen.startswith("{") or raw_gen.startswith("["):
                try:
                    parsed = json.loads(raw_gen)
                except json.JSONDecodeError:
                    return LLMSentiment.MALFORMED, 0.0
                if not isinstance(parsed, dict):
                    return LLMSentiment.MALFORMED, 0.0

                raw_sent = parsed.get("macro_sentiment")
                raw_conf = parsed.get("macro_confidence")
                if not isinstance(raw_sent, str) or raw_conf is None or isinstance(raw_conf, bool):
                    return LLMSentiment.MALFORMED, 0.0

                sentiment = {
                    "BULLISH": LLMSentiment.BULLISH,
                    "BEARISH": LLMSentiment.BEARISH,
                    "NEUTRAL": LLMSentiment.NEUTRAL,
                }.get(raw_sent.strip().upper())
                if sentiment is None:
                    return LLMSentiment.MALFORMED, 0.0

                try:
                    conf = float(raw_conf)
                except (TypeError, ValueError):
                    return LLMSentiment.MALFORMED, 0.0
                if not (0.0 <= conf <= 1.0):
                    return LLMSentiment.MALFORMED, 0.0

                return sentiment, conf

            # Controlled legacy fallback for genuine plain-text responses only
            upper_gen = raw_gen.upper()
            if "BULLISH" in upper_gen:
                return LLMSentiment.BULLISH, 0.85
            if "BEARISH" in upper_gen:
                return LLMSentiment.BEARISH, 0.85
            if "NEUTRAL" in upper_gen:
                return LLMSentiment.NEUTRAL, 0.70
            return LLMSentiment.MALFORMED, 0.0
        except Exception:
            return LLMSentiment.MALFORMED, 0.0

    def process_live_event(
        self,
        asset: str,
        current_price: float,
        headline: str,
        quant_signal: QuantSignal,
        source_channel: str = "REUTERS_PROSPECTIVE_FEED"
    ) -> ProspectiveJournalRecord:
        """
        Processes a live event in real time and records the immutable journal entry.
        """
        now_utc = datetime.now(timezone.utc).isoformat()
        headline_hash = hashlib.sha256(headline.encode("utf-8")).hexdigest()
        event_id = f"EVT-{int(time.time()*1000)}-{asset}"

        # 1. Query LLM
        sentiment, conf = self.extract_macro_sentiment(asset, headline)

        # 2. Evaluate 6-stage supervisory pipeline
        decision = self.filter.evaluate(
            candidate_signal=quant_signal,
            llm_sentiment=sentiment,
            confidence=conf if sentiment != LLMSentiment.MALFORMED else None,
            asset_symbol=asset,
            current_price=current_price,
            headline_context=headline
        )

        # 3. Formulate immutable prospective record
        record = ProspectiveJournalRecord(
            event_id=event_id,
            decision_timestamp_utc=now_utc,
            asset_symbol=asset,
            entry_price=current_price,
            raw_headline=headline,
            headline_sha256=headline_hash,
            source_channel=source_channel,
            quant_candidate_signal=quant_signal.value,
            llm_sentiment=sentiment.value,
            llm_confidence=conf,
            supervisory_action=decision.action.value,
            final_signal=decision.final_signal,
            reason_code=decision.reason_code,
            eval_horizon_days=20,
            forward_realized_price=None,
            realized_pnl_pct=None,
            status="PRE_REGISTERED_PENDING_OUTCOME"
        )

        # 4. Append to immutable disk log
        with open(self.journal_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(asdict(record)) + "\n")

        return record
