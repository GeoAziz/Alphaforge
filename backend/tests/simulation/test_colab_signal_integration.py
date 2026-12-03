"""
Integration test connecting AlphaForge backend test harness to the live Colab-hosted
Signal Engine via Cloudflare tunnel (v4 endpoint with explicit funding conversion & equity awareness).
"""
import pytest
import requests

COLAB_SIGNAL_URL = "https://zope-allan-highlight-queen.trycloudflare.com"

def test_colab_signal_server_health():
    resp = requests.get(f"{COLAB_SIGNAL_URL}/", timeout=15)
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ONLINE"
    assert "AlphaForge Institutional Signal Engine" in data["engine"]

def test_colab_btc_buy_signal_generation_with_equity_and_funding_scaling():
    payload = {
        "ticker": "BTCUSDT",
        "price": 96500.00,
        "rsi": 64.2,
        "macd": 182.5,
        "macd_signal": 140.0,
        "funding_rate": -0.0018,
        "volume_24h": 4850000000,
        "portfolio_equity": 25000.0,
        "user_story_note": "As a trader, I want a clear signal with entry, target, and stop-loss levels"
    }
    resp = requests.post(f"{COLAB_SIGNAL_URL}/v1/signals/generate", json=payload, timeout=15)
    assert resp.status_code == 200
    sig = resp.json()
    assert sig["ticker"] == "BTCUSDT"
    assert sig["direction"] == "BUY"
    assert sig["entry_price"] == 96500.00
    assert sig["stop_loss_price"] < sig["entry_price"]
    assert sig["take_profit_price"] > sig["entry_price"]
    assert sig["confidence"] >= 0.80
    assert "-0.18%" in sig["rationale"] # Verified explicit % conversion from decimal -0.0018
    assert sig["risk_filters"]["max_portfolio_risk_pct"] == 2.0
    assert sig["risk_filters"]["max_risk_loss_usd"] == 500.0 # 2.0% of $25,000 equity

def test_colab_eth_sell_signal_generation_with_equity_and_funding_scaling():
    payload = {
        "ticker": "ETHUSDT",
        "price": 3250.00,
        "rsi": 41.5,
        "macd": -15.2,
        "macd_signal": -5.0,
        "funding_rate": 0.015,
        "volume_24h": 1950000000,
        "portfolio_equity": 10000.0
    }
    resp = requests.post(f"{COLAB_SIGNAL_URL}/v1/signals/generate", json=payload, timeout=15)
    assert resp.status_code == 200
    sig = resp.json()
    assert sig["ticker"] == "ETHUSDT"
    assert sig["direction"] == "SELL"
    assert sig["entry_price"] == 3250.00
    assert sig["stop_loss_price"] > sig["entry_price"]
    assert sig["take_profit_price"] < sig["entry_price"]
    assert sig["confidence"] >= 0.80
    assert "+1.50%" in sig["rationale"] # Verified explicit % conversion from decimal +0.015
    assert sig["risk_filters"]["max_portfolio_risk_pct"] == 2.0
    assert sig["risk_filters"]["max_risk_loss_usd"] == 200.0 # 2.0% of $10,000 equity
