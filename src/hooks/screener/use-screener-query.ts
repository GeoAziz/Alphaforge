'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ScreenerQueryRequest } from '@/lib/screener/query-ast';
import { ScreenerItem } from '@/data/screener-mock-universe';

interface ScreenerQueryResult {
  data: ScreenerItem[];
  isLoading: boolean;
  error: Error | null;
  executionTimeMs: number | null;
  totalMatchingRecords: number;
  refetch: () => Promise<void>;
}

export function useScreenerQuery(queryReq: ScreenerQueryRequest): ScreenerQueryResult {
  const [data, setData] = useState<ScreenerItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const [executionTimeMs, setExecutionTimeMs] = useState<number | null>(null);
  const [totalMatchingRecords, setTotalMatchingRecords] = useState<number>(0);

  const abortControllerRef = useRef<AbortController | null>(null);

  const executeQuery = useCallback(async () => {
    // Cancel in-flight requests if filter or sort changes
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/screener/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(queryReq),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Screener query failed with HTTP ${res.status}`);
      }

      const json = await res.json();
      if (json.status === 'success') {
        setData(json.data || []);
        setExecutionTimeMs(json.queryExecutionTimeMs);
        setTotalMatchingRecords(json.totalMatchingRecords || 0);
      } else {
        throw new Error(json.message || 'Screener engine returned an error.');
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err);
      }
    } finally {
      setIsLoading(false);
    }
  }, [JSON.stringify(queryReq)]);

  useEffect(() => {
    executeQuery();
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [executeQuery]);

  return {
    data,
    isLoading,
    error,
    executionTimeMs,
    totalMatchingRecords,
    refetch: executeQuery,
  };
}
