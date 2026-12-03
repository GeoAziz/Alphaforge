'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getApps, getApp } from 'firebase/app';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import {
  AccountContext,
  LedgerTransaction,
  PerformanceSummary,
  SubscriberExecution,
  SubscriberIncident,
  SubscriberPosition,
  SubscriberSubscription,
} from '@/lib/subscriber/types';
import {
  MOCK_ACCOUNTS,
  MOCK_EXECUTIONS,
  MOCK_INCIDENTS,
  MOCK_POSITIONS,
  MOCK_SUBSCRIPTIONS,
  MOCK_TRANSACTIONS,
} from '@/lib/subscriber/mock-data';
import { subscriberApi } from '@/lib/subscriber/api';

const STORAGE_KEY = 'af_subscriber_active_account_id';

interface SubscriberContextValue {
  accounts: AccountContext[];
  activeAccount: AccountContext;
  setActiveAccountId: (id: string) => void;
  subscriptions: SubscriberSubscription[];
  positions: SubscriberPosition[];
  executions: SubscriberExecution[];
  incidents: SubscriberIncident[];
  transactions: LedgerTransaction[];
  performance: PerformanceSummary | null;
  isLoading: boolean;
  isLiveBackend: boolean;
  refresh: () => Promise<void>;
  createSubscription: (payload: {
    strategyId: string;
    strategyName: string;
    provider?: string;
    accountId: string;
    allocationPct: number;
    currencyCap: number;
    idempotencyKey?: string;
  }) => Promise<SubscriberSubscription>;
  updateSubscriptionIntent: (id: string, intent: 'ENABLED' | 'PAUSED_BY_SUBSCRIBER') => Promise<void>;
  updateAllocation: (id: string, allocationPct: number, currencyCap: number) => Promise<void>;
  terminateSubscription: (id: string, closeMode?: 'MARKET_NOW' | 'GRACEFUL_EXIT') => Promise<void>;
  closePosition: (id: string) => Promise<void>;
  acknowledgeIncident: (id: string) => Promise<void>;
}

const SubscriberContext = createContext<SubscriberContextValue | null>(null);

export function SubscriberProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<AccountContext[]>(MOCK_ACCOUNTS);
  const [subscriptions, setSubscriptions] = useState<SubscriberSubscription[]>(MOCK_SUBSCRIPTIONS);
  const [positions, setPositions] = useState<SubscriberPosition[]>(MOCK_POSITIONS);
  const [executions, setExecutions] = useState<SubscriberExecution[]>(MOCK_EXECUTIONS);
  const [incidents, setIncidents] = useState<SubscriberIncident[]>(MOCK_INCIDENTS);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>(MOCK_TRANSACTIONS);
  const [performance, setPerformance] = useState<PerformanceSummary | null>(null);
  const [activeId, setActiveId] = useState<string>(MOCK_ACCOUNTS[0].id);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLiveBackend, setIsLiveBackend] = useState<boolean>(false);

  const refresh = useCallback(async () => {
    setIsLoading(true);
    try {
      const [status, accs, subs, pos, execs, incs, txs, perf] = await Promise.all([
        subscriberApi.getStatus(),
        subscriberApi.getAccounts(),
        subscriberApi.getSubscriptions(),
        subscriberApi.getPositions(),
        subscriberApi.getExecutions(),
        subscriberApi.getIncidents(),
        subscriberApi.getTransactions(),
        subscriberApi.getPerformance(),
      ]);
      if (accs.length > 0) {
        setAccounts(accs);
        setActiveId((prev) => (accs.some((a) => a.id === prev) ? prev : accs[0].id));
      }
      setSubscriptions(subs);
      setPositions(pos);
      setExecutions(execs);
      setIncidents(incs);
      setTransactions(txs);
      setPerformance(perf);
      // Only mark backend as live when backed by authoritative DB (not sandbox seed)
      setIsLiveBackend(status.authoritative === true && status.mode === 'LIVE_DB');
    } catch {
      // Graceful fallback to preview data when unauthenticated or backend offline
      setIsLiveBackend(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (saved && MOCK_ACCOUNTS.some((account) => account.id === saved)) {
      setActiveId(saved);
    }

    if (typeof window === 'undefined' || !getApps().length) {
      void refresh();
      return;
    }

    const auth = getAuth(getApp());
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        void refresh();
      } else {
        setIsLiveBackend(false);
        setIsLoading(false);
      }
    });
    return () => unsubscribe();
  }, [refresh]);

  const handleSetActiveAccountId = (id: string) => {
    if (!accounts.some((account) => account.id === id)) return;
    setActiveId(id);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, id);
    }
  };

  const createSubscription = async (payload: {
    strategyId: string;
    strategyName: string;
    provider?: string;
    accountId: string;
    allocationPct: number;
    currencyCap: number;
    idempotencyKey?: string;
  }) => {
    const created = await subscriberApi.createSubscription(payload);
    await refresh();
    return created;
  };

  const updateSubscriptionIntent = async (id: string, intent: 'ENABLED' | 'PAUSED_BY_SUBSCRIBER') => {
    const updated = await subscriberApi.updateSubscriptionIntent(id, intent);
    setSubscriptions((prev) => prev.map((s) => (s.id === id ? updated : s)));
  };

  const updateAllocation = async (id: string, allocationPct: number, currencyCap: number) => {
    const updated = await subscriberApi.updateAllocation(id, { allocationPct, currencyCap });
    setSubscriptions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    await refresh();
  };

  const terminateSubscription = async (
    id: string,
    closeMode: 'MARKET_NOW' | 'GRACEFUL_EXIT' = 'MARKET_NOW',
  ) => {
    const updated = await subscriberApi.terminateSubscription(id, closeMode);
    setSubscriptions((prev) => prev.map((s) => (s.id === id ? updated : s)));
    await refresh();
  };

  const closePosition = async (id: string) => {
    const updated = await subscriberApi.closePosition(id);
    setPositions((prev) => prev.map((p) => (p.id === id ? updated : p)));
  };

  const acknowledgeIncident = async (id: string) => {
    const updated = await subscriberApi.acknowledgeIncident(id);
    setIncidents((prev) => prev.map((inc) => (inc.id === id ? updated : inc)));
  };

  const activeAccount = accounts.find((account) => account.id === activeId) ?? accounts[0];

  return (
    <SubscriberContext.Provider
      value={{
        accounts,
        activeAccount,
        setActiveAccountId: handleSetActiveAccountId,
        subscriptions,
        positions,
        executions,
        incidents,
        transactions,
        performance,
        isLoading,
        isLiveBackend,
        refresh,
        createSubscription,
        updateSubscriptionIntent,
        updateAllocation,
        terminateSubscription,
        closePosition,
        acknowledgeIncident,
      }}
    >
      {children}
    </SubscriberContext.Provider>
  );
}

export function useSubscriberContext() {
  const ctx = useContext(SubscriberContext);
  if (!ctx) {
    throw new Error('useSubscriberContext must be used within SubscriberProvider');
  }
  return ctx;
}
