import { getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  AccountContext,
  ConsentRecord,
  LedgerTransaction,
  PerformanceSummary,
  SubscriberExecution,
  SubscriberIncident,
  SubscriberPosition,
  SubscriberSubscription,
  TerminationStatement,
} from './types';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' ? `http://${window.location.hostname}:8000` : 'http://localhost:8000');

export class SubscriberApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, detail: string) {
    super(detail);
    this.status = status;
    this.code = code;
  }
}

async function getBearerToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    if (!getApps().length) return null;
    const auth = getAuth(getApp());
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getBearerToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const raw = await res.text().catch(() => '');
    try {
      const parsed = JSON.parse(raw);
      const detailObj = parsed?.detail && typeof parsed.detail === 'object' ? parsed.detail : parsed;
      throw new SubscriberApiError(
        res.status,
        detailObj?.code || `HTTP_${res.status}`,
        detailObj?.detail || parsed?.message || res.statusText,
      );
    } catch (err) {
      if (err instanceof SubscriberApiError) throw err;
      throw new SubscriberApiError(res.status, `HTTP_${res.status}`, raw || res.statusText);
    }
  }
  return res.json();
}

export const subscriberApi = {
  getStatus: () =>
    apiFetch<{ mode: 'LIVE_DB' | 'SANDBOX_SEED'; authoritative: boolean; userId: string }>('/v1/subscriber/status'),
  getAccounts: () => apiFetch<AccountContext[]>('/v1/subscriber/accounts'),
  getSubscriptions: () => apiFetch<SubscriberSubscription[]>('/v1/subscriber/subscriptions'),
  getSubscription: (id: string) => apiFetch<SubscriberSubscription>(`/v1/subscriber/subscriptions/${id}`),
  createSubscription: (payload: {
    strategyId: string;
    strategyName: string;
    provider?: string;
    accountId: string;
    allocatedCapital?: number;
    allocationPct?: number;
    currencyCap?: number;
    idempotencyKey?: string;
  }) =>
    apiFetch<SubscriberSubscription>('/v1/subscriber/subscriptions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateAllocation: (id: string, payload: { allocationPct: number; currencyCap: number }) =>
    apiFetch<SubscriberSubscription>(`/v1/subscriber/subscriptions/${id}/allocation`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  updateSubscriptionIntent: (id: string, intent: 'ENABLED' | 'PAUSED_BY_SUBSCRIBER') =>
    apiFetch<SubscriberSubscription>(`/v1/subscriber/subscriptions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ intent }),
    }),
  terminateSubscription: (id: string, closeMode: 'MARKET_NOW' | 'GRACEFUL_EXIT' = 'MARKET_NOW') =>
    apiFetch<SubscriberSubscription>(`/v1/subscriber/subscriptions/${id}/terminate`, {
      method: 'POST',
      body: JSON.stringify({ closeMode }),
    }),
  getTerminationStatement: (id: string) =>
    apiFetch<TerminationStatement>(`/v1/subscriber/subscriptions/${id}/statement`),
  getPositions: () => apiFetch<SubscriberPosition[]>('/v1/subscriber/positions'),
  getPosition: (id: string) => apiFetch<SubscriberPosition>(`/v1/subscriber/positions/${id}`),
  closePosition: (id: string) =>
    apiFetch<SubscriberPosition>(`/v1/subscriber/positions/${id}/close`, {
      method: 'POST',
    }),
  getExecutions: () => apiFetch<SubscriberExecution[]>('/v1/subscriber/executions'),
  getIncidents: () => apiFetch<SubscriberIncident[]>('/v1/subscriber/incidents'),
  acknowledgeIncident: (id: string) =>
    apiFetch<SubscriberIncident>(`/v1/subscriber/incidents/${id}/acknowledge`, {
      method: 'PATCH',
    }),
  getTransactions: () => apiFetch<LedgerTransaction[]>('/v1/subscriber/transactions'),
  getPerformance: () => apiFetch<PerformanceSummary>('/v1/subscriber/performance'),
  connectExchange: (payload: {
    accountId: string;
    exchange: string;
    apiKeyLabel: string;
    permissionsScope: string[];
  }) =>
    apiFetch<AccountContext>('/v1/subscriber/exchanges/connect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  revokeExchange: (accountId: string) =>
    apiFetch<AccountContext>(`/v1/subscriber/exchanges/${accountId}/revoke`, {
      method: 'POST',
    }),
  listConsents: () => apiFetch<ConsentRecord[]>('/v1/subscriber/consents'),
  recordConsent: (payload: { docType: string; version: string }) =>
    apiFetch<ConsentRecord>('/v1/subscriber/consents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStatementDownloadUrl: (statementId: string) =>
    `${API_BASE}/v1/subscriber/statements/${statementId}/download`,
  getProfile: () =>
    apiFetch<{
      fullName: string;
      email: string;
      role: string;
      modelAEligibility: string;
      modelBEligibility: string;
    }>('/v1/subscriber/profile'),
  updateProfile: (payload: { fullName: string; email: string }) =>
    apiFetch<{
      fullName: string;
      email: string;
      role: string;
      modelAEligibility: string;
      modelBEligibility: string;
    }>('/v1/subscriber/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getPreferences: () =>
    apiFetch<{
      displayCurrency: string;
      timezone: string;
      reducedMotion: boolean;
      emailAlerts: boolean;
    }>('/v1/subscriber/preferences'),
  updatePreferences: (payload: {
    displayCurrency: string;
    timezone: string;
    reducedMotion: boolean;
    emailAlerts: boolean;
  }) =>
    apiFetch<{
      displayCurrency: string;
      timezone: string;
      reducedMotion: boolean;
      emailAlerts: boolean;
    }>('/v1/subscriber/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  getStrategies: () =>
    apiFetch<Array<{
      id: string;
      name: string;
      creator: string;
      category: string;
      sharpe: number;
      maxDrawdownPct: number;
      return30dPct: number;
      capacityRemainingUsd: number;
    }>>('/v1/subscriber/strategies'),
  getSignals: () =>
    apiFetch<Array<{
      id: string;
      strategyId: string;
      instrument: string;
      direction: 'LONG' | 'SHORT' | 'FLAT';
      confidence: number;
      timestamp: string;
      status: string;
    }>>('/v1/subscriber/signals'),
  getStatements: () =>
    apiFetch<Array<{
      id: string;
      period: string;
      status: 'RECONCILED' | 'PENDING_REVIEW';
      netReturnPct: number;
      endingEquityUsd: number;
    }>>('/v1/subscriber/statements'),
  getNotifications: () =>
    apiFetch<Array<{
      id: string;
      title: string;
      body: string;
      time: string;
      unread: boolean;
      tone: 'teal' | 'amber' | 'red';
    }>>('/v1/subscriber/notifications'),
  getExchanges: () =>
    apiFetch<Array<{
      id: string;
      venue: string;
      label: string;
      status: 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
      permissions: string[];
    }>>('/v1/subscriber/exchanges'),
};
