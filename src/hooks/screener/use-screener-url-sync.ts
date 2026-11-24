'use client';

import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { useCallback } from 'react';
import { ViewMode } from '@/lib/screener/column-registry';

export interface ScreenerUrlState {
  view: ViewMode;
  sort: string;
  order: 'asc' | 'desc';
  preset: string;
  search: string;
}

export function useScreenerUrlSync() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  // Parse initial state from URL parameters
  const getUrlState = useCallback((): ScreenerUrlState => {
    const view = (searchParams.get('view') as ViewMode) || 'overview';
    const sort = searchParams.get('sort') || 'market_cap';
    const order = (searchParams.get('order') as 'asc' | 'desc') || 'desc';
    const preset = searchParams.get('preset') || 'all_stocks';
    const search = searchParams.get('search') || '';

    return { view, sort, order, preset, search };
  }, [searchParams]);

  // Update URL without full page reload
  const setUrlState = useCallback(
    (updates: Partial<ScreenerUrlState>) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));

      Object.entries(updates).forEach(([key, val]) => {
        if (val) {
          current.set(key, String(val));
        } else {
          current.delete(key);
        }
      });

      const search = current.toString();
      const query = search ? `?${search}` : '';
      router.replace(`${pathname}${query}`, { scroll: false });
    },
    [searchParams, router, pathname]
  );

  return {
    getUrlState,
    setUrlState,
  };
}
