'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, HeartPulse } from 'lucide-react';
import { creatorApi } from '@/lib/creator/api';
import type { CreatorListing } from '@/lib/creator/types';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorListingDetailPage() {
  const params = useParams<{ id: string }>();
  const [listing, setListing] = useState<CreatorListing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    creatorApi
      .listListings()
      .then((res) => {
        const found = res.listings.find((l) => l.id === params?.id || l.strategy_id === params?.id) ?? null;
        setListing(found);
      })
      .finally(() => setLoading(false));
  }, [params?.id]);

  if (loading) return <div className="text-sm text-slate-400">Loading listing...</div>;
  if (!listing) {
    return (
      <div className="space-y-4">
        <div className="text-sm text-rose-400">Listing not found.</div>
        <Link href="/creator/listings" className="text-xs text-cyan-400 hover:underline">
          ← Back to My Listings
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ScreenHeader
        code="CR-021"
        label={`Listing · ${listing.id}`}
        title={listing.strategy_name}
        subtitle={`Status: ${listing.status} · Health: ${listing.health} · $${listing.monthly_fee_usd}/mo`}
        actions={
          <Link
            href="/creator/listings"
            className="inline-flex items-center gap-1.5 rounded-[9px] border border-slate-400/25 bg-[#1E293B] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-[#253347]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Listings
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
          <div className="text-xs text-slate-400">Active Subscribers</div>
          <div className="mt-1 text-2xl font-bold text-slate-50">{listing.subscribers}</div>
        </div>
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
          <div className="text-xs text-slate-400">Tracked AUM</div>
          <div className="mt-1 text-2xl font-bold text-cyan-400">
            ${(listing.aum_usd / 1_000_000).toFixed(2)}M
          </div>
        </div>
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
          <div className="text-xs text-slate-400">Signal Uptime</div>
          <div className="mt-1 text-2xl font-bold text-emerald-400">{listing.uptime_pct}%</div>
        </div>
        <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-4">
          <div className="text-xs text-slate-400">Monthly Fee</div>
          <div className="mt-1 text-2xl font-bold text-slate-50">${listing.monthly_fee_usd}</div>
        </div>
      </div>

      <div className="rounded-[14px] border border-slate-400/15 bg-[#1E293B] p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <HeartPulse className="h-5 w-5 text-emerald-400" />
          <div>
            <div className="text-sm font-semibold text-slate-100">Operational Health: {listing.health}</div>
            <div className="text-xs text-slate-400">Signal delivery, latency, and slippage within SLA bounds.</div>
          </div>
        </div>
        <Link
          href={`/creator/strategies/${listing.strategy_id}`}
          className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
        >
          Open Strategy Workspace →
        </Link>
      </div>
    </div>
  );
}
