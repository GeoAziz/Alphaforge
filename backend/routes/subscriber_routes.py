from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import BaseModel, Field

from database.db import Database
from firebase_config import verify_firebase_token
from services.subscriber_service import SubscriberDomainError, SubscriberService

router = APIRouter(prefix="/v1/subscriber", tags=["Subscriber"])
_service: Optional[SubscriberService] = None


def get_subscriber_service() -> SubscriberService:
    global _service
    if _service is None:
        try:
            db = Database()
        except Exception:
            db = None
        _service = SubscriberService(db=db)
    return _service


def _raise_http(err: SubscriberDomainError) -> None:
    raise HTTPException(
        status_code=err.status_code,
        detail={"detail": err.detail, "code": err.code},
    )


class CreateSubscriptionRequest(BaseModel):
    strategyId: str
    strategyName: str
    provider: str = "AlphaForge Provider"
    accountId: str
    allocatedCapital: Optional[float] = None
    allocationPct: Optional[float] = Field(default=None, ge=1, le=100)
    currencyCap: Optional[float] = None
    idempotencyKey: Optional[str] = None


class UpdateAllocationRequest(BaseModel):
    allocationPct: float = Field(..., ge=1, le=100)
    currencyCap: float = Field(..., gt=0)


class UpdateSubscriptionIntentRequest(BaseModel):
    intent: str


class TerminateSubscriptionRequest(BaseModel):
    closeMode: str = "MARKET_NOW"


class PartialFillRequest(BaseModel):
    filledQuantity: float = Field(..., gt=0)


class ConnectExchangeRequest(BaseModel):
    accountId: str
    exchange: str
    apiKeyLabel: str
    permissionsScope: List[str] = Field(default_factory=lambda: ["READ", "TRADE"])


class RecordConsentRequest(BaseModel):
    docType: str
    version: str


class UpdateProfileRequest(BaseModel):
    fullName: str
    email: str


class UpdatePreferencesRequest(BaseModel):
    displayCurrency: str
    timezone: str
    reducedMotion: bool
    emailAlerts: bool


@router.get("/status")
def get_subscriber_status(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return {
        "mode": "LIVE_DB" if service.is_live_db else "SANDBOX_SEED",
        "authoritative": service.is_live_db,
        "userId": user_id,
    }


@router.get("/accounts")
def list_accounts(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_accounts(user_id)


@router.get("/subscriptions")
def list_subscriptions(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_subscriptions(user_id)


@router.get("/subscriptions/{subscription_id}")
def get_subscription(
    subscription_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.get_subscription(user_id, subscription_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.post("/subscriptions", status_code=201)
def create_subscription(
    payload: CreateSubscriptionRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.create_subscription(
            user_id,
            strategy_id=payload.strategyId,
            strategy_name=payload.strategyName,
            provider=payload.provider,
            account_id=payload.accountId,
            allocated_capital=payload.allocatedCapital,
            allocation_pct=payload.allocationPct,
            currency_cap=payload.currencyCap,
            idempotency_key=payload.idempotencyKey,
        )
    except SubscriberDomainError as err:
        _raise_http(err)


@router.patch("/subscriptions/{subscription_id}/allocation")
def update_subscription_allocation(
    subscription_id: str,
    payload: UpdateAllocationRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.update_allocation(
            user_id,
            subscription_id,
            allocation_pct=payload.allocationPct,
            currency_cap=payload.currencyCap,
        )
    except SubscriberDomainError as err:
        _raise_http(err)


@router.patch("/subscriptions/{subscription_id}")
def update_subscription_intent(
    subscription_id: str,
    payload: UpdateSubscriptionIntentRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.update_subscription_intent(user_id, subscription_id, payload.intent)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.post("/subscriptions/{subscription_id}/terminate")
def terminate_subscription(
    subscription_id: str,
    payload: Optional[TerminateSubscriptionRequest] = None,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    close_mode = payload.closeMode if payload else "MARKET_NOW"
    try:
        return service.terminate_subscription(user_id, subscription_id, close_mode=close_mode)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.get("/subscriptions/{subscription_id}/statement")
def get_termination_statement(
    subscription_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.get_termination_statement(user_id, subscription_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.get("/positions")
def list_positions(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_positions(user_id)


@router.get("/positions/{position_id}")
def get_position(
    position_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.get_position(user_id, position_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.post("/positions/{position_id}/close")
def close_position(
    position_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.close_position(user_id, position_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.post("/positions/{position_id}/fill")
def record_partial_fill(
    position_id: str,
    payload: PartialFillRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.record_partial_fill(user_id, position_id, payload.filledQuantity)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.get("/executions")
def list_executions(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_executions(user_id)


@router.get("/incidents")
def list_incidents(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_incidents(user_id)


@router.patch("/incidents/{incident_id}/acknowledge")
def acknowledge_incident(
    incident_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.acknowledge_incident(user_id, incident_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.get("/transactions")
def list_transactions(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_transactions(user_id)


@router.get("/performance")
def get_performance_summary(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.get_performance_summary(user_id)


@router.post("/exchanges/connect")
def connect_exchange(
    payload: ConnectExchangeRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.connect_exchange(
            user_id,
            account_id=payload.accountId,
            exchange=payload.exchange,
            api_key_label=payload.apiKeyLabel,
            permissions_scope=payload.permissionsScope,
        )
    except SubscriberDomainError as err:
        _raise_http(err)


@router.post("/exchanges/{account_id}/revoke")
def revoke_exchange(
    account_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    try:
        return service.revoke_exchange(user_id, account_id)
    except SubscriberDomainError as err:
        _raise_http(err)


@router.get("/consents")
def list_consents(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.list_consents(user_id)


@router.post("/consents", status_code=201)
def record_consent(
    payload: RecordConsentRequest,
    request: Request,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    client_ip = request.client.host if request.client else "0.0.0.0"
    return service.record_consent(user_id, payload.docType, payload.version, client_ip=client_ip)


@router.get("/statements/{statement_id}/download")
def download_statement(
    statement_id: str,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    accounts = service.list_accounts(user_id)
    perf = service.get_performance_summary(user_id)
    lines = [
        f"AlphaForge Subscriber Statement ({statement_id})",
        f"Subscriber UID: {user_id}",
        f"Generated: {datetime.now(timezone.utc).isoformat()}",
        f"30D TWR (Strategy): {perf['twrPct']}% | MWR (Personal): {perf['mwrPct']}%",
    ]
    for acc in accounts:
        lines.append(
            f"{acc['custodyModel']} | {acc['label']}: Equity {acc['equity']:.2f} {acc['currency']} (Available: {acc['availableCapital']:.2f})"
        )
    return Response(
        content="\n".join(lines) + "\n",
        media_type="text/plain",
        headers={"Content-Disposition": f'attachment; filename="{statement_id}.txt"'},
    )


@router.get("/profile")
def get_profile(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.get_profile(user_id)


@router.put("/profile")
def update_profile(
    payload: UpdateProfileRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.update_profile(user_id, payload.fullName, payload.email)


@router.get("/preferences")
def get_preferences(
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.get_preferences(user_id)


@router.put("/preferences")
def update_preferences(
    payload: UpdatePreferencesRequest,
    user_id: str = Depends(verify_firebase_token),
    service: SubscriberService = Depends(get_subscriber_service),
):
    return service.update_preferences(user_id, payload.model_dump())
