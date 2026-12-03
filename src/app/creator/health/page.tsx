'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, HeartPulse } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import { useCreatorContext } from '@/components/creator/creator-context';
import type { CreatorListing } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorListingHealthPage() {
  const { showToast } = useCreatorContext();
  const [listings, setListings] = useState<CreatorListing[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (notify = false) => {
    setRefreshing(true);
    try {
      const res = await creatorApi.listListings();
      setListings(res.listings);
      if (notify) showToast('Listing health checks refreshed', 'info');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void load(false);
  }, []);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-022"
        label="Listing Health"
        title="Listing Health"
        subtitle={`Portfolio-wide monitoring. ${listings.length} listings monitored.`}
        actions={
          <button
            type="button"
            onClick={() => void load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-slate-400/25 bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-[#253347] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {listings.map((l) => (
          <Link
            key={l.id}
            href={`/creator/listings/${l.id}`}
            className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-3 transition hover:border-cyan-500/40"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HeartPulse className="h-4 w-4 text-emerald-400" />
                <div>
                  <div className="font-semibold text-slate-100">{l.strategy_name}</div>
                  <div className="text-xs text-slate-400">{l.id}</div>
                </div>
              </div>
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-400">
                {l.health}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-400/10">
              <div>
                <span className="text-slate-400 block">Uptime</span>
                <span className="font-semibold text-emerald-400">{l.uptime_pct}%</span>
              </div>
              <div>
                <span className="text-slate-400 block">Subscribers</span>
                <span className="font-semibold text-slate-100">{l.subscribers}</span>
              </div>
              <div>
                <span className="text-slate-400 block">Status</span>
                <span className="font-semibold text-slate-100 uppercase">{l.status}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
