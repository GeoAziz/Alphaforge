"""
AF-TS-002 Perpetual Contract Margin & Collateral Accounting Engine.
Strictly conforms to MR-020 (Perpetual Contract Accounting Qualification).

Key Financial Equations & Rules:
1. Collateral / Balance Ledger:
   Wallet Balance = Initial Margin Deposit + Realized PnL - Fees - Cumulative Funding Payments
   Margin Used (Initial Margin Requirement) = Sum(Position_Notional_i / Leverage_i)
   Maintenance Margin Requirement (MMR) = Sum(Position_Notional_i * MMR_rate_i)
   Free Collateral (Available Margin) = Max(0, Margin Balance - Margin Used)
   Unrealized PnL = Sum( (Mark_Price_i - Entry_Price_i) * Quantity_i * Direction_Sign_i )
   Total Margin Balance (Account Equity) = Wallet Balance + Unrealized PnL
   Margin Ratio = (Margin Balance) / Maintenance Margin. Liquidation triggered if Margin Balance <= Maintenance Margin.

2. Funding Payments:
   Funding Payment = Position_Notional * Funding_Rate
   (Positive rate: Long pays Short; Negative rate: Short pays Long).
   Funding settles periodically (every 8 hours at 00:00, 08:00, 16:00 UTC).

3. PnL & Fee Settle:
   Fees are debited directly from Wallet Balance (collateral).
   Margin is locked, NOT debited as an asset purchase.
"""

from typing import Dict, List, Any, Optional
from decimal import Decimal, ROUND_HALF_EVEN

class PerpetualAccountLedger:
    def __init__(
        self,
        initial_collateral_usdt: float = 10000.0,
        default_leverage: float = 5.0,
        maintenance_margin_rate: float = 0.005,  # 0.5% MMR for BTC/ETH Tier 1
        liquidation_fee_rate: float = 0.015     # 1.5% Liquidation clearance fee
    ):
        self.initial_collateral = initial_collateral_usdt
        self.wallet_balance = initial_collateral_usdt  # Realized cash balance
        self.default_leverage = default_leverage
        self.mmr_rate = maintenance_margin_rate
        self.liquidation_fee_rate = liquidation_fee_rate

        self.positions: Dict[str, Dict[str, Any]] = {}
        self.journal_entries: List[Dict[str, Any]] = []
        self.cumulative_funding: float = 0.0
        self.cumulative_fees: float = 0.0
        self.cumulative_realized_pnl: float = 0.0
        self.is_liquidated: bool = False

    def open_position(
        self,
        ticker: str,
        direction: str,
        quantity: float,
        entry_price: float,
        open_fee: float,
        timestamp: int,
        leverage: Optional[float] = None
    ) -> bool:
        """
        Locks margin collateral for a new perpetual contract position.
        Margin is locked from free collateral, NOT spent as an asset purchase.
        Fee is debited from wallet balance.
        """
        if self.is_liquidated:
            return False

        lev = leverage or self.default_leverage
        notional = quantity * entry_price
        initial_margin_req = notional / lev

        # Debit entry fee immediately from wallet balance
        self.wallet_balance -= open_fee
        self.cumulative_fees += open_fee

        # Check available margin
        current_equity = self.calculate_total_equity({ticker: entry_price})
        current_margin_used = self.calculate_total_margin_used()
        
        if initial_margin_req > (current_equity - current_margin_used):
            # Insufficient free collateral: revert fee debit
            self.wallet_balance += open_fee
            self.cumulative_fees -= open_fee
            return False

        direction_sign = 1.0 if direction.upper() == "LONG" else -1.0
        self.positions[ticker] = {
            "ticker": ticker,
            "direction": direction.upper(),
            "direction_sign": direction_sign,
            "quantity": quantity,
            "entry_price": entry_price,
            "notional": notional,
            "leverage": lev,
            "initial_margin": initial_margin_req,
            "maintenance_margin": notional * self.mmr_rate,
            "open_fee": open_fee,
            "open_timestamp": timestamp,
            "mark_price": entry_price,
            "unrealized_pnl": 0.0
        }

        self.journal_entries.append({
            "event": "OPEN_POSITION",
            "ticker": ticker,
            "timestamp": timestamp,
            "quantity": quantity,
            "price": entry_price,
            "notional": notional,
            "margin_locked": initial_margin_req,
            "fee_debited": open_fee,
            "wallet_balance": self.wallet_balance
        })
        return True

    def close_position(
        self,
        ticker: str,
        exit_price: float,
        close_fee: float,
        timestamp: int
    ) -> Dict[str, Any]:
        """
        Closes a perpetual position, settles realized PnL to wallet balance,
        and releases locked initial margin.
        """
        if ticker not in self.positions:
            raise KeyError(f"No active position for {ticker}")

        pos = self.positions[ticker]
        gross_pnl = (exit_price - pos["entry_price"]) * pos["quantity"] * pos["direction_sign"]
        net_pnl = gross_pnl - pos["open_fee"] - close_fee

        # Realize PnL and debit closing fee to wallet balance
        self.wallet_balance += (gross_pnl - close_fee)
        self.cumulative_realized_pnl += gross_pnl
        self.cumulative_fees += close_fee

        record = {
            "ticker": ticker,
            "direction": pos["direction"],
            "quantity": pos["quantity"],
            "entry_price": pos["entry_price"],
            "exit_price": exit_price,
            "gross_pnl": gross_pnl,
            "open_fee": pos["open_fee"],
            "close_fee": close_fee,
            "net_pnl": net_pnl,
            "open_timestamp": pos["open_timestamp"],
            "close_timestamp": timestamp,
            "released_margin": pos["initial_margin"],
            "wallet_balance_after": self.wallet_balance
        }

        self.journal_entries.append({
            "event": "CLOSE_POSITION",
            "ticker": ticker,
            "timestamp": timestamp,
            "exit_price": exit_price,
            "gross_pnl": gross_pnl,
            "fee_debited": close_fee,
            "net_pnl": net_pnl,
            "wallet_balance": self.wallet_balance
        })

        del self.positions[ticker]
        return record

    def apply_funding_payment(self, ticker: str, mark_price: float, funding_rate: float, timestamp: int):
        """
        Settles 8-hour funding cash-flow directly to wallet balance.
        If funding_rate > 0: Longs pay Shorts. If funding_rate < 0: Shorts pay Longs.
        Payment = Notional * funding_rate * direction_sign
        """
        if ticker not in self.positions:
            return

        pos = self.positions[ticker]
        notional = pos["quantity"] * mark_price
        # Long pays when funding_rate > 0 (outflow)
        # Short receives when funding_rate > 0 (inflow)
        funding_payment = notional * funding_rate * pos["direction_sign"]
        
        # Inflow if short, outflow if long when rate is positive
        self.wallet_balance -= funding_payment
        self.cumulative_funding += funding_payment

        self.journal_entries.append({
            "event": "FUNDING_PAYMENT",
            "ticker": ticker,
            "timestamp": timestamp,
            "rate": funding_rate,
            "payment": funding_payment,
            "wallet_balance": self.wallet_balance
        })

    def update_mark_prices_and_check_liquidation(
        self,
        mark_prices: Dict[str, float],
        timestamp: int
    ) -> bool:
        """
        Updates position unrealized PnL and asserts maintenance margin requirement.
        Returns True if account is liquidated.
        """
        total_mmr = 0.0
        total_unrealized = 0.0

        for ticker, pos in self.positions.items():
            if ticker in mark_prices:
                mp = mark_prices[ticker]
                pos["mark_price"] = mp
                pos["notional"] = pos["quantity"] * mp
                pos["unrealized_pnl"] = (mp - pos["entry_price"]) * pos["quantity"] * pos["direction_sign"]
                pos["maintenance_margin"] = pos["notional"] * self.mmr_rate

            total_mmr += pos["maintenance_margin"]
            total_unrealized += pos["unrealized_pnl"]

        total_margin_balance = self.wallet_balance + total_unrealized

        # Liquidation check: Margin Balance <= Total MMR
        if len(self.positions) > 0 and total_margin_balance <= total_mmr:
            self.is_liquidated = True
            # Liquidate all positions at mark price minus clearance fee
            liquidation_records = []
            for ticker in list(self.positions.keys()):
                pos = self.positions[ticker]
                mp = mark_prices.get(ticker, pos["entry_price"])
                fee = pos["notional"] * self.liquidation_fee_rate
                rec = self.close_position(ticker, mp, fee, timestamp)
                liquidation_records.append(rec)

            self.journal_entries.append({
                "event": "ACCOUNT_LIQUIDATION",
                "timestamp": timestamp,
                "deficit": total_mmr - total_margin_balance,
                "final_wallet_balance": self.wallet_balance
            })
            return True

        return False

    def calculate_total_equity(self, mark_prices: Optional[Dict[str, float]] = None) -> float:
        """Total Margin Balance = Wallet Balance + Sum(Unrealized PnL)."""
        unrealized = 0.0
        for ticker, pos in self.positions.items():
            mp = mark_prices.get(ticker, pos["mark_price"]) if mark_prices else pos["mark_price"]
            unrealized += (mp - pos["entry_price"]) * pos["quantity"] * pos["direction_sign"]
        return self.wallet_balance + unrealized

    def calculate_total_margin_used(self) -> float:
        """Total locked initial margin across all active positions."""
        return sum(pos["initial_margin"] for pos in self.positions.values())
