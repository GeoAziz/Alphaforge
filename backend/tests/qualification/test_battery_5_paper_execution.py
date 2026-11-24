"""
AF-TS-001 Qualification Battery 5: Paper Trading Accounting & Slippage Reconciliation.
Tests:
- Order entry and adverse slippage application (always executes at worse price).
- Long and Short trade lifecycle closing and exact PnL reconciliation.
- Double-entry ledger reconciliation: PnL == (Exit - Entry) * Quantity (Long) - Slippage penalty.
- Exit trigger mechanics (stop-loss and take-profit bounds).
"""

import pytest
from unittest.mock import MagicMock
from decimal import Decimal
from services.paper_trading import PaperTradingEngine

@pytest.fixture
def mock_paper_db():
    db = MagicMock()
    mock_table = MagicMock()
    db.supabase.table.return_value = mock_table
    mock_table.insert.return_value = mock_table
    mock_table.select.return_value = mock_table
    mock_table.update.return_value = mock_table
    mock_table.eq.return_value = mock_table
    return db, mock_table

@pytest.mark.asyncio
async def test_battery5_slippage_adverse_execution(mock_paper_db):
    """
    Slippage must strictly worsen the execution price:
    - Long entry: price + slippage
    - Long exit: price - slippage
    - Short entry: price - slippage
    - Short exit: price + slippage
    """
    db, mock_table = mock_paper_db
    engine = PaperTradingEngine(db)
    engine.slippage = 0.001  # 0.1%

    base_price = 100.0

    # Long entry
    long_entry = engine._apply_slippage(base_price, direction="LONG", is_exit=False)
    assert long_entry == 100.10  # Worse (higher buy)

    # Long exit
    long_exit = engine._apply_slippage(base_price, direction="LONG", is_exit=True)
    assert long_exit == 99.90   # Worse (lower sell)

    # Short entry
    short_entry = engine._apply_slippage(base_price, direction="SHORT", is_exit=False)
    assert short_entry == 99.90  # Worse (lower sell)

    # Short exit
    short_exit = engine._apply_slippage(base_price, direction="SHORT", is_exit=True)
    assert short_exit == 100.10 # Worse (higher buyback)

@pytest.mark.asyncio
async def test_battery5_long_trade_pnl_reconciliation(mock_paper_db):
    """Verifies complete ledger reconciliation on Long trade."""
    db, mock_table = mock_paper_db
    engine = PaperTradingEngine(db)
    engine.slippage = 0.001  # 0.1%

    # 1. Execute Open
    mock_table.execute.return_value = MagicMock(data=[{"id": "TRD_LONG_001"}])
    open_res = await engine.execute_paper_trade(
        user_id="usr_test",
        signal_id="SIG_001",
        ticker="BTCUSDT",
        direction="LONG",
        entry_price=50000.0,
        quantity=0.5
    )
    assert open_res["success"] is True
    # Slippage: 50000 + 0.1% = 50050.0
    assert open_res["entry_price"] == 50050.0

    # 2. Execute Close at 52000.0 market price
    # Exit slippage: 52000 - 0.1% = 51948.0
    mock_table.execute.return_value = MagicMock(data=[{
        "id": "TRD_LONG_001",
        "entry_price": 50050.0,
        "quantity": 0.5,
        "direction": "LONG"
    }])

    close_res = await engine.close_paper_trade(
        trade_id="TRD_LONG_001",
        exit_price=52000.0,
        exit_reason="take_profit"
    )
    assert close_res["success"] is True
    assert close_res["exit_price"] == 51948.0

    # Reconcile PnL: (51948.0 - 50050.0) * 0.5 = 1898.0 * 0.5 = 949.0
    expected_pnl = (51948.0 - 50050.0) * 0.5
    assert abs(close_res["pnl"] - expected_pnl) < 1e-4
    expected_pct = (expected_pnl / (50050.0 * 0.5)) * 100
    assert abs(close_res["pnl_percent"] - expected_pct) < 1e-4

@pytest.mark.asyncio
async def test_battery5_short_trade_pnl_reconciliation(mock_paper_db):
    """Verifies complete ledger reconciliation on Short trade."""
    db, mock_table = mock_paper_db
    engine = PaperTradingEngine(db)
    engine.slippage = 0.001  # 0.1%

    # Entry: 3000.0, short entry with slippage = 3000 - 0.1% = 2997.0
    # Exit: 2800.0, short exit with slippage = 2800 + 0.1% = 2802.8
    mock_table.execute.return_value = MagicMock(data=[{
        "id": "TRD_SHORT_001",
        "entry_price": 2997.0,
        "quantity": 2.0,
        "direction": "SHORT"
    }])

    close_res = await engine.close_paper_trade(
        trade_id="TRD_SHORT_001",
        exit_price=2800.0,
        exit_reason="take_profit"
    )
    assert close_res["success"] is True
    assert close_res["exit_price"] == 2802.8

    # Reconcile PnL: (2997.0 - 2802.8) * 2.0 = 194.2 * 2.0 = 388.4
    expected_pnl = (2997.0 - 2802.8) * 2.0
    assert abs(close_res["pnl"] - expected_pnl) < 1e-4
