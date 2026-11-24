import React from 'react';
import { Upload, Plus, Bookmark, Compass, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

interface PortfolioGatewayProps {
  onSelectAction: (action: 'plaid' | 'csv' | 'manual' | 'watchlist' | 'paper') => void;
}

export const PortfolioGateway: React.FC<PortfolioGatewayProps> = ({ onSelectAction }) => {
  return (
    <div className="flex-1 overflow-y-auto bg-black text-white p-6 md:p-10 select-none">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Title */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">Portfolios</h1>
          <p className="text-xs text-[#787b86]">Track, analyze, and optimize your institutional multi-asset capital</p>
        </div>

        {/* 5 Gateway Cards Grid (Exact Reference Matching media_1795435711340_863e24cd.png) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Connect via Plaid */}
          <button
            onClick={() => onSelectAction('plaid')}
            className="p-5 rounded-xl bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] hover:bg-[#181c27] text-left transition-all group flex flex-col justify-between h-40"
          >
            <div>
              <div className="flex items-center space-x-2 text-[#d1d4dc] font-semibold text-sm mb-1 group-hover:text-white">
                <ShieldCheck className="w-4 h-4 text-[#2962ff]" />
                <span>Connect via Plaid</span>
                <span className="px-1.5 py-0.2 rounded text-[9px] bg-[#2962ff]/20 text-[#2962ff] font-mono uppercase">
                  BETA
                </span>
              </div>
              <p className="text-xs text-[#787b86] mt-2">
                Including Robinhood, Interactive Brokers, Vanguard, and 3,000 more
              </p>
            </div>
            <div className="text-[11px] text-[#2962ff] font-medium flex items-center space-x-1">
              <span>Automate syncing →</span>
            </div>
          </button>

          {/* Card 2: Upload CSV file */}
          <button
            onClick={() => onSelectAction('csv')}
            className="p-5 rounded-xl bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] hover:bg-[#181c27] text-left transition-all group flex flex-col justify-between h-40"
          >
            <div>
              <div className="flex items-center space-x-2 text-[#d1d4dc] font-semibold text-sm mb-1 group-hover:text-white">
                <Upload className="w-4 h-4 text-[#787b86] group-hover:text-[#2962ff] transition-colors" />
                <span>Upload CSV file</span>
              </div>
              <p className="text-xs text-[#787b86] mt-2">
                Quickly transfer all transactions from a file
              </p>
            </div>
            <div className="text-[11px] text-[#787b86] group-hover:text-white transition-colors">
              <span>Standard broker CSV formats supported</span>
            </div>
          </button>

          {/* Card 3: Create manually */}
          <button
            onClick={() => onSelectAction('manual')}
            className="p-5 rounded-xl bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] hover:bg-[#181c27] text-left transition-all group flex flex-col justify-between h-40"
          >
            <div>
              <div className="flex items-center space-x-2 text-[#d1d4dc] font-semibold text-sm mb-1 group-hover:text-white">
                <Plus className="w-4 h-4 text-[#787b86] group-hover:text-[#2962ff] transition-colors" />
                <span>Create manually</span>
              </div>
              <p className="text-xs text-[#787b86] mt-2">
                Select symbols to start your portfolio
              </p>
            </div>
            <div className="text-[11px] text-[#787b86] group-hover:text-white transition-colors">
              <span>Instant position entry</span>
            </div>
          </button>
        </div>

        {/* Bottom 2 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Card 4: Add from watchlist */}
          <button
            onClick={() => onSelectAction('watchlist')}
            className="p-5 rounded-xl bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] hover:bg-[#181c27] text-left transition-all group flex flex-col justify-between h-36"
          >
            <div>
              <div className="flex items-center space-x-2 text-[#d1d4dc] font-semibold text-sm mb-1 group-hover:text-white">
                <Bookmark className="w-4 h-4 text-[#787b86] group-hover:text-[#2962ff] transition-colors" />
                <span>Add from watchlist</span>
              </div>
              <p className="text-xs text-[#787b86] mt-2">
                Choose from saved watchlists and customize transactions
              </p>
            </div>
            <span className="text-[11px] text-[#787b86]">Seamless conversion</span>
          </button>

          {/* Card 5: Import from Paper Trading */}
          <button
            onClick={() => onSelectAction('paper')}
            className="p-5 rounded-xl bg-[#131722] border border-[#2a2e39] hover:border-[#2962ff] hover:bg-[#181c27] text-left transition-all group flex flex-col justify-between h-36"
          >
            <div>
              <div className="flex items-center space-x-2 text-[#d1d4dc] font-semibold text-sm mb-1 group-hover:text-white">
                <Compass className="w-4 h-4 text-[#787b86] group-hover:text-[#2962ff] transition-colors" />
                <span>Import from Paper Trading</span>
              </div>
              <p className="text-xs text-[#787b86] mt-2">
                Choose an account to add trades from
              </p>
            </div>
            <span className="text-[11px] text-[#787b86]">Live test environment</span>
          </button>
        </div>

        {/* Hero Section: "Start in seconds" Marketing / Preview Banner with Interactive Live Preview Cards */}
        <div className="border border-[#2a2e39] rounded-2xl p-8 bg-[#131722] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Start in seconds</h2>
            <p className="text-sm text-[#787b86]">
              Create your portfolio and upload your trade history — fast, simple, seamless.
            </p>
            <div className="space-y-3 pt-2 text-sm text-[#d1d4dc] font-medium">
              <div className="flex items-center space-x-2.5">
                <div className="w-2 h-2 rounded-full bg-[#2962ff]" />
                <span>Control investment performance</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <div className="w-2 h-2 rounded-full bg-[#089981]" />
                <span>Measure potential</span>
              </div>
              <div className="flex items-center space-x-2.5">
                <div className="w-2 h-2 rounded-full bg-[#ab47bc]" />
                <span>Manage diversification</span>
              </div>
            </div>
            <div className="pt-2">
              <Link
                href="/portfolio"
                className="inline-flex items-center space-x-2 px-6 py-3 rounded-lg bg-[#2962ff] hover:bg-[#1e53e5] text-white text-sm font-semibold shadow-lg transition-all"
              >
                <span>Launch Workstation</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Rendered Preview Card exactly matching media_1795435711340_863e24cd.png */}
          <div className="lg:col-span-7 bg-[#1e222d] rounded-xl border border-[#2a2e39] p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#2a2e39] mb-4">
              <div className="flex items-center space-x-2">
                <span className="text-red-500 text-sm">❤️</span>
                <span className="text-white font-bold text-sm">My main portfolio</span>
              </div>
              <Link
                href="/portfolio"
                className="px-3 py-1 rounded bg-[#2a2e39] hover:bg-[#363a45] text-[#d1d4dc] hover:text-white text-xs font-medium transition-colors"
              >
                Add transaction
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              {/* Card 1: Portfolio value */}
              <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]">
                <div className="text-[11px] text-[#787b86] mb-0.5">Portfolio value</div>
                <div className="text-base font-bold font-mono text-white">
                  +20,116.28 <span className="text-[10px] text-[#787b86] font-normal">USD</span>
                </div>
                <div className="text-[10px] text-[#787b86] font-mono mt-0.5">Cash 10,000.00</div>
              </div>

              {/* Card 2: Unrealized gain */}
              <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]">
                <div className="text-[11px] text-[#787b86] mb-0.5">Unrealized gain</div>
                <div className="text-base font-bold font-mono text-[#089981]">
                  +7,739.96 <span className="text-[10px] text-[#787b86] font-normal">USD</span>{' '}
                  <span className="text-[10px]">+121.41%</span>
                </div>
                <div className="text-[10px] text-[#787b86] font-mono mt-0.5">
                  Last day <span className="text-[#089981]">+347.50 +2.20%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Card 3: Realized gain */}
              <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]">
                <div className="text-[11px] text-[#787b86] mb-0.5">Realized gain</div>
                <div className="text-base font-bold font-mono text-white">
                  2,376.32 <span className="text-[10px] text-[#787b86] font-normal">USD</span>
                </div>
                <div className="text-[10px] text-[#787b86] font-mono mt-0.5">
                  Total dividends +969.28 <span className="text-[9px]">USD</span>
                </div>
              </div>

              {/* Card 4: Total gain */}
              <div className="bg-[#131722] p-3 rounded-lg border border-[#2a2e39]">
                <div className="text-[11px] text-[#787b86] mb-0.5">Total gain</div>
                <div className="text-base font-bold font-mono text-[#089981]">
                  +10,116.28 <span className="text-[10px] text-[#787b86] font-normal">USD</span>{' '}
                  <span className="text-[10px]">+101.17%</span>
                </div>
                <div className="text-[10px] text-[#787b86] font-mono mt-0.5">
                  Annualized yield 45.31%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
