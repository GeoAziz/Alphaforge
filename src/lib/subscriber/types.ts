export type CustodyModel = 'MODEL_A' | 'MODEL_B';

export type SubscriptionLifecycle =
  | 'DRAFT'
  | 'PENDING'
  | 'PENDING_APPROVAL'
  | 'PROVISIONING'
  | 'ACTIVE'
  | 'TERMINATION_REQUESTED'
  | 'TERMINATING'
  | 'TERMINATED'
  | 'CLOSED'
  | 'FAILED';

export type ParticipationIntent =
  | 'ENABLED'
  | 'PAUSED_BY_SUBSCRIBER'
  | 'PAUSED_BY_SYSTEM'
  | 'TERMINATE_REQUESTED';

export type PlatformRestriction =
  | 'NONE'
  | 'PAUSED_BY_PLATFORM'
  | 'EXIT_ONLY'
  | 'SUSPENDED';

export type EntryPermission = 'ALLOWED' | 'BLOCKED';

export type PositionProtectionState =
  | 'PROTECTION_CONFIRMED'
  | 'PROTECTION_DEGRADED'
  | 'PROTECTION_UNKNOWN'
  | 'PROTECTION_UNAVAILABLE';

export type DataFreshness = 'CURRENT' | 'DELAYED' | 'STALE' | 'UNKNOWN';

export type ExecutionStatus =
  | 'SIGNAL_RECEIVED'
  | 'VALIDATING'
  | 'DISPATCHING'
  | 'SEND_COMMITTED'
  | 'ACKNOWLEDGED'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCEL_PENDING'
  | 'CANCELLED'
  | 'REJECTED'
  | 'FAILED'
  | 'UNKNOWN';

export interface AccountContext {
  id: string;
  label: string;
  custodyModel: CustodyModel;
  exchange?: string;
  maskedKeyId?: string;
  connectionStatus?: 'CONNECTED' | 'DISCONNECTED' | 'PERMISSION_INSUFFICIENT';
  poolId?: string;
  poolNav?: number;
  poolUnits?: number;
  currency: string;
  equity: number;
  availableCapital: number;
  allocatedCapital: number;
  reservedCapital: number;
  lastUpdated: string;
  freshness: DataFreshness;
}

export interface SubscriberSubscription {
  id: string;
  strategyId: string;
  strategyName: string;
  provider: string;
  custodyModel: CustodyModel;
  accountId: string;
  lifecycle: SubscriptionLifecycle;
  intent: ParticipationIntent;
  restriction: PlatformRestriction;
  entryPermission: EntryPermission;
  protectionState: PositionProtectionState;
  allocationPct?: number;
  currencyCap?: number;
  allocatedCapital: number;
  highWaterMark?: number;
  subscriberPnl: number;
  subscriberReturnPct: number;
  strategyReturnPct: number;
  openPositionsCount: number;
  closeMode?: 'MARKET_NOW' | 'GRACEFUL_EXIT' | null;
  lastActivity: string;
}

export interface PerformanceSummary {
  twrPct: number;
  mwrPct: number;
  netReturnPct: number;
  grossReturnPct: number;
  totalPnl: number;
  totalFees: number;
  maxDrawdownPct: number;
  period: string;
  valuationBoundary: string;
}

export interface TerminationStatement {
  subscriptionId: string;
  strategyName: string;
  terminatedAt: string;
  closeMode: 'MARKET_NOW' | 'GRACEFUL_EXIT';
  realizedPnl: number;
  releasedCapital: number;
  currency: string;
  status: string;
}

export interface ConsentRecord {
  id: string;
  docType: string;
  version: string;
  acceptedAt: string;
  ipHash: string;
}

export interface SubscriberPosition {
  id: string;
  subscriptionId: string;
  strategyName: string;
  custodyModel: CustodyModel;
  accountId: string;
  instrument: string;
  direction: 'LONG' | 'SHORT';
  quantity: number;
  entryPrice: number;
  currentPrice: number;
  unrealizedPnl: number;
  realizedPnl: number;
  feesAndFunding: number;
  stopLoss?: number;
  takeProfit?: number;
  protectionState: PositionProtectionState;
  status: 'OPEN' | 'EXIT_ONLY' | 'CLOSING' | 'CLOSED' | 'RECONCILIATION_REQUIRED';
  lastUpdated: string;
}

export interface SubscriberExecution {
  id: string;
  correlationId: string;
  signalId: string;
  subscriptionId: string;
  strategyName: string;
  instrument: string;
  side: 'BUY' | 'SELL';
  orderType: string;
  requestedQty: number;
  filledQty: number;
  avgFillPrice: number | null;
  fees: number;
  status: ExecutionStatus;
  timestamp: string;
}

export interface SubscriberIncident {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'WARNING' | 'INFO';
  title: string;
  affectedEntity: string;
  summary: string;
  recommendedAction: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  openedAt: string;
}

export interface LedgerTransaction {
  id: string;
  timestamp: string;
  type:
    | 'DEPOSIT'
    | 'WITHDRAWAL'
    | 'ALLOCATION'
    | 'DEALLOCATION'
    | 'TRADING_FEE'
    | 'PLATFORM_FEE'
    | 'FUNDING'
    | 'POOL_CONTRIBUTION'
    | 'POOL_REDEMPTION'
    | 'ADJUSTMENT';
  amount: number;
  currency: string;
  custodyModel: CustodyModel;
  relatedEntity: string;
  status: 'CONFIRMED' | 'PENDING' | 'FAILED' | 'REVERSED';
}
