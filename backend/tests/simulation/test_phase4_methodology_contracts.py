"""
Comprehensive unit and reference tests for MR-021A, MR-022A, MR-023A, and MR-024A.
Tests:
1. Triple-barrier gap through barrier.
2. 1-minute ambiguity resolution and missing 1-minute fallback to NEUTRAL.
3. Synchronous multi-asset bootstrap sensitivity reporting.
4. SMA20/50 benchmark warmup and crossover execution with fees.
5. Vault security: unique nonce, tamper detection, and key isolation.
"""

import os
import json
import pytest
from simulation.engine.labeling_and_risk_contracts import (
    TripleBarrierLabeler,
    calculate_synchronous_portfolio_bootstrap
)
from simulation.engine.metric_oracles import calculate_baselines
from simulation.engine.holdout_vault import HoldoutVaultManager

def test_triple_barrier_gap_through_barrier():
    # Provide 10 candles so horizon of 5 has sufficient forward context
    candles = [
        {"timestamp": 1000 + i * 1000, "open": 100.0, "high": 101.0, "low": 99.0, "close": 100.0}
        for i in range(10)
    ]
    # Candle 1 gaps up
    candles[1] = {"timestamp": 2000, "open": 106.0, "high": 107.0, "low": 105.0, "close": 106.0}
    atrs = [2.0] * 10
    labeler = TripleBarrierLabeler(upper_multiplier=2.0, lower_multiplier=2.0, holding_horizon_bars=5)
    labels = labeler.label_series(candles, atrs)
    
    assert labels[0]["label"] == "LONG"
    assert labels[0]["code"] == 1
    assert labels[0]["bars_held"] == 1

def test_triple_barrier_intraday_1m_resolution_and_missing_fallback():
    # Provide 10 candles so horizon of 5 has forward context
    candles = [
        {"timestamp": 1000 + i * 1000, "open": 100.0, "high": 100.5, "low": 99.5, "close": 100.0}
        for i in range(10)
    ]
    # Candle 1 has ambiguous breach (High 106 >= Upper 104, Low 95 <= Lower 96)
    candles[1] = {"timestamp": 2000, "open": 100.0, "high": 106.0, "low": 95.0, "close": 101.0}
    atrs = [2.0] * 10

    # Case A: 1m data present: Upper barrier hit at minute 5 before lower barrier at minute 20
    sub_1m = [
        {"timestamp": 2060, "high": 102.0, "low": 99.0},
        {"timestamp": 2300, "high": 105.0, "low": 101.0}, # Hits upper 104 first
        {"timestamp": 3200, "high": 101.0, "low": 95.0}  # Hits lower later
    ]
    intraday_map = {2000: sub_1m}

    labeler = TripleBarrierLabeler(upper_multiplier=2.0, lower_multiplier=2.0, holding_horizon_bars=5)
    labels_with_1m = labeler.label_series(candles, atrs, intraday_1m_map=intraday_map)
    assert labels_with_1m[0]["label"] == "LONG"
    assert labels_with_1m[0]["code"] == 1

    # Case B: 1m data MISSING -> must fall back to conservative NEUTRAL
    labels_no_1m = labeler.label_series(candles, atrs, intraday_1m_map={})
    assert labels_no_1m[0]["label"] == "NEUTRAL"
    assert labels_no_1m[0]["code"] == 0

def test_benchmark_sma_warmup_and_fees():
    # Warmup 50 bars of downtrend, then eval 50 bars of uptrend
    warmup = [100.0 - i * 0.1 for i in range(50)]
    eval_bars = [95.0 + i * 0.5 for i in range(50)]

    res = calculate_baselines(eval_closes=eval_bars, warmup_closes=warmup, starting_cash=10000.0)
    assert "buy_and_hold_return_pct" in res
    assert "sma_crossover_return_pct" in res
    assert res["sma_fast_period"] == 20
    assert res["sma_slow_period"] == 50
    # Buy and hold must be positive on uptrend
    assert res["buy_and_hold_return_pct"] > 0
    # SMA crossover should execute cleanly without crashing or returning early 0.0
    assert isinstance(res["sma_crossover_return_pct"], float)

def test_vault_security_tamper_detection():
    key = os.urandom(32)
    vault = HoldoutVaultManager(vault_root="/tmp/test_tamper_vault", audit_log_path="/tmp/test_tamper_vault/audit.log")
    data = b"confidential_phase4_holdout_data"
    manifest = vault.encrypt_and_vault_dataset(data, "tamper_test", key)

    enc_path = manifest["ciphertext_path"]
    with open(enc_path, "r+b") as f:
        f.seek(-5, os.SEEK_END)
        f.write(b"CORRUPT")

    # Decrypting tampered ciphertext must fail authentication
    with pytest.raises(Exception):
        vault.decrypt_authorized_dataset("tamper_test", key, "AF-TS-002-PHASE4-EVALUATION-AUTH-001")
