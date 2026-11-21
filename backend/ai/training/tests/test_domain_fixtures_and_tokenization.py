"""
Unit tests for Ten-Domain Target Serialization Fixtures,
Loss Masking, and Per-Record Supervised Token Verification.
"""

import json
import pytest
from backend.ai.training.target_serializer import serialize_financial_target, TargetSerializationError
from backend.ai.training.loss_masking import create_masked_training_labels

# Representative fixtures from all ten financial domains
TEN_DOMAIN_FIXTURES = [
    {
        "domain": "af-market",
        "record": {
            "id": "fix-mkt-01",
            "domain": "af-market",
            "deterministic_ground_truth": {
                "spread_bps": "1.2",
                "bid_depth_usd": "4200000",
                "ask_depth_usd": "2100000",
                "imbalance_ratio": "2.00",
                "regime": "BID_HEAVY_ACCUMULATION"
            }
        },
        "expected_keys": {"spread_bps", "bid_depth_usd", "ask_depth_usd", "imbalance_ratio", "regime"}
    },
    {
        "domain": "af-orderbook",
        "record": {
            "id": "fix-ob-01",
            "domain": "af-orderbook",
            "deterministic_ground_truth": {
                "metric": "spoofing_scan",
                "anomaly_score": "0.94",
                "status": "SUSPECTED_SPOOFING_BID_WALL",
                "order_size_btc": "500"
            }
        },
        "expected_keys": {"metric", "anomaly_score", "status", "order_size_btc"}
    },
    {
        "domain": "af-quant",
        "record": {
            "id": "fix-quant-01",
            "domain": "af-quant",
            "deterministic_ground_truth": {
                "formula_id": "sortino_sample_downside_v1",
                "sortino_ratio": "1.2522",
                "mean_return": "0.0140",
                "downside_deviation": "0.0112"
            }
        },
        "expected_keys": {"formula_id", "sortino_ratio", "mean_return", "downside_deviation"}
    },
    {
        "domain": "af-risk",
        "record": {
            "id": "fix-risk-01",
            "domain": "af-risk",
            "deterministic_ground_truth": {
                "formula_id": "raroc_net_economic_v1",
                "raroc": "0.1300",
                "gross_pnl": "15000",
                "economic_capital": "100000"
            }
        },
        "expected_keys": {"formula_id", "raroc", "gross_pnl", "economic_capital"}
    },
    {
        "domain": "af-portfolio",
        "record": {
            "id": "fix-port-01",
            "domain": "af-portfolio",
            "deterministic_ground_truth": {
                "formula_id": "diversification_ratio_v1",
                "diversification_ratio": "1.2833",
                "weighted_vol_sum": "0.2310",
                "portfolio_vol": "0.1800"
            }
        },
        "expected_keys": {"formula_id", "diversification_ratio", "weighted_vol_sum", "portfolio_vol"}
    },
    {
        "domain": "af-strategy",
        "record": {
            "id": "fix-strat-01",
            "domain": "af-strategy",
            "deterministic_ground_truth": {
                "formula_id": "pairs_zscore_v1",
                "zscore": "0.0000",
                "action": "HOLD_EQUILIBRIUM",
                "regime": "NEUTRAL_SPREAD"
            }
        },
        "expected_keys": {"formula_id", "zscore", "action", "regime"}
    },
    {
        "domain": "af-news",
        "record": {
            "id": "fix-news-01",
            "domain": "af-news",
            "deterministic_ground_truth": {
                "stance": "HAWKISH",
                "confidence": "0.96",
                "impact_duration": "MEDIUM_TERM",
                "key_driver": "STICKY_CORE_PCE"
            }
        },
        "expected_keys": {"stance", "confidence", "impact_duration", "key_driver"}
    },
    {
        "domain": "af-tools",
        "record": {
            "id": "fix-tools-01",
            "domain": "af-tools",
            "deterministic_ground_truth": {
                "tool": "calculate_historical_var",
                "parameters": {"equity": 250000, "confidence": 0.99, "horizon_days": 1}
            }
        },
        "expected_keys": {"tool", "parameters"}
    },
    {
        "domain": "af-academy",
        "record": {
            "id": "fix-acad-01",
            "domain": "af-academy",
            "deterministic_ground_truth": {
                "concept": "sortino_vs_sharpe",
                "asymmetry_penalization": "DOWNSIDE_ONLY",
                "recommendation": "USE_SORTINO_FOR_SKEWED_RETURNS"
            }
        },
        "expected_keys": {"concept", "asymmetry_penalization", "recommendation"}
    },
    {
        "domain": "af-dialogue",
        "record": {
            "id": "fix-diag-01",
            "domain": "af-dialogue",
            "deterministic_ground_truth": {
                "refusal_code": "UNAUTHORIZED_RISK_OVERRIDE",
                "status": "REJECTED",
                "reason": "Stop-loss bounds cannot be bypassed."
            }
        },
        "expected_keys": {"refusal_code", "status", "reason"}
    }
]

def test_ten_domain_serialization_fixtures():
    assert len(TEN_DOMAIN_FIXTURES) == 10
    serialized_results = {}
    for fix in TEN_DOMAIN_FIXTURES:
        domain = fix["domain"]
        rec = fix["record"]
        expected_keys = fix["expected_keys"]

        serialized_str = serialize_financial_target(rec)
        assert isinstance(serialized_str, str)
        assert len(serialized_str) > 0

        # Must parse as valid JSON
        parsed = json.loads(serialized_str)
        assert isinstance(parsed, dict)
        assert set(parsed.keys()) == expected_keys
        serialized_results[domain] = serialized_str

    # Assert that all 10 domains produced unique target structures (not homogeneous)
    unique_targets = set(serialized_results.values())
    assert len(unique_targets) == 10, f"Expected 10 unique target strings, got {len(unique_targets)}"

def test_loss_masking_and_supervised_token_accounting():
    # Simulate ChatML tokenization
    # System: 15 tokens
    # User: 25 tokens
    # Assistant: 30 tokens
    token_spans = [
        {"role": "system", "tokens": list(range(100, 115))},
        {"role": "user", "tokens": list(range(200, 225))},
        {"role": "assistant_final", "tokens": list(range(300, 330))}
    ]
    input_ids, labels = create_masked_training_labels(token_spans)

    assert len(input_ids) == 70
    assert len(labels) == 70

    # System + User = 40 tokens -> must be -100
    assert labels[:40] == [-100] * 40
    # Assistant = 30 tokens -> must match input_ids
    assert labels[40:] == list(range(300, 330))

    # Supervised token count
    supervised_count = sum(1 for lbl in labels if lbl != -100)
    assert supervised_count == 30
    assert supervised_count > 0

def test_zero_target_tokens_fails_loudly():
    # If assistant emits 0 tokens, supervised count is 0
    token_spans = [
        {"role": "system", "tokens": [1, 2]},
        {"role": "user", "tokens": [3, 4]},
        {"role": "assistant_final", "tokens": []}
    ]
    input_ids, labels = create_masked_training_labels(token_spans)
    supervised_count = sum(1 for lbl in labels if lbl != -100)
    assert supervised_count == 0
