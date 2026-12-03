'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { creatorApi } from '@/lib/creator/api';
import type { CreatorListing } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorListingsPage() {
  const [listings, setListings] = useState<CreatorListing[]>([]);

  useEffect(() => {
    creatorApi.listListings().then((res) => setListings(res.listings));
  }, []);

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-020 / CR-022"
        label="My Listings & Health"
        title="My Listings"
        subtitle="Published strategies, live subscriber metrics, and operational health."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {listings.map((l) => (
          <Link
            key={l.id}
            href={`/creator/listings/${l.id}`}
            className="block rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 space-y-3 transition hover:border-cyan-500/40"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-slate-100">{l.strategy_name}</div>
                <div className="text-xs text-slate-400">{l.id} · ${l.monthly_fee_usd}/mo</div>
              </div>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-emerald-300">
                {l.health}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-800">
              <div>
                <span className="text-slate-500 block">Subscribers</span>
                <span className="font-semibold text-slate-200">{l.subscribers}</span>
              </div>
              <div>
                <span className="text-slate-500 block">AUM</span>
                <span className="font-semibold text-slate-200">${(l.aum_usd / 1_000_000).toFixed(2)}M</span>
              </div>
              <div>
                <span className="text-slate-500 block">Uptime</span>
                <span className="font-semibold text-emerald-400">{l.uptime_pct}%</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
