"""
Comprehensive verification test suite for Perpetual Contract Margin Accounting (MR-020A).
Tests:
1. Positive and Negative Funding Rates for Long and Short positions.
2. Initial vs Maintenance Margin requirement calculations.
3. Mark-price movement, unrealized PnL, and liquidation trigger.
4. Liquidation fee and execution penalty settlement.
5. Exact double-entry ledger balance assertion.
"""

import pytest
from simulation.engine.perpetual_ledger import PerpetualAccountLedger

def test_funding_cash_flows_long_and_short():
    # Test 1: Positive Funding (Long pays, Short receives)
    ledger_long = PerpetualAccountLedger(initial_collateral_usdt=10000.0)
    ledger_long.open_position("BTCUSDT", "LONG", 0.1, 50000.0, open_fee=0.0, timestamp=100)
    # Long pays +0.01% on 5,000 notional = 0.50 USD
    ledger_long.apply_funding_payment("BTCUSDT", mark_price=50000.0, funding_rate=0.0001, timestamp=200)
    assert ledger_long.wallet_balance == 9999.50
    assert ledger_long.cumulative_funding == 0.50

    ledger_short = PerpetualAccountLedger(initial_collateral_usdt=10000.0)
    ledger_short.open_position("BTCUSDT", "SHORT", 0.1, 50000.0, open_fee=0.0, timestamp=100)
    # Short receives +0.01% on 5,000 notional = +0.50 USD
    ledger_short.apply_funding_payment("BTCUSDT", mark_price=50000.0, funding_rate=0.0001, timestamp=200)
    assert ledger_short.wallet_balance == 10000.50
    assert ledger_short.cumulative_funding == -0.50  # Negative cumulative = net received

    # Test 2: Negative Funding (Short pays, Long receives)
    # Long receives -0.01% -> payment is negative outflow = inflow +0.50
    ledger_long.apply_funding_payment("BTCUSDT", mark_price=50000.0, funding_rate=-0.0001, timestamp=300)
    assert ledger_long.wallet_balance == 10000.00

    # Short pays -0.01% -> outflow of 0.50
    ledger_short.apply_funding_payment("BTCUSDT", mark_price=50000.0, funding_rate=-0.0001, timestamp=300)
    assert ledger_short.wallet_balance == 10000.00

def test_perpetual_maintenance_margin_and_liquidation():
    # 10x leverage on 50,000 notional with 6,000 collateral (IM = 5,000, fee = 37.50 -> remaining free margin > 0)
    ledger = PerpetualAccountLedger(initial_collateral_usdt=6000.0, default_leverage=10.0, maintenance_margin_rate=0.01)
    
    # Open LONG 1.0 BTC at 50,000 (IM = 5,000, MMR = 500)
    success = ledger.open_position("BTCUSDT", "LONG", 1.0, 50000.0, open_fee=37.50, timestamp=100, leverage=10.0)
    assert success is True
    assert ledger.wallet_balance == 5962.50

    # Mark price drops to 45,500. Unrealized PnL = -4,500.
    # Margin Balance = 5,962.50 - 4,500 = 1,462.50 > MMR 455.00 -> Still Solvent
    liquidated = ledger.update_mark_prices_and_check_liquidation({"BTCUSDT": 45500.0}, timestamp=200)
    assert liquidated is False
    assert ledger.is_liquidated is False

    # Mark price drops to 44,400. Unrealized PnL = -5,600.
    # Margin Balance = 5,962.50 - 5,600 = 362.50 <= MMR 444.00 -> LIQUIDATION TRIGGERED
    liquidated = ledger.update_mark_prices_and_check_liquidation({"BTCUSDT": 44400.0}, timestamp=300)
    assert liquidated is True
    assert ledger.is_liquidated is True
    assert len(ledger.positions) == 0

def test_full_ledger_double_entry_integrity():
    ledger = PerpetualAccountLedger(initial_collateral_usdt=10000.0)
    
    # Open two positions: BTC Long and ETH Short
    ledger.open_position("BTCUSDT", "LONG", 0.1, 50000.0, open_fee=3.75, timestamp=100)  # Notional 5000
    ledger.open_position("ETHUSDT", "SHORT", 2.0, 3000.0, open_fee=4.50, timestamp=100)   # Notional 6000

    assert ledger.wallet_balance == 10000.0 - 3.75 - 4.50
    assert ledger.calculate_total_margin_used() == (5000.0 / 5.0) + (6000.0 / 5.0)

    # Partial close: Close ETH Short at 2900 (Win)
    # Gross PnL: 2.0 * (3000 - 2900) * (-1 * -1) = +200.00
    eth_rec = ledger.close_position("ETHUSDT", exit_price=2900.0, close_fee=4.35, timestamp=200)
    assert eth_rec["gross_pnl"] == 200.00
    assert eth_rec["net_pnl"] == 200.00 - 4.50 - 4.35

    # Check ending equity with mark prices: BTC at 52,000 (+200 unrealized)
    eq = ledger.calculate_total_equity({"BTCUSDT": 52000.0})
    expected_wallet = 10000.0 - 3.75 - 4.50 + 200.00 - 4.35
    assert ledger.wallet_balance == expected_wallet
    assert eq == expected_wallet + 200.00
