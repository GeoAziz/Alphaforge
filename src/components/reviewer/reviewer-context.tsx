'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { reviewerApi } from '@/lib/reviewer-api';

interface ReviewerContextValue {
  overview: any | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const ReviewerContext = createContext<ReviewerContextValue>({
  overview: null,
  loading: true,
  error: null,
  refresh: async () => {},
});

export function ReviewerProvider({ children }: { children: React.ReactNode }) {
  const [overview, setOverview] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reviewerApi.getOverview();
      setOverview(data);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Failed to load reviewer overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <ReviewerContext.Provider value={{ overview, loading, error, refresh }}>
      {children}
    </ReviewerContext.Provider>
  );
}

export function useReviewer() {
  return useContext(ReviewerContext);
}
