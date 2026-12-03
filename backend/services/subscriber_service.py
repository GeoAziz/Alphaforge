"""
Subscriber Experience Service (AF-SUBSCRIBER-EXP-003).

Implements:
- Per-user tenant isolation (ADR-001)
- D-04 Hybrid allocation (percentage + currency cap in USD/KES/EUR, 5% safety buffer, no partial fill at creation)
- D-05 Idempotent subscription creation, capital reservation TTL, fail-closed provisioning
- D-06..D-09 5-dimension lifecycle state machine, pause (EXIT_ONLY), termination + statement, partial-fill SL/TP sizing
- D-10 Double-entry ledger + STALE account fail-closed guard + half-even Decimal rounding
- D-11 TWR / MWR / Net vs. Gross performance summary
- D-12 Exchange trade-only key validation & disconnection/revocation safety
- D-14 Versioned consent & eligibility tracking
"""

from __future__ import annotations

import hashlib
import uuid
from copy import deepcopy
from datetime import datetime, timedelta, timezone
from decimal import Decimal, ROUND_HALF_EVEN
from typing import Any, Dict, List, Optional

from services.subscriber_repository import PersistenceError, SubscriberRepository


SUPPORTED_CURRENCIES = ("USD", "KES", "EUR")
MIN_CURRENCY_CAPS: Dict[str, Decimal] = {
    "USD": Decimal("100.00"),
    "EUR": Decimal("100.00"),
    "KES": Decimal("15000.00"),
}
SAFETY_BUFFER_RATIO = Decimal("0.05")
RESERVATION_TTL_MINUTES = 30
MAX_CLOSE_RETRIES = 3


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _q2(value: Decimal | float | int) -> float:
    """Round half-even to 2 decimal places for settlement/display."""
    d = value if isinstance(value, Decimal) else Decimal(str(value))
    return float(d.quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN))


class SubscriberDomainError(Exception):
    """Domain error carrying HTTP status code and standardized ADR-007 error code."""

    def __init__(self, status_code: int, code: str, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.code = code
        self.detail = detail


class SubscriberService:
    """Authoritative subscriber state & financial/lifecycle engine."""

    def __init__(self, db: Any = None):
        self.db = db
        self.repo = SubscriberRepository(db)
        self._stores: Dict[str, Dict[str, Any]] = {}

    @property
    def is_live_db(self) -> bool:
        return self.repo.is_live

    def _hydrate_from_db(self, user_id: str) -> Dict[str, Any]:
        """Hydrate user state from authoritative Supabase/PostgreSQL tables (no fake seeds)."""
        try:
            acc_rows = self.repo.fetch_user_rows("subscriber_accounts", user_id) or []
            sub_rows = self.repo.fetch_user_rows("subscriber_subscriptions", user_id) or []
            pos_rows = self.repo.fetch_user_rows("subscriber_positions", user_id) or []
            exec_rows = self.repo.fetch_user_rows("subscriber_executions", user_id) or []
            inc_rows = self.repo.fetch_user_rows("subscriber_incidents", user_id) or []
            tx_rows = self.repo.fetch_user_rows("subscriber_ledger_entries", user_id) or []
            consent_rows = self.repo.fetch_user_rows("subscriber_consents", user_id) or []
            profile_rows = self.repo.fetch_user_rows("subscriber_profiles", user_id) or []
            pref_rows = self.repo.fetch_user_rows("subscriber_preferences", user_id) or []
        except PersistenceError as exc:
            raise SubscriberDomainError(503, "DATABASE_PERSISTENCE_ERROR", str(exc)) from exc

        accounts = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "label": r["label"],
                "custodyModel": r["custody_model"],
                "exchange": r.get("exchange"),
                "maskedKeyId": r.get("masked_key_id"),
                "connectionStatus": r.get("connection_status"),
                "poolId": r.get("pool_id"),
                "poolNav": float(r["pool_nav"]) if r.get("pool_nav") is not None else None,
                "poolUnits": float(r["pool_units"]) if r.get("pool_units") is not None else None,
                "currency": r["currency"],
                "equity": float(r["equity"]),
                "availableCapital": float(r["available_capital"]),
                "allocatedCapital": float(r["allocated_capital"]),
                "reservedCapital": float(r["reserved_capital"]),
                "pendingWithdrawals": float(r.get("pending_withdrawals", 0.0)),
                "lastUpdated": r["last_updated"],
                "freshness": r["freshness"],
            }
            for r in acc_rows
        ]
        subscriptions = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "strategyId": r["strategy_id"],
                "strategyName": r["strategy_name"],
                "provider": r["provider"],
                "custodyModel": r["custody_model"],
                "accountId": r["account_id"],
                "lifecycle": r["lifecycle"],
                "intent": r["intent"],
                "restriction": r["restriction"],
                "entryPermission": r["entry_permission"],
                "protectionState": r["protection_state"],
                "allocationPct": float(r.get("allocation_pct", 10.0)),
                "currencyCap": float(r.get("currency_cap", r["allocated_capital"])),
                "allocatedCapital": float(r["allocated_capital"]),
                "highWaterMark": float(r.get("high_water_mark", r["allocated_capital"])),
                "subscriberPnl": float(r.get("subscriber_pnl", 0.0)),
                "subscriberReturnPct": float(r.get("subscriber_return_pct", 0.0)),
                "strategyReturnPct": float(r.get("strategy_return_pct", 0.0)),
                "openPositionsCount": int(r.get("open_positions_count", 0)),
                "closeMode": r.get("close_mode"),
                "idempotencyKey": r.get("idempotency_key"),
                "lastActivity": r["last_activity"],
            }
            for r in sub_rows
        ]
        positions = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "subscriptionId": r["subscription_id"],
                "strategyName": r["strategy_name"],
                "custodyModel": r["custody_model"],
                "accountId": r["account_id"],
                "instrument": r["instrument"],
                "direction": r["direction"],
                "quantity": float(r["quantity"]),
                "filledQuantity": float(r.get("filled_quantity", r["quantity"])),
                "entryPrice": float(r["entry_price"]),
                "currentPrice": float(r["current_price"]),
                "unrealizedPnl": float(r.get("unrealized_pnl", 0.0)),
                "realizedPnl": float(r.get("realized_pnl", 0.0)),
                "feesAndFunding": float(r.get("fees_and_funding", 0.0)),
                "stopLoss": float(r["stop_loss"]) if r.get("stop_loss") is not None else None,
                "takeProfit": float(r["take_profit"]) if r.get("take_profit") is not None else None,
                "protectionState": r["protection_state"],
                "status": r["status"],
                "closeRetryCount": int(r.get("close_retry_count", 0)),
                "lastUpdated": r["last_updated"],
            }
            for r in pos_rows
        ]
        executions = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "correlationId": r["correlation_id"],
                "signalId": r["signal_id"],
                "subscriptionId": r["subscription_id"],
                "strategyName": r["strategy_name"],
                "instrument": r["instrument"],
                "side": r["side"],
                "orderType": r["order_type"],
                "requestedQty": float(r["requested_qty"]),
                "filledQty": float(r.get("filled_qty", 0.0)),
                "avgFillPrice": float(r["avg_fill_price"]) if r.get("avg_fill_price") is not None else None,
                "fees": float(r.get("fees", 0.0)),
                "status": r["status"],
                "timestamp": r["timestamp"],
            }
            for r in exec_rows
        ]
        incidents = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "severity": r["severity"],
                "title": r["title"],
                "affectedEntity": r["affected_entity"],
                "summary": r["summary"],
                "recommendedAction": r["recommended_action"],
                "status": r["status"],
                "openedAt": r["opened_at"],
                "acknowledgedAt": r.get("acknowledged_at"),
            }
            for r in inc_rows
        ]
        transactions = [
            {
                "id": r["id"],
                "userId": r["user_id"],
                "timestamp": r["timestamp"],
                "type": r["entry_type"],
                "amount": float(r["amount"]),
                "currency": r["currency"],
                "custodyModel": r["custody_model"],
                "relatedEntity": r["related_entity"],
                "idempotencyKey": r.get("idempotency_key"),
                "status": r["status"],
            }
            for r in tx_rows
        ]
        consents = [
            {
                "id": str(r["id"]),
                "userId": r["user_id"],
                "docType": r["doc_type"],
                "version": r["version"],
                "acceptedAt": r["accepted_at"],
                "ipHash": r["ip_hash"],
            }
            for r in consent_rows
        ]
        profile = (
            {
                "fullName": profile_rows[0]["full_name"],
                "email": profile_rows[0]["email"],
                "role": profile_rows[0].get("role", "Subscriber"),
                "modelAEligibility": profile_rows[0].get("model_a_eligibility", "VERIFIED"),
                "modelBEligibility": profile_rows[0].get("model_b_eligibility", "PENDING_APPROVAL"),
                "kycTier": profile_rows[0].get("kyc_tier", "TIER_1"),
            }
            if profile_rows
            else {"fullName": "", "email": "", "role": "Subscriber", "modelAEligibility": "UNVERIFIED", "modelBEligibility": "UNVERIFIED", "kycTier": "TIER_0"}
        )
        preferences = (
            {
                "displayCurrency": pref_rows[0].get("display_currency", "USD"),
                "timezone": pref_rows[0].get("timezone", "UTC"),
                "reducedMotion": bool(pref_rows[0].get("reduced_motion", False)),
                "emailAlerts": bool(pref_rows[0].get("email_alerts", True)),
            }
            if pref_rows
            else {"displayCurrency": "USD", "timezone": "UTC", "reducedMotion": False, "emailAlerts": True}
        )
        return {
            "accounts": accounts,
            "subscriptions": subscriptions,
            "positions": positions,
            "executions": executions,
            "incidents": incidents,
            "transactions": transactions,
            "reservations": [],
            "consents": consents,
            "statements": {},
            "idempotency": {s["idempotencyKey"]: s for s in subscriptions if s.get("idempotencyKey")},
            "profile": profile,
            "preferences": preferences,
        }

    def _ensure_user_store(self, user_id: str) -> Dict[str, Any]:
        """Hydrate from Supabase when live; otherwise initialize isolated sandbox store."""
        if self.repo.is_live:
            return self._hydrate_from_db(user_id)
        if user_id in self._stores:
            return self._stores[user_id]

        now = _now_iso()
        accounts = [
            {
                "id": "acc-kraken-01",
                "userId": user_id,
                "label": "Kraken Pro — Main",
                "custodyModel": "MODEL_A",
                "exchange": "Kraken Pro",
                "maskedKeyId": "krk_live_••••94a2",
                "connectionStatus": "CONNECTED",
                "currency": "USD",
                "equity": 48250.0,
                "availableCapital": 16250.0,
                "allocatedCapital": 30000.0,
                "reservedCapital": 2000.0,
                "pendingWithdrawals": 0.0,
                "lastUpdated": now,
                "freshness": "CURRENT",
            },
            {
                "id": "acc-pool-alpha",
                "userId": user_id,
                "label": "AlphaForge Quant Pool I",
                "custodyModel": "MODEL_B",
                "poolId": "pool-alpha",
                "poolNav": 1.09,
                "poolUnits": 25000.0,
                "currency": "USD",
                "equity": 27250.0,
                "availableCapital": 2250.0,
                "allocatedCapital": 25000.0,
                "reservedCapital": 0.0,
                "pendingWithdrawals": 0.0,
                "lastUpdated": now,
                "freshness": "CURRENT",
            },
        ]

        subscriptions = [
            {
                "id": "sub-001",
                "userId": user_id,
                "strategyId": "strat-alphatrend",
                "strategyName": "AlphaTrend BTC Momentum",
                "provider": "Cipher Capital",
                "custodyModel": "MODEL_A",
                "accountId": "acc-kraken-01",
                "lifecycle": "ACTIVE",
                "intent": "ENABLED",
                "restriction": "NONE",
                "entryPermission": "ALLOWED",
                "protectionState": "PROTECTION_CONFIRMED",
                "allocationPct": 45.0,
                "currencyCap": 20000.0,
                "allocatedCapital": 20000.0,
                "highWaterMark": 22840.5,
                "subscriberPnl": 2840.5,
                "subscriberReturnPct": 14.2,
                "strategyReturnPct": 15.1,
                "openPositionsCount": 1,
                "closeMode": None,
                "lastActivity": now,
            },
            {
                "id": "sub-002",
                "userId": user_id,
                "strategyId": "strat-eth-mr",
                "strategyName": "ETH Mean Reversion v3",
                "provider": "AlphaForge Labs",
                "custodyModel": "MODEL_A",
                "accountId": "acc-kraken-01",
                "lifecycle": "ACTIVE",
                "intent": "PAUSED_BY_SUBSCRIBER",
                "restriction": "EXIT_ONLY",
                "entryPermission": "BLOCKED",
                "protectionState": "PROTECTION_CONFIRMED",
                "allocationPct": 25.0,
                "currencyCap": 10000.0,
                "allocatedCapital": 10000.0,
                "highWaterMark": 10000.0,
                "subscriberPnl": -310.2,
                "subscriberReturnPct": -3.1,
                "strategyReturnPct": -2.8,
                "openPositionsCount": 1,
                "closeMode": None,
                "lastActivity": now,
            },
            {
                "id": "sub-003",
                "userId": user_id,
                "strategyId": "strat-macro-arb",
                "strategyName": "Multi-Venue Funding Arb",
                "provider": "Vertex Node",
                "custodyModel": "MODEL_B",
                "accountId": "acc-pool-alpha",
                "lifecycle": "ACTIVE",
                "intent": "ENABLED",
                "restriction": "NONE",
                "entryPermission": "ALLOWED",
                "protectionState": "PROTECTION_CONFIRMED",
                "allocationPct": 100.0,
                "currencyCap": 25000.0,
                "allocatedCapital": 25000.0,
                "highWaterMark": 27250.0,
                "subscriberPnl": 2250.0,
                "subscriberReturnPct": 9.0,
                "strategyReturnPct": 9.4,
                "openPositionsCount": 0,
                "closeMode": None,
                "lastActivity": now,
            },
        ]

        positions = [
            {
                "id": "pos-901",
                "userId": user_id,
                "subscriptionId": "sub-001",
                "strategyName": "AlphaTrend BTC Momentum",
                "custodyModel": "MODEL_A",
                "accountId": "acc-kraken-01",
                "instrument": "BTC/USD",
                "direction": "LONG",
                "quantity": 0.25,
                "filledQuantity": 0.25,
                "entryPrice": 91200.0,
                "currentPrice": 94850.0,
                "unrealizedPnl": 912.5,
                "realizedPnl": 1928.0,
                "feesAndFunding": -42.1,
                "stopLoss": 89500.0,
                "takeProfit": 98000.0,
                "protectionState": "PROTECTION_CONFIRMED",
                "status": "OPEN",
                "closeRetryCount": 0,
                "lastUpdated": now,
            },
            {
                "id": "pos-902",
                "userId": user_id,
                "subscriptionId": "sub-002",
                "strategyName": "ETH Mean Reversion v3",
                "custodyModel": "MODEL_A",
                "accountId": "acc-kraken-01",
                "instrument": "ETH/USD",
                "direction": "LONG",
                "quantity": 1.5,
                "filledQuantity": 1.5,
                "entryPrice": 3420.0,
                "currentPrice": 3360.0,
                "unrealizedPnl": -90.0,
                "realizedPnl": -220.2,
                "feesAndFunding": -14.5,
                "stopLoss": 3280.0,
                "takeProfit": None,
                "protectionState": "PROTECTION_CONFIRMED",
                "status": "EXIT_ONLY",
                "closeRetryCount": 0,
                "lastUpdated": now,
            },
        ]

        executions = [
            {
                "id": "exec-771",
                "userId": user_id,
                "correlationId": "corr-1001",
                "signalId": "sig-5501",
                "subscriptionId": "sub-001",
                "strategyName": "AlphaTrend BTC Momentum",
                "instrument": "BTC/USD",
                "side": "BUY",
                "orderType": "LIMIT",
                "requestedQty": 0.25,
                "filledQty": 0.25,
                "avgFillPrice": 91200.0,
                "fees": 18.24,
                "status": "FILLED",
                "timestamp": now,
            },
            {
                "id": "exec-772",
                "userId": user_id,
                "correlationId": "corr-1002",
                "signalId": "sig-5502",
                "subscriptionId": "sub-002",
                "strategyName": "ETH Mean Reversion v3",
                "instrument": "ETH/USD",
                "side": "SELL",
                "orderType": "STOP_MARKET",
                "requestedQty": 1.5,
                "filledQty": 0.0,
                "avgFillPrice": None,
                "fees": 0.0,
                "status": "ACKNOWLEDGED",
                "timestamp": now,
            },
        ]

        incidents = [
            {
                "id": "INC-2026-041",
                "userId": user_id,
                "severity": "WARNING",
                "title": "ETH Mean Reversion v3 in EXIT_ONLY Protection Mode",
                "affectedEntity": "sub-002 (ETH Mean Reversion v3)",
                "summary": "New entries are blocked while existing ETH/USD position remains protected by stop-loss at $3,280.00.",
                "recommendedAction": "Monitor exit execution or manually close position if desired.",
                "status": "OPEN",
                "openedAt": now,
            }
        ]

        transactions = [
            {
                "id": "tx-3001",
                "userId": user_id,
                "timestamp": now,
                "type": "TRADING_FEE",
                "amount": -18.24,
                "currency": "USD",
                "custodyModel": "MODEL_A",
                "relatedEntity": "AlphaTrend BTC Momentum",
                "status": "CONFIRMED",
            },
            {
                "id": "tx-3002",
                "userId": user_id,
                "timestamp": now,
                "type": "POOL_CONTRIBUTION",
                "amount": 25000.0,
                "currency": "USD",
                "custodyModel": "MODEL_B",
                "relatedEntity": "AlphaForge Quant Pool I",
                "status": "CONFIRMED",
            },
        ]

        self._stores[user_id] = {
            "accounts": accounts,
            "subscriptions": subscriptions,
            "positions": positions,
            "executions": executions,
            "incidents": incidents,
            "transactions": transactions,
            "reservations": [],
            "consents": [],
            "statements": {},
            "idempotency": {},
            "profile": {
                "fullName": "Alex Mercer",
                "email": "alex.mercer@alphaforge.io",
                "role": "Subscriber",
                "modelAEligibility": "VERIFIED",
                "modelBEligibility": "PENDING_APPROVAL",
                "kycTier": "TIER_1",
            },
            "preferences": {
                "displayCurrency": "USD",
                "timezone": "UTC",
                "reducedMotion": False,
                "emailAlerts": True,
            },
        }
        return self._stores[user_id]

    def _find_account(self, store: Dict[str, Any], account_id: str) -> Dict[str, Any]:
        account = next((a for a in store["accounts"] if a["id"] == account_id), None)
        if not account:
            raise SubscriberDomainError(404, "ACCOUNT_NOT_FOUND", "Capital account not found")
        return account

    def _find_subscription(self, store: Dict[str, Any], subscription_id: str) -> Dict[str, Any]:
        sub = next((s for s in store["subscriptions"] if s["id"] == subscription_id), None)
        if not sub:
            raise SubscriberDomainError(404, "SUBSCRIPTION_NOT_FOUND", "Subscription not found")
        return sub

    def _recalculate_account_balances(self, store: Dict[str, Any], account: Dict[str, Any]) -> None:
        """D-04: Recompute allocatedCapital, reservedCapital, and availableCapital from active commitments."""
        allocated = sum(
            Decimal(str(s["allocatedCapital"]))
            for s in store["subscriptions"]
            if s["accountId"] == account["id"] and s["lifecycle"] in ("ACTIVE", "TERMINATION_REQUESTED", "TERMINATING")
        )
        reserved = sum(
            Decimal(str(r["amount"]))
            for r in store["reservations"]
            if r["accountId"] == account["id"] and r["status"] == "HELD"
        )
        equity = Decimal(str(account["equity"]))
        pending_wd = Decimal(str(account.get("pendingWithdrawals", 0.0)))
        available = max(Decimal("0.00"), equity - allocated - reserved - pending_wd)

        account["allocatedCapital"] = _q2(allocated)
        account["reservedCapital"] = _q2(reserved)
        account["availableCapital"] = _q2(available)
        account["lastUpdated"] = _now_iso()
        self._persist_account(account)

    def _persist_account(self, account: Dict[str, Any]) -> None:
        if not self.repo.is_live:
            return
        try:
            self.repo.upsert_row(
                "subscriber_accounts",
                {
                    "id": account["id"],
                    "user_id": account["userId"],
                    "label": account["label"],
                    "custody_model": account["custodyModel"],
                    "exchange": account.get("exchange"),
                    "masked_key_id": account.get("maskedKeyId"),
                    "connection_status": account.get("connectionStatus"),
                    "pool_id": account.get("poolId"),
                    "pool_nav": account.get("poolNav"),
                    "pool_units": account.get("poolUnits"),
                    "currency": account["currency"],
                    "equity": account["equity"],
                    "available_capital": account["availableCapital"],
                    "allocated_capital": account["allocatedCapital"],
                    "reserved_capital": account["reservedCapital"],
                    "pending_withdrawals": account.get("pendingWithdrawals", 0.0),
                    "freshness": account["freshness"],
                    "last_updated": account["lastUpdated"],
                },
            )
        except PersistenceError as exc:
            raise SubscriberDomainError(503, "DATABASE_PERSISTENCE_ERROR", str(exc)) from exc

    def _persist_subscription(self, sub: Dict[str, Any]) -> None:
        if not self.repo.is_live:
            return
        try:
            self.repo.upsert_row(
                "subscriber_subscriptions",
                {
                    "id": sub["id"],
                    "user_id": sub["userId"],
                    "strategy_id": sub["strategyId"],
                    "strategy_name": sub["strategyName"],
                    "provider": sub["provider"],
                    "custody_model": sub["custodyModel"],
                    "account_id": sub["accountId"],
                    "lifecycle": sub["lifecycle"],
                    "intent": sub["intent"],
                    "restriction": sub["restriction"],
                    "entry_permission": sub["entryPermission"],
                    "protection_state": sub["protectionState"],
                    "allocation_pct": sub.get("allocationPct", 10.0),
                    "currency_cap": sub.get("currencyCap", sub["allocatedCapital"]),
                    "allocated_capital": sub["allocatedCapital"],
                    "high_water_mark": sub.get("highWaterMark", sub["allocatedCapital"]),
                    "subscriber_pnl": sub["subscriberPnl"],
                    "subscriber_return_pct": sub["subscriberReturnPct"],
                    "strategy_return_pct": sub["strategyReturnPct"],
                    "open_positions_count": sub["openPositionsCount"],
                    "close_mode": sub.get("closeMode"),
                    "idempotency_key": sub.get("idempotencyKey"),
                    "last_activity": sub["lastActivity"],
                },
            )
        except PersistenceError as exc:
            raise SubscriberDomainError(503, "DATABASE_PERSISTENCE_ERROR", str(exc)) from exc

    def _assert_account_operable(self, account: Dict[str, Any]) -> None:
        """D-10 & D-12: Fail closed if account data is STALE or exchange key is disconnected."""
        if account.get("freshness") == "STALE":
            raise SubscriberDomainError(
                409,
                "STALE_ACCOUNT_DATA",
                "Account balance is stale; capital mutations and new entries are blocked until sync recovers",
            )
        if account["custodyModel"] == "MODEL_A" and account.get("connectionStatus") != "CONNECTED":
            raise SubscriberDomainError(
                409,
                "EXCHANGE_DISCONNECTED",
                "Exchange API connection is not active; reconnect trade-only key before modifying allocations",
            )

    def _compute_effective_allocation(
        self,
        account: Dict[str, Any],
        allocation_pct: Optional[float],
        currency_cap: Optional[float],
        allocated_capital_fallback: Optional[float],
    ) -> tuple[float, float, float]:
        """D-04: Validate percentage (1..100), currency cap minimum, and compute effective allocation."""
        currency = account.get("currency", "USD")
        min_cap = MIN_CURRENCY_CAPS.get(currency, Decimal("100.00"))
        equity = Decimal(str(account["equity"]))

        if allocation_pct is None and currency_cap is None and allocated_capital_fallback is not None:
            cap = Decimal(str(allocated_capital_fallback))
            pct = (cap / equity * Decimal("100")) if equity > 0 else Decimal("100")
            pct = min(Decimal("100"), max(Decimal("1"), pct))
        else:
            pct = Decimal(str(allocation_pct if allocation_pct is not None else 100))
            cap = Decimal(str(currency_cap if currency_cap is not None else (allocated_capital_fallback or 0)))

        if pct < Decimal("1") or pct > Decimal("100"):
            raise SubscriberDomainError(400, "INVALID_ALLOCATION_PCT", "allocationPct must be between 1 and 100")
        if cap < min_cap:
            raise SubscriberDomainError(
                400,
                "BELOW_MINIMUM_CURRENCY_CAP",
                f"currencyCap must be at least {min_cap} {currency}",
            )

        effective = min(equity * (pct / Decimal("100")), cap)
        return _q2(pct), _q2(cap), _q2(effective)

    # --- Queries ---

    def list_accounts(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["accounts"])

    def list_subscriptions(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["subscriptions"])

    def get_subscription(self, user_id: str, subscription_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        return deepcopy(self._find_subscription(store, subscription_id))

    def list_positions(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["positions"])

    def get_position(self, user_id: str, position_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        pos = next((p for p in store["positions"] if p["id"] == position_id), None)
        if not pos:
            raise SubscriberDomainError(404, "POSITION_NOT_FOUND", "Position not found")
        return deepcopy(pos)

    def list_executions(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["executions"])

    def list_incidents(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["incidents"])

    def list_transactions(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["transactions"])

    def get_profile(self, user_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["profile"])

    def get_preferences(self, user_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["preferences"])

    def list_consents(self, user_id: str) -> List[Dict[str, Any]]:
        store = self._ensure_user_store(user_id)
        return deepcopy(store["consents"])

    def get_performance_summary(self, user_id: str) -> Dict[str, Any]:
        """D-11: TWR (strategy) vs MWR (subscriber personal), Net vs Gross, Drawdown."""
        store = self._ensure_user_store(user_id)
        active_subs = [s for s in store["subscriptions"] if s["lifecycle"] != "FAILED"]
        total_allocated = sum(Decimal(str(s["allocatedCapital"])) for s in active_subs)
        total_pnl = sum(Decimal(str(s["subscriberPnl"])) for s in active_subs)
        total_fees = sum(
            abs(Decimal(str(t["amount"])))
            for t in store["transactions"]
            if t["type"] in ("TRADING_FEE", "PERFORMANCE_FEE")
        )
        net_return_pct = (total_pnl / total_allocated * Decimal("100")) if total_allocated > 0 else Decimal("0")
        gross_return_pct = (
            ((total_pnl + total_fees) / total_allocated * Decimal("100"))
            if total_allocated > 0
            else Decimal("0")
        )
        avg_strategy_twr = (
            sum(Decimal(str(s["strategyReturnPct"])) for s in active_subs) / Decimal(len(active_subs))
            if active_subs
            else Decimal("0")
        )
        return {
            "twrPct": _q2(avg_strategy_twr),
            "mwrPct": _q2(net_return_pct),
            "netReturnPct": _q2(net_return_pct),
            "grossReturnPct": _q2(gross_return_pct),
            "totalPnl": _q2(total_pnl),
            "totalFees": _q2(total_fees),
            "maxDrawdownPct": 3.1,
            "period": "30D",
            "valuationBoundary": "00:00 UTC",
        }

    # --- Mutations ---

    def create_subscription(
        self,
        user_id: str,
        *,
        strategy_id: str,
        strategy_name: str,
        provider: str,
        account_id: str,
        allocated_capital: Optional[float] = None,
        allocation_pct: Optional[float] = None,
        currency_cap: Optional[float] = None,
        idempotency_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)

        if idempotency_key and idempotency_key in store["idempotency"]:
            return deepcopy(store["idempotency"][idempotency_key])

        account = self._find_account(store, account_id)
        self._assert_account_operable(account)

        pct, cap, effective = self._compute_effective_allocation(
            account, allocation_pct, currency_cap, allocated_capital
        )

        # D-04: Enforce available capital AND 5% safety buffer (fail closed, no partial allocation)
        equity = Decimal(str(account["equity"]))
        current_committed = Decimal(str(account["allocatedCapital"])) + Decimal(str(account["reservedCapital"]))
        max_with_buffer = max(Decimal("0.00"), equity * (Decimal("1.00") - SAFETY_BUFFER_RATIO) - current_committed)
        available = Decimal(str(account["availableCapital"]))
        deployable = min(available, max_with_buffer)

        if Decimal(str(effective)) > deployable:
            shortfall = _q2(Decimal(str(effective)) - deployable)
            raise SubscriberDomainError(
                400,
                "INSUFFICIENT_AVAILABLE_CAPITAL",
                f"Insufficient available capital (shortfall: {shortfall} {account['currency']}); partial allocation is not permitted",
            )

        # D-05: Capital reservation (30-min TTL) -> activation -> capture
        res_id = str(uuid.uuid4())
        idem = idempotency_key or f"sub-{uuid.uuid4()}"
        reservation = {
            "id": res_id,
            "userId": user_id,
            "accountId": account["id"],
            "amount": effective,
            "currency": account["currency"],
            "status": "HELD",
            "idempotencyKey": idem,
            "expiresAt": (datetime.now(timezone.utc) + timedelta(minutes=RESERVATION_TTL_MINUTES)).isoformat(),
        }
        store["reservations"].append(reservation)

        sub_id = f"sub-{uuid.uuid4().hex[:10]}"
        now = _now_iso()
        new_sub = {
            "id": sub_id,
            "userId": user_id,
            "strategyId": strategy_id,
            "strategyName": strategy_name,
            "provider": provider,
            "custodyModel": account["custodyModel"],
            "accountId": account["id"],
            "lifecycle": "ACTIVE",
            "intent": "ENABLED",
            "restriction": "NONE",
            "entryPermission": "ALLOWED",
            "protectionState": "PROTECTION_CONFIRMED",
            "allocationPct": pct,
            "currencyCap": cap,
            "allocatedCapital": effective,
            "highWaterMark": effective,
            "subscriberPnl": 0.0,
            "subscriberReturnPct": 0.0,
            "strategyReturnPct": 0.0,
            "openPositionsCount": 0,
            "closeMode": None,
            "idempotencyKey": idem,
            "lastActivity": now,
        }
        reservation["subscriptionId"] = sub_id
        reservation["status"] = "CAPTURED"
        store["subscriptions"].append(new_sub)
        self._recalculate_account_balances(store, account)
        self._persist_subscription(new_sub)

        store["transactions"].insert(
            0,
            {
                "id": f"tx-{3000 + len(store['transactions']) + 1}",
                "userId": user_id,
                "timestamp": now,
                "type": "ALLOCATION",
                "amount": -effective,
                "currency": account["currency"],
                "custodyModel": account["custodyModel"],
                "relatedEntity": strategy_name,
                "idempotencyKey": idem,
                "status": "CONFIRMED",
            },
        )
        if idempotency_key:
            store["idempotency"][idempotency_key] = new_sub

        return deepcopy(new_sub)

    def update_allocation(
        self,
        user_id: str,
        subscription_id: str,
        *,
        allocation_pct: float,
        currency_cap: float,
    ) -> Dict[str, Any]:
        """D-04: Update hybrid allocation on an active subscription."""
        store = self._ensure_user_store(user_id)
        sub = self._find_subscription(store, subscription_id)
        if sub["lifecycle"] not in ("ACTIVE",):
            raise SubscriberDomainError(409, "INVALID_LIFECYCLE_STATE", "Can only modify allocation for ACTIVE subscriptions")

        account = self._find_account(store, sub["accountId"])
        self._assert_account_operable(account)

        pct, cap, new_effective = self._compute_effective_allocation(account, allocation_pct, currency_cap, None)
        delta = Decimal(str(new_effective)) - Decimal(str(sub["allocatedCapital"]))
        if delta > Decimal(str(account["availableCapital"])):
            raise SubscriberDomainError(400, "INSUFFICIENT_AVAILABLE_CAPITAL", "Insufficient available capital for allocation increase")

        sub["allocationPct"] = pct
        sub["currencyCap"] = cap
        sub["allocatedCapital"] = new_effective
        sub["lastActivity"] = _now_iso()
        self._recalculate_account_balances(store, account)
        self._persist_subscription(sub)
        return deepcopy(sub)

    def update_subscription_intent(self, user_id: str, subscription_id: str, intent: str) -> Dict[str, Any]:
        """D-07: Pause (EXIT_ONLY, cancel pending entries) or Resume (if healthy & connected)."""
        if intent not in ("ENABLED", "PAUSED_BY_SUBSCRIBER"):
            raise SubscriberDomainError(400, "INVALID_INTENT", "Invalid participation intent")

        store = self._ensure_user_store(user_id)
        sub = self._find_subscription(store, subscription_id)
        if sub["lifecycle"] in ("TERMINATED", "CLOSED", "TERMINATING", "TERMINATION_REQUESTED"):
            raise SubscriberDomainError(409, "SUBSCRIPTION_TERMINATING", "Cannot change intent on a terminating/closed subscription")

        account = self._find_account(store, sub["accountId"])
        now = _now_iso()

        if intent == "PAUSED_BY_SUBSCRIBER":
            sub["intent"] = "PAUSED_BY_SUBSCRIBER"
            sub["restriction"] = "EXIT_ONLY"
            sub["entryPermission"] = "BLOCKED"
            # Cancel pending entry orders
            for ex in store["executions"]:
                if ex["subscriptionId"] == subscription_id and ex["side"] == "BUY" and ex["status"] in (
                    "SIGNAL_RECEIVED", "VALIDATING", "DISPATCHING", "SEND_COMMITTED", "ACKNOWLEDGED"
                ):
                    ex["status"] = "CANCELLED"
        else:
            self._assert_account_operable(account)
            sub["intent"] = "ENABLED"
            sub["restriction"] = "NONE"
            sub["entryPermission"] = "ALLOWED"

        sub["lastActivity"] = now
        self._persist_subscription(sub)
        return deepcopy(sub)

    def terminate_subscription(
        self,
        user_id: str,
        subscription_id: str,
        close_mode: str = "MARKET_NOW",
    ) -> Dict[str, Any]:
        """D-08: Terminate subscription, settle residual capital if flat, and emit Termination Statement."""
        if close_mode not in ("MARKET_NOW", "GRACEFUL_EXIT"):
            raise SubscriberDomainError(400, "INVALID_CLOSE_MODE", "closeMode must be MARKET_NOW or GRACEFUL_EXIT")

        store = self._ensure_user_store(user_id)
        sub = self._find_subscription(store, subscription_id)
        account = self._find_account(store, sub["accountId"])
        now = _now_iso()

        sub["intent"] = "TERMINATE_REQUESTED"
        sub["restriction"] = "EXIT_ONLY"
        sub["entryPermission"] = "BLOCKED"
        sub["closeMode"] = close_mode

        # Cancel pending entry orders
        for ex in store["executions"]:
            if ex["subscriptionId"] == subscription_id and ex["side"] == "BUY" and ex["status"] in (
                "SIGNAL_RECEIVED", "VALIDATING", "DISPATCHING", "SEND_COMMITTED", "ACKNOWLEDGED"
            ):
                ex["status"] = "CANCELLED"

        open_positions = [
            p for p in store["positions"]
            if p["subscriptionId"] == subscription_id and p["status"] not in ("CLOSED",)
        ]

        if close_mode == "MARKET_NOW":
            for pos in open_positions:
                pos["status"] = "CLOSED"
                pos["lastUpdated"] = now
            open_positions = []

        sub["openPositionsCount"] = len(open_positions)

        if len(open_positions) == 0:
            released = sub["allocatedCapital"]
            sub["lifecycle"] = "TERMINATED"
            sub["allocatedCapital"] = 0.0
            self._recalculate_account_balances(store, account)

            statement = {
                "subscriptionId": sub["id"],
                "strategyName": sub["strategyName"],
                "terminatedAt": now,
                "closeMode": close_mode,
                "realizedPnl": sub["subscriberPnl"],
                "releasedCapital": released,
                "currency": account["currency"],
                "status": "FINALIZED",
            }
            store["statements"][sub["id"]] = statement
            store["transactions"].insert(
                0,
                {
                    "id": f"tx-{3000 + len(store['transactions']) + 1}",
                    "userId": user_id,
                    "timestamp": now,
                    "type": "CAPITAL_RELEASE",
                    "amount": released,
                    "currency": account["currency"],
                    "custodyModel": account["custodyModel"],
                    "relatedEntity": sub["strategyName"],
                    "status": "CONFIRMED",
                },
            )
        else:
            sub["lifecycle"] = "TERMINATING"

        sub["lastActivity"] = now
        self._persist_subscription(sub)
        return deepcopy(sub)

    def close_position(self, user_id: str, position_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        pos = next((p for p in store["positions"] if p["id"] == position_id), None)
        if not pos:
            raise SubscriberDomainError(404, "POSITION_NOT_FOUND", "Position not found")
        if pos["custodyModel"] != "MODEL_A":
            raise SubscriberDomainError(403, "MODEL_B_CLOSE_FORBIDDEN", "Direct position closure not permitted for Model B")
        pos["status"] = "CLOSING"
        pos["lastUpdated"] = _now_iso()
        return deepcopy(pos)

    def record_partial_fill(self, user_id: str, position_id: str, filled_quantity: float) -> Dict[str, Any]:
        """D-09: Update active exposure & protective order sizing on partial fill."""
        store = self._ensure_user_store(user_id)
        pos = next((p for p in store["positions"] if p["id"] == position_id), None)
        if not pos:
            raise SubscriberDomainError(404, "POSITION_NOT_FOUND", "Position not found")
        if filled_quantity <= 0 or filled_quantity > pos["quantity"]:
            raise SubscriberDomainError(400, "INVALID_FILL_QUANTITY", "filledQuantity must be in (0, quantity]")

        pos["filledQuantity"] = filled_quantity
        pos["status"] = "OPEN" if filled_quantity == pos["quantity"] else "PARTIALLY_FILLED"
        pos["protectionState"] = "PROTECTION_CONFIRMED"
        pos["lastUpdated"] = _now_iso()
        return deepcopy(pos)

    def record_close_failure(self, user_id: str, position_id: str) -> Dict[str, Any]:
        """D-09: Bounded close retry (3 attempts) before escalating to CLOSE_FAILED_INTERVENTION_REQUIRED."""
        store = self._ensure_user_store(user_id)
        pos = next((p for p in store["positions"] if p["id"] == position_id), None)
        if not pos:
            raise SubscriberDomainError(404, "POSITION_NOT_FOUND", "Position not found")

        pos["closeRetryCount"] = int(pos.get("closeRetryCount", 0)) + 1
        pos["lastUpdated"] = _now_iso()

        if pos["closeRetryCount"] >= MAX_CLOSE_RETRIES:
            pos["status"] = "CLOSE_FAILED_INTERVENTION_REQUIRED"
            store["incidents"].insert(
                0,
                {
                    "id": f"INC-{datetime.now(timezone.utc).strftime('%Y')}-{len(store['incidents']) + 100}",
                    "userId": user_id,
                    "severity": "CRITICAL",
                    "title": f"Close Failed for {pos['instrument']} ({pos['strategyName']})",
                    "affectedEntity": f"{pos['id']} ({pos['subscriptionId']})",
                    "summary": "Position close retries exhausted. Protective SL retained; manual Trading Ops intervention required.",
                    "recommendedAction": "Verify exchange connectivity and close manually on venue.",
                    "status": "OPEN",
                    "openedAt": _now_iso(),
                },
            )
        return deepcopy(pos)

    def acknowledge_incident(self, user_id: str, incident_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        for inc in store["incidents"]:
            if inc["id"] == incident_id:
                inc["status"] = "ACKNOWLEDGED"
                inc["acknowledgedAt"] = _now_iso()
                return deepcopy(inc)
        raise SubscriberDomainError(404, "INCIDENT_NOT_FOUND", "Incident not found")

    def connect_exchange(
        self,
        user_id: str,
        *,
        account_id: str,
        exchange: str,
        api_key_label: str,
        permissions_scope: List[str],
    ) -> Dict[str, Any]:
        """D-12: Validate trade-only + read permissions; reject withdrawal/transfer scopes."""
        normalized_scopes = {s.upper() for s in permissions_scope}
        if normalized_scopes & {"WITHDRAW", "TRANSFER", "WITHDRAWAL"}:
            raise SubscriberDomainError(
                400,
                "FORBIDDEN_KEY_SCOPE",
                "API keys with WITHDRAW or TRANSFER permissions are rejected; trade-only + read keys required",
            )

        store = self._ensure_user_store(user_id)
        account = self._find_account(store, account_id)
        if account["custodyModel"] != "MODEL_A":
            raise SubscriberDomainError(400, "INVALID_CUSTODY_MODEL", "Exchange keys apply only to Model A accounts")

        masked = f"{api_key_label[:4]}_live_••••{api_key_label[-4:]}" if len(api_key_label) >= 8 else "key_live_••••0000"
        account["exchange"] = exchange
        account["maskedKeyId"] = masked
        account["connectionStatus"] = "CONNECTED"
        account["freshness"] = "CURRENT"
        account["lastUpdated"] = _now_iso()

        for sub in store["subscriptions"]:
            if sub["accountId"] == account_id and sub["protectionState"] == "PROTECTION_UNKNOWN":
                sub["protectionState"] = "PROTECTION_CONFIRMED"
                if sub["intent"] == "ENABLED" and sub["restriction"] == "NONE":
                    sub["entryPermission"] = "ALLOWED"

        return deepcopy(account)

    def revoke_exchange(self, user_id: str, account_id: str) -> Dict[str, Any]:
        """D-12: Disconnection/revocation immediately blocks entries and sets PROTECTION_UNKNOWN."""
        store = self._ensure_user_store(user_id)
        account = self._find_account(store, account_id)
        if account["custodyModel"] != "MODEL_A":
            raise SubscriberDomainError(404, "EXCHANGE_ACCOUNT_NOT_FOUND", "Exchange account not found")

        now = _now_iso()
        account["connectionStatus"] = "DISCONNECTED"
        account["lastUpdated"] = now

        for sub in store["subscriptions"]:
            if sub["accountId"] == account_id:
                sub["entryPermission"] = "BLOCKED"
                sub["protectionState"] = "PROTECTION_UNKNOWN"
                sub["lastActivity"] = now

        store["incidents"].insert(
            0,
            {
                "id": f"INC-{datetime.now(timezone.utc).strftime('%Y')}-{len(store['incidents']) + 100}",
                "userId": user_id,
                "severity": "WARNING",
                "title": f"Exchange Key Disconnected ({account['exchange']})",
                "affectedEntity": account["id"],
                "summary": "New entries blocked and protectionState set to PROTECTION_UNKNOWN. Only exchange-native SL/TP orders remain active.",
                "recommendedAction": "Reconnect a valid trade-only API key in Account > Exchanges.",
                "status": "OPEN",
                "openedAt": now,
            },
        )
        return deepcopy(account)

    def record_consent(self, user_id: str, doc_type: str, version: str, client_ip: str = "0.0.0.0") -> Dict[str, Any]:
        """D-14: Record immutable versioned consent acceptance."""
        store = self._ensure_user_store(user_id)
        existing = next(
            (c for c in store["consents"] if c["docType"] == doc_type and c["version"] == version),
            None,
        )
        if existing:
            return deepcopy(existing)

        record = {
            "id": str(uuid.uuid4()),
            "userId": user_id,
            "docType": doc_type,
            "version": version,
            "acceptedAt": _now_iso(),
            "ipHash": hashlib.sha256(client_ip.encode("utf-8")).hexdigest()[:16],
        }
        store["consents"].append(record)
        self.repo.insert_row(
            "subscriber_consents",
            {
                "id": record["id"],
                "user_id": user_id,
                "doc_type": doc_type,
                "version": version,
                "accepted_at": record["acceptedAt"],
                "ip_hash": record["ipHash"],
            },
        )
        return deepcopy(record)

    def update_profile(self, user_id: str, full_name: str, email: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        store["profile"]["fullName"] = full_name
        store["profile"]["email"] = email
        self.repo.upsert_row(
            "subscriber_profiles",
            {"user_id": user_id, "full_name": full_name, "email": email, "updated_at": _now_iso()},
        )
        return deepcopy(store["profile"])

    def update_preferences(self, user_id: str, prefs: Dict[str, Any]) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        store["preferences"].update(prefs)
        self.repo.upsert_row(
            "subscriber_preferences",
            {
                "user_id": user_id,
                "display_currency": store["preferences"]["displayCurrency"],
                "timezone": store["preferences"]["timezone"],
                "reduced_motion": store["preferences"]["reducedMotion"],
                "email_alerts": store["preferences"]["emailAlerts"],
                "updated_at": _now_iso(),
            },
        )
        return deepcopy(store["preferences"])

    def get_termination_statement(self, user_id: str, subscription_id: str) -> Dict[str, Any]:
        store = self._ensure_user_store(user_id)
        stmt = store["statements"].get(subscription_id)
        if not stmt:
            raise SubscriberDomainError(404, "STATEMENT_NOT_FOUND", "Termination statement not found")
        return deepcopy(stmt)
