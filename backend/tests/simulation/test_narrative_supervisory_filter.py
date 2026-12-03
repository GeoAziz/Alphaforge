"""
Unit and Integration Regression Test Suite for NarrativeSupervisoryFilter Service.
Governing Reference: AF-NA-001-RECONCILIATION-REV3
"""

import pytest
import os
import requests
from services.narrative_supervisory_filter import (
    NarrativeSupervisoryFilter,
    QuantSignal,
    LLMSentiment,
    SupervisoryAction,
    SupervisoryDecision
)

@pytest.fixture
def filter_service():
    return NarrativeSupervisoryFilter()

# 1. Pipeline Precedence Tests
def test_stage1_malformed_nlp_fallback(filter_service):
    """Stage 1: Malformed NLP payload fails closed to preserving quant signal."""
    res = filter_service.evaluate(
        candidate_signal=QuantSignal.BUY,
        llm_sentiment=LLMSentiment.MALFORMED,
        confidence=None,
        asset_symbol="BTCUSDT",
        current_price=96000.0
    )
    assert res.action == SupervisoryAction.FALLBACK
    assert res.final_signal == "BUY"
    assert res.reason_code == "MALFORMED_NLP_FAIL_CLOSED_QUANT_PRESERVED"

def test_stage2_inactive_quant_signals(filter_service):
    """Stage 2: Technical HOLD and REJECTED signals pass through unmutated."""
    res_hold = filter_service.evaluate(
        candidate_signal=QuantSignal.HOLD,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.95,
        asset_symbol="ETHUSDT",
        current_price=3300.0
    )
    assert res_hold.action == SupervisoryAction.MAINTAIN
    assert res_hold.final_signal == "HOLD"
    assert res_hold.reason_code == "NO_TECHNICAL_TRIGGER"

    res_rej = filter_service.evaluate(
        candidate_signal=QuantSignal.REJECTED,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.95,
        asset_symbol="SOLUSDT",
        current_price=180.0
    )
    assert res_rej.action == SupervisoryAction.MAINTAIN
    assert res_rej.final_signal == "REJECTED"
    assert res_rej.reason_code == "TECHNICAL_CONTRADICTION"

def test_stage3_low_confidence_fallback(filter_service):
    """Stage 3: Confidence < 0.70 fails closed to quant preservation."""
    res = filter_service.evaluate(
        candidate_signal=QuantSignal.SELL,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.65, # Below 0.70 floor
        asset_symbol="BTCUSDT",
        current_price=96000.0
    )
    assert res.action == SupervisoryAction.FALLBACK
    assert res.final_signal == "SELL"
    assert res.reason_code == "LOW_CONFIDENCE_QUANT_PRESERVED"

def test_stage4_neutral_regime_passthrough(filter_service):
    """Stage 4: Neutral macro regime retains quant signal."""
    res = filter_service.evaluate(
        candidate_signal=QuantSignal.BUY,
        llm_sentiment=LLMSentiment.NEUTRAL,
        confidence=0.88,
        asset_symbol="ETHUSDT",
        current_price=3300.0
    )
    assert res.action == SupervisoryAction.RETAINED
    assert res.final_signal == "BUY"
    assert res.reason_code == "NEUTRAL_MACRO_PASS_THROUGH"

def test_stage5_directional_confirmation(filter_service):
    """Stage 5: Direct alignment confirms conviction."""
    res_bull = filter_service.evaluate(
        candidate_signal=QuantSignal.BUY,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.92,
        asset_symbol="BTCUSDT",
        current_price=96000.0
    )
    assert res_bull.action == SupervisoryAction.RETAINED
    assert res_bull.final_signal == "BUY"
    assert res_bull.reason_code == "CONVICTION_CONFIRMED_BULL"

    res_bear = filter_service.evaluate(
        candidate_signal=QuantSignal.SELL,
        llm_sentiment=LLMSentiment.BEARISH,
        confidence=0.90,
        asset_symbol="SOLUSDT",
        current_price=180.0
    )
    assert res_bear.action == SupervisoryAction.RETAINED
    assert res_bear.final_signal == "SELL"
    assert res_bear.reason_code == "CONVICTION_CONFIRMED_BEAR"

def test_stage6_high_confidence_vetoes(filter_service):
    """Stage 6: Conf >= 0.80 contradiction triggers VETOED (demotes to HOLD)."""
    # 1. Bullish Veto on Short (e.g. COVID QE / SVB Bailout)
    res_veto_short = filter_service.evaluate(
        candidate_signal=QuantSignal.SELL,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.85,
        asset_symbol="BTCUSDT",
        current_price=5014.0,
        headline_context="Federal Reserve announces emergency zero-rate cut and $700B QE."
    )
    assert res_veto_short.action == SupervisoryAction.VETOED
    assert res_veto_short.final_signal == "HOLD"
    assert res_veto_short.reason_code == "VETO_BULLISH_MACRO_CONTRADICTION"

    # 2. Bearish Veto on Long
    res_veto_long = filter_service.evaluate(
        candidate_signal=QuantSignal.BUY,
        llm_sentiment=LLMSentiment.BEARISH,
        confidence=0.88,
        asset_symbol="BTCUSDT",
        current_price=37000.0,
        headline_context="China State Council completely bans all cryptocurrency mining operations."
    )
    assert res_veto_long.action == SupervisoryAction.VETOED
    assert res_veto_long.final_signal == "HOLD"
    assert res_veto_long.reason_code == "VETO_BEARISH_MACRO_CONTRADICTION"

def test_stage6_uncertain_escalation(filter_service):
    """Stage 6: 0.70 <= Conf < 0.80 triggers ESCALATED (demotes to HOLD with review code)."""
    res = filter_service.evaluate(
        candidate_signal=QuantSignal.SELL,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.74, # In uncertainty band [0.70, 0.80)
        asset_symbol="ETHUSDT",
        current_price=2450.0
    )
    assert res.action == SupervisoryAction.ESCALATED
    assert res.final_signal == "HOLD"
    assert res.reason_code == "UNCERTAIN_POSITIVE_CATALYST"

def test_telemetry_schema(filter_service):
    """Verify telemetry payload contains required audit fields."""
    res = filter_service.evaluate(
        candidate_signal=QuantSignal.BUY,
        llm_sentiment=LLMSentiment.BULLISH,
        confidence=0.90,
        asset_symbol="BTCUSDT",
        current_price=95000.0,
        headline_context="Test Headline"
    )
    tel = res.audit_telemetry
    assert tel["asset_symbol"] == "BTCUSDT"
    assert tel["current_price"] == 95000.0
    assert tel["candidate_signal"] == "BUY"
    assert tel["llm_sentiment"] == "BULLISH"
    assert tel["confidence"] == 0.90
    assert tel["headline_snippet"] == "Test Headline"
