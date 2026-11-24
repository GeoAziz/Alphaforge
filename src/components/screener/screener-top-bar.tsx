'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  RefreshCw,
  Search,
  Check,
  TrendingUp,
  Layers,
  Coins,
  DollarSign,
  Flame,
  Shield,
  ArrowRightLeft,
  Maximize2,
  SlidersHorizontal,
  Download,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';

interface ScreenerTopBarProps {
  assetClass: string;
  onSelectAssetClass: (asset: string) => void;
  screenTitle: string;
  onRefresh: () => void;
  totalCount: number;
  onToggleFullscreen?: () => void;
  refreshInterval?: string;
  onSelectInterval?: (interval: string) => void;
  onExportCsv?: () => void;
}

const ASSET_SELECTOR_OPTIONS = [
  { id: 'STOCKS', label: 'Stocks', desc: 'Scan US & global equities', icon: TrendingUp },
  { id: 'ETFS', label: 'ETFs', desc: 'AUM, expense ratios & holdings', icon: Layers },
  { id: 'CRYPTO_COINS', label: 'Crypto coins', desc: '10,000+ crypto tokens & coins', icon: Coins },
  { id: 'DEX_PAIRS', label: 'DEX pairs', desc: 'Uniswap, Raydium, Pancake pools', icon: Flame },
  { id: 'CEX_PAIRS', label: 'CEX pairs', desc: 'Binance, Coinbase, OKX pairs', icon: DollarSign },
  { id: 'BONDS', label: 'Bonds', desc: 'Sovereign & corporate yields', icon: Shield },
  { id: 'FOREX', label: 'Forex', desc: 'Currency crosses & majors', icon: ArrowRightLeft, isRoute: true },
];

export function ScreenerTopBar({
  assetClass,
  onSelectAssetClass,
  screenTitle,
  onRefresh,
  totalCount,
  onToggleFullscreen,
  onExportCsv,
}: ScreenerTopBarProps) {
  const [isRotating, setIsRotating] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState('Manual');

  const currentAsset = ASSET_SELECTOR_OPTIONS.find(
    (a) => a.id.toUpperCase() === assetClass.toUpperCase().replace(/-/g, '_')
  ) || ASSET_SELECTOR_OPTIONS[0];

  const handleRefreshClick = () => {
    setIsRotating(true);
    onRefresh();
    setTimeout(() => setIsRotating(false), 500);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a2e39] bg-[#131722] px-4 py-2.5">
      {/* Left: Asset Switcher & Screen Title */}
      <div className="flex items-center gap-3">
        {/* CTRL-01: Asset Switcher Pill */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-2 rounded-full border border-[#2a2e39] bg-[#1e222d] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#434651] hover:bg-[#2a2e39] transition-all">
            <currentAsset.icon className="h-3.5 w-3.5 text-[#2962ff]" />
            <span>{currentAsset.label}</span>
            <ChevronDown className="h-3 w-3 text-[#787b86]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="w-72 border-[#2a2e39] bg-[#1e222d] text-white shadow-2xl p-1.5"
          >
            <DropdownMenuLabel className="text-[10px] font-bold tracking-wider uppercase text-[#787b86] px-2 py-1">
              Select Screener Universe
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-[#2a2e39]" />
            {ASSET_SELECTOR_OPTIONS.map((opt) => {
              const isSelected = opt.id === currentAsset.id;
              const Icon = opt.icon;
              return (
                <DropdownMenuItem
                  key={opt.id}
                  onClick={() => onSelectAssetClass(opt.id)}
                  className={`flex items-start gap-3 rounded-md px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                    isSelected ? 'bg-[#2962ff]/20 text-[#2962ff]' : 'hover:bg-[#2a2e39] text-[#d1d4dc]'
                  }`}
                >
                  <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${isSelected ? 'text-[#2962ff]' : 'text-[#787b86]'}`} />
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{opt.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#2962ff]" />}
                      {opt.isRoute && (
                        <span className="text-[9px] px-1 rounded bg-[#2a2e39] text-[#787b86]">Route</span>
                      )}
                    </div>
                    <p className="text-[10px] text-[#787b86] leading-tight">{opt.desc}</p>
                  </div>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* CTRL-02: Screen Title */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white tracking-tight">{screenTitle}</span>
          <span className="text-xs font-mono text-[#787b86]">
            ({totalCount.toLocaleString()} matching)
          </span>
        </div>
      </div>

      {/* Right Controls: Refresh Interval, Manual Refresh, Fullscreen */}
      <div className="flex items-center gap-2">
        {/* CTRL-04: Refresh Interval Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger className="flex items-center gap-1.5 rounded border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-xs text-[#d1d4dc] hover:border-[#434651] hover:text-white transition-colors">
            <span className="text-[#787b86]">Interval:</span>
            <span className="font-medium text-white">{refreshInterval}</span>
            <ChevronDown className="h-3 w-3 text-[#787b86]" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="border-[#2a2e39] bg-[#1e222d] text-white p-1">
            {['Manual', '10s', '30s', '1m', '5m'].map((intvl) => (
              <DropdownMenuItem
                key={intvl}
                onClick={() => setRefreshInterval(intvl)}
                className={`text-xs px-2.5 py-1.5 cursor-pointer rounded ${
                  refreshInterval === intvl ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                }`}
              >
                {intvl}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* CTRL-05: Instant Refresh Button */}
        <button
          onClick={handleRefreshClick}
          className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
          title="Instant refresh data"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRotating ? 'animate-spin text-[#2962ff]' : ''}`} />
        </button>

        {/* Export to CSV Button */}
        {onExportCsv && (
          <button
            onClick={onExportCsv}
            className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
            title="Export filtered view to CSV"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        )}

        {/* CTRL-14: Fullscreen Toggle */}
        <button
          onClick={onToggleFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
          title="Toggle fullscreen"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
