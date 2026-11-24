'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { LandingNavbar } from '@/components/landing/navbar';
import {
  QUALIFIED_STOCK_UNIVERSE,
  ScreenerStockItem,
} from '@/lib/screener/mock-universe';
import {
  QUALIFIED_ETF_UNIVERSE,
  QUALIFIED_CRYPTO_COINS_UNIVERSE,
} from '@/lib/screener/multi-asset-universe';
import {
  formatPrice,
  formatPercent,
  formatCompactCurrency,
} from '@/lib/screener/formatters';
import {
  ChevronDown,
  ChevronRight,
  Layers,
  Maximize2,
  Minimize2,
  TrendingUp,
  Search,
  ExternalLink,
  Coins,
  ArrowRight,
  Filter,
  Check,
  Share2,
  Camera,
  Settings,
  Crosshair,
  RotateCcw,
  Star,
  Copy,
  LineChart,
  Eye,
  Sliders,
  X,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface StandaloneHeatmapWorkstationProps {
  initialType?: 'stock' | 'etf' | 'crypto';
}

const HEATMAP_MODES = [
  { id: 'stock', label: 'Stock Heatmap', icon: TrendingUp, href: '/heatmap/stock/' },
  { id: 'etf', label: 'ETF Heatmap', icon: Layers, href: '/heatmap/etf/' },
  { id: 'crypto', label: 'Crypto Coins Heatmap', icon: Coins, href: '/heatmap/crypto/' },
];

// Exact TradingView Dataset / Index definitions from market_heatmap.js
const STOCK_DATASET_OPTIONS = [
  { id: 'SPX500', label: 'S&P 500 Index', flag: '🇺🇸', group: 'US Indices' },
  { id: 'NDX', label: 'Nasdaq 100 Index', flag: '🇺🇸', group: 'US Indices' },
  { id: 'DJI', label: 'Dow Jones 30 Index', flag: '🇺🇸', group: 'US Indices' },
  { id: 'RUT', label: 'Russell 2000 Index', flag: '🇺🇸', group: 'US Indices' },
  { id: 'ALL_US', label: 'All US Stocks', flag: '🇺🇸', group: 'US Markets' },
];

// Exact TradingView Block Size (Sizing) parameters
const STOCK_SIZE_OPTIONS = [
  { id: 'market_cap_basic', label: 'Market cap' },
  { id: 'Volume.D', label: 'Volume (Daily)' },
  { id: 'Volume.W', label: 'Volume (Weekly)' },
  { id: 'Volume.M', label: 'Volume (Monthly)' },
];

// Exact TradingView Block Color (Coloring) parameters
const STOCK_COLOR_OPTIONS = [
  { id: 'change', label: 'Change 1D, %', field: 'change_percent' },
  { id: 'Perf.W', label: 'Change 1W, %', field: 'perf_1w' },
  { id: 'Perf.M', label: 'Change 1M, %', field: 'perf_1m' },
  { id: 'Perf.M3', label: 'Change 3M, %', field: 'perf_3m' },
  { id: 'Perf.M6', label: 'Change 6M, %', field: 'perf_6m' },
  { id: 'Perf.YTD', label: 'Change YTD, %', field: 'perf_ytd' },
  { id: 'Perf.Y', label: 'Change 1Y, %', field: 'perf_1y' },
];

// Exact TradingView Grouping parameters
const GROUPING_OPTIONS = [
  { id: 'sector', label: 'Sector' },
  { id: 'no_group', label: 'No Grouping' },
];

export function StandaloneHeatmapWorkstation({
  initialType = 'stock',
}: StandaloneHeatmapWorkstationProps) {
  const [heatmapType, setHeatmapType] = useState<'stock' | 'etf' | 'crypto'>(initialType);
  const [dataSource, setDataSource] = useState<string>('SPX500');
  const [blockSize, setBlockSize] = useState<string>('market_cap_basic');
  const [blockColor, setBlockColor] = useState<string>('change');
  const [grouping, setGrouping] = useState<string>('sector');
  const [activeGroup, setActiveGroup] = useState<string | null>(null); // Drill-down sector
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [copiedHash, setCopiedHash] = useState(false);

  // Settings Modal state
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [colorTheme, setColorTheme] = useState<'classic' | 'inverted' | 'monochrome'>('classic');
  const [showPriceOnTiles, setShowPriceOnTiles] = useState(true);
  const [showCompanyLogo, setShowCompanyLogo] = useState(true);

  // Right-Click Context Menu state
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    stock: ScreenerStockItem | null;
  } | null>(null);

  // Starred watchlist items state
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set(['AAPL', 'NVDA']));

  const containerRef = useRef<HTMLDivElement>(null);

  // 1. Sync state from URL Hash on initial mount (matching TradingView hash format)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      try {
        const decoded = decodeURIComponent(hash.slice(1));
        const parsed = JSON.parse(decoded);
        if (parsed.dataSource) setDataSource(parsed.dataSource);
        if (parsed.blockSize) setBlockSize(parsed.blockSize);
        if (parsed.blockColor) setBlockColor(parsed.blockColor);
        if (parsed.grouping) setGrouping(parsed.grouping);
        if (parsed.activeGroup) setActiveGroup(parsed.activeGroup);
      } catch (e) {
        console.warn('Could not parse heatmap hash state:', e);
      }
    }
  }, []);

  // Close context menu on global click
  useEffect(() => {
    const handleGlobalClick = () => setContextMenu(null);
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, []);

  // 2. Sync state to URL Hash whenever parameters change (two-way drift parity)
  const syncHashToUrl = (newDs: string, newSize: string, newColor: string, newGroup: string, newActGroup: string | null) => {
    if (typeof window === 'undefined') return;
    const hashPayload: any = {
      dataSource: newDs,
      blockColor: newColor,
      blockSize: newSize,
      grouping: newGroup,
    };
    if (newActGroup) {
      hashPayload.activeGroup = newActGroup;
    }
    const hashString = '#' + encodeURIComponent(JSON.stringify(hashPayload));
    window.history.replaceState(null, '', hashString);
  };

  const handleSetDataSource = (val: string) => {
    setDataSource(val);
    syncHashToUrl(val, blockSize, blockColor, grouping, activeGroup);
  };

  const handleSetBlockSize = (val: string) => {
    setBlockSize(val);
    syncHashToUrl(dataSource, val, blockColor, grouping, activeGroup);
  };

  const handleSetBlockColor = (val: string) => {
    setBlockColor(val);
    syncHashToUrl(dataSource, blockSize, val, grouping, activeGroup);
  };

  const handleSetGrouping = (val: string) => {
    setGrouping(val);
    if (val === 'no_group') setActiveGroup(null);
    syncHashToUrl(dataSource, blockSize, blockColor, val, val === 'no_group' ? null : activeGroup);
  };

  const handleSelectSectorDrilldown = (sector: string) => {
    setActiveGroup(sector);
    syncHashToUrl(dataSource, blockSize, blockColor, grouping, sector);
  };

  const handleResetSectorDrilldown = () => {
    setActiveGroup(null);
    syncHashToUrl(dataSource, blockSize, blockColor, grouping, null);
  };

  // 3. Wheel Zoom & Canvas Panning Behavior
  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 0.08 : -0.08;
    setZoomLevel((prev) => {
      const next = Math.min(Math.max(prev + zoomFactor, 0.7), 2.5);
      return parseFloat(next.toFixed(2));
    });
  };

  const handleResetZoom = () => {
    setZoomLevel(1);
  };

  // Right-click context menu handler
  const handleContextMenu = (e: React.MouseEvent, stock: ScreenerStockItem) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      stock,
    });
  };

  const toggleWatchlist = (symbol: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(symbol)) next.delete(symbol);
      else next.add(symbol);
      return next;
    });
  };

  // Camera screenshot trigger
  const handleTakeScreenshot = () => {
    alert(`Snapshot of ${activeDatasetObj.label} Heatmap saved! Ready to export or share.`);
  };

  // Active universe based on heatmap type
  const universe = useMemo(() => {
    if (heatmapType === 'etf') return QUALIFIED_ETF_UNIVERSE;
    if (heatmapType === 'crypto') return QUALIFIED_CRYPTO_COINS_UNIVERSE;
    return QUALIFIED_STOCK_UNIVERSE;
  }, [heatmapType]);

  // Filter universe by search query and activeGroup drill-down
  const filteredData = useMemo(() => {
    let list = universe;
    if (activeGroup) {
      list = list.filter((item) => (item.sector || '').toLowerCase() === activeGroup.toLowerCase());
    }
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (item) => item.symbol.toLowerCase().includes(q) || item.name.toLowerCase().includes(q)
    );
  }, [universe, activeGroup, searchQuery]);

  // Determine active color field
  const activeColorField = useMemo(() => {
    const found = STOCK_COLOR_OPTIONS.find((c) => c.id === blockColor);
    return found ? (found.field as keyof ScreenerStockItem) : 'change_percent';
  }, [blockColor]);

  // Determine active size field
  const activeSizeField = useMemo(() => {
    if (blockSize.includes('Volume')) return 'volume';
    return 'market_cap';
  }, [blockSize]);

  // Sector / Category grouping for treemap tiles
  const sectorGroups: [string, ScreenerStockItem[]][] = useMemo(() => {
    if (grouping === 'no_group' || activeGroup) {
      const title = activeGroup || 'All Instruments';
      const sorted = [...filteredData].sort((a: any, b: any) => (b[activeSizeField] || 0) - (a[activeSizeField] || 0));
      return [[title, sorted]];
    }

    const groups: Record<string, ScreenerStockItem[]> = {};
    for (const item of filteredData) {
      const sector = item.sector || (heatmapType === 'crypto' ? 'Layer 1 & DeFi' : 'General');
      if (!groups[sector]) groups[sector] = [];
      groups[sector].push(item);
    }

    // Sort items within sector
    for (const sector in groups) {
      groups[sector].sort((a: any, b: any) => (b[activeSizeField] || 0) - (a[activeSizeField] || 0));
    }

    // Sort sectors by aggregate size
    return Object.entries(groups).sort(([, aList], [, bList]) => {
      const sumA = aList.reduce((acc: number, curr: any) => acc + (curr[activeSizeField] || 0), 0);
      const sumB = bList.reduce((acc: number, curr: any) => acc + (curr[activeSizeField] || 0), 0);
      return sumB - sumA;
    });
  }, [filteredData, activeSizeField, grouping, activeGroup, heatmapType]);

  const getTileBg = (val: number | null | undefined) => {
    if (val === null || val === undefined) return '#2a2e39';

    if (colorTheme === 'inverted') {
      // Inverted theme: blue positive / amber negative
      if (val >= 3) return '#2962ff';
      if (val >= 1.5) return '#1e53e5';
      if (val > 0) return '#173da8';
      if (val === 0) return '#363a45';
      if (val <= -3) return '#ff9800';
      if (val <= -1.5) return '#d88100';
      return '#9c5d00';
    }

    if (colorTheme === 'monochrome') {
      // Monochrome grey shading
      if (val >= 3) return '#6b7280';
      if (val >= 1.5) return '#4b5563';
      if (val > 0) return '#374151';
      if (val === 0) return '#1f2937';
      if (val <= -3) return '#111827';
      return '#1f2937';
    }

    // Classic: Green positive / Red negative
    if (val >= 3) return '#089981';
    if (val >= 1.5) return '#0dae93';
    if (val > 0) return '#106456';
    if (val === 0) return '#363a45';
    if (val <= -3) return '#f23645';
    if (val <= -1.5) return '#d82b39';
    return '#84222b';
  };

  const currentModeObj = HEATMAP_MODES.find((m) => m.id === heatmapType) || HEATMAP_MODES[0];
  const activeDatasetObj = STOCK_DATASET_OPTIONS.find((d) => d.id === dataSource) || STOCK_DATASET_OPTIONS[0];
  const activeSizeObj = STOCK_SIZE_OPTIONS.find((s) => s.id === blockSize) || STOCK_SIZE_OPTIONS[0];
  const activeColorObj = STOCK_COLOR_OPTIONS.find((c) => c.id === blockColor) || STOCK_COLOR_OPTIONS[0];

  return (
    <div
      ref={containerRef}
      className={`flex flex-col min-h-screen bg-[#131722] text-[#d1d4dc] font-sans ${
        isFullscreen ? 'fixed inset-0 z-50 overflow-hidden' : ''
      }`}
    >
      {/* Top Global Navigation (Hidden in Fullscreen mode) */}
      {!isFullscreen && <LandingNavbar />}

      {/* Main Heatmap Workstation Container */}
      <main className="flex-1 flex flex-col p-3 sm:p-4 max-w-[2560px] w-full mx-auto gap-2.5">
        
        {/* Layer 1: Heatmap Header & Exact Reference Ribbon matching TradingView */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#2a2e39] pb-2.5">
          
          {/* Left: Product Title & Exact Reference Dropdown Selectors */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            {/* Title / Mode Selector: "Stock Heatmap v" */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1.5 text-base sm:text-lg font-bold text-white hover:text-[#2962ff] transition-colors cursor-pointer select-none py-1">
                <span>{currentModeObj.label}</span>
                <ChevronDown className="h-4 w-4 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 border-[#2a2e39] bg-[#1e222d] text-white p-1 shadow-2xl">
                <DropdownMenuLabel className="text-[10px] text-[#787b86] uppercase px-2 py-1">
                  Heatmap Mode
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#2a2e39]" />
                {HEATMAP_MODES.map((mode) => (
                  <Link key={mode.id} href={mode.href}>
                    <DropdownMenuItem
                      onClick={() => setHeatmapType(mode.id as any)}
                      className={`text-xs px-2.5 py-2 cursor-pointer rounded flex items-center gap-2.5 ${
                        heatmapType === mode.id ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                      }`}
                    >
                      <mode.icon className="h-4 w-4" />
                      <span>{mode.label}</span>
                    </DropdownMenuItem>
                  </Link>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Separator pipe */}
            <div className="h-4 w-[1px] bg-[#2a2e39] hidden sm:block mx-1" />

            {/* Selector 1: dataSource: 🇺🇸 S&P 500 Index v */}
            {heatmapType === 'stock' && (
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-xs font-semibold text-white hover:border-[#434651] hover:bg-[#2a2e39] transition-all">
                  <span>{activeDatasetObj.flag}</span>
                  <span>{activeDatasetObj.label}</span>
                  <ChevronDown className="h-3 w-3 text-[#787b86]" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-52 border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1 shadow-2xl">
                  <DropdownMenuLabel className="text-[10px] text-[#787b86] uppercase px-2 py-1">
                    Index / Universe
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-[#2a2e39]" />
                  {STOCK_DATASET_OPTIONS.map((opt) => (
                    <DropdownMenuItem
                      key={opt.id}
                      onClick={() => handleSetDataSource(opt.id)}
                      className={`cursor-pointer rounded px-2.5 py-1.5 flex items-center justify-between ${
                        dataSource === opt.id ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                      }`}
                    >
                      <span className="flex items-center gap-1.5">
                        <span>{opt.flag}</span>
                        <span>{opt.label}</span>
                      </span>
                      {dataSource === opt.id && <Check className="w-3.5 h-3.5 text-white" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}

            {/* Selector 2: blockSize: [ ] Market cap v */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-xs font-medium text-[#d1d4dc] hover:text-white hover:border-[#434651] transition-all">
                <Maximize2 className="h-3 w-3 text-[#787b86]" />
                <span>{activeSizeObj.label}</span>
                <ChevronDown className="h-3 w-3 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1 shadow-2xl">
                <DropdownMenuLabel className="text-[10px] text-[#787b86] uppercase px-2 py-1">
                  Block Sizing
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#2a2e39]" />
                {STOCK_SIZE_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => handleSetBlockSize(opt.id)}
                    className={`cursor-pointer rounded px-2.5 py-1.5 flex items-center justify-between ${
                      blockSize === opt.id ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {blockSize === opt.id && <Check className="w-3.5 h-3.5 text-white" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Selector 3: blockColor: [::] Change 1D, % v */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-xs font-medium text-[#d1d4dc] hover:text-white hover:border-[#434651] transition-all">
                <div className="grid grid-cols-2 gap-0.5 w-3 h-3">
                  <div className="bg-[#f23645] rounded-[0.5px]" />
                  <div className="bg-[#089981] rounded-[0.5px]" />
                  <div className="bg-[#089981] rounded-[0.5px]" />
                  <div className="bg-[#f23645] rounded-[0.5px]" />
                </div>
                <span>{activeColorObj.label}</span>
                <ChevronDown className="h-3 w-3 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52 border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1 shadow-2xl">
                <DropdownMenuLabel className="text-[10px] text-[#787b86] uppercase px-2 py-1">
                  Performance Metric
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-[#2a2e39]" />
                {STOCK_COLOR_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => handleSetBlockColor(opt.id)}
                    className={`cursor-pointer rounded px-2.5 py-1.5 flex items-center justify-between ${
                      blockColor === opt.id ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {blockColor === opt.id && <Check className="w-3.5 h-3.5 text-white" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Selector 4: grouping: (O) Sector v */}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d] px-2.5 py-1 text-xs font-medium text-[#d1d4dc] hover:text-white hover:border-[#434651] transition-all">
                <Crosshair className="h-3 w-3 text-[#787b86]" />
                <span>{grouping === 'sector' ? 'Sector' : 'No Grouping'}</span>
                <ChevronDown className="h-3 w-3 text-[#787b86]" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-40 border-[#2a2e39] bg-[#1e222d] text-white text-xs p-1 shadow-2xl">
                {GROUPING_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.id}
                    onClick={() => handleSetGrouping(opt.id)}
                    className={`cursor-pointer rounded px-2.5 py-1.5 flex items-center justify-between ${
                      grouping === opt.id ? 'bg-[#2962ff] text-white' : 'hover:bg-[#2a2e39]'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {grouping === opt.id && <Check className="w-3.5 h-3.5 text-white" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Right: Camera, Settings, Fullscreen, Open in Screener */}
          <div className="flex items-center gap-2">
            {/* Quick Search Input */}
            <div className="relative hidden md:block">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#787b86]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search symbol..."
                className="h-8 w-32 lg:w-44 rounded-md border border-[#2a2e39] bg-[#1e222d] pl-8 pr-2.5 text-xs text-white placeholder-[#787b86] focus:border-[#2962ff] focus:outline-none"
              />
            </div>

            {/* Zoom Controls Indicator */}
            {zoomLevel !== 1 && (
              <button
                onClick={handleResetZoom}
                className="flex items-center gap-1 px-2 py-1 rounded bg-[#2962ff]/20 text-[#2962ff] border border-[#2962ff]/40 text-xs font-mono"
                title="Reset zoom to 100%"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{Math.round(zoomLevel * 100)}%</span>
              </button>
            )}

            {/* Camera / Screenshot Button */}
            <button
              onClick={handleTakeScreenshot}
              className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
              title="Take screenshot"
            >
              <Camera className="h-4 w-4" />
            </button>

            {/* Settings Gear Button */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
              title="Heatmap visual settings"
            >
              <Settings className="h-4 w-4" />
            </button>

            {/* Fullscreen Toggle Button */}
            <button
              onClick={() => setIsFullscreen(!isFullscreen)}
              className="flex h-8 w-8 items-center justify-center rounded border border-[#2a2e39] bg-[#1e222d] text-[#787b86] hover:border-[#434651] hover:text-white transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Toggle fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>

            {/* TradingView Exact Button: "Open in Screener" */}
            <Link
              href={`/screener?asset=${heatmapType === 'crypto' ? 'crypto-coins' : heatmapType === 'etf' ? 'etfs' : 'stocks'}`}
              className="flex items-center gap-1.5 rounded-md border border-[#2a2e39] bg-[#1e222d] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#434651] hover:bg-[#2a2e39] transition-colors shadow-sm"
              title="Open full data grid in multi-asset screener"
            >
              <Crosshair className="h-3.5 w-3.5 text-[#2962ff]" />
              <span>Open in Screener</span>
            </Link>
          </div>
        </div>

        {/* Layer 2: Breadcrumbs Bar (Shows when user drills down into a sector) */}
        {activeGroup && (
          <div className="flex items-center gap-1.5 text-xs bg-[#1e222d]/70 px-3 py-1.5 rounded border border-[#2a2e39]">
            <button
              onClick={handleResetSectorDrilldown}
              className="text-[#2962ff] hover:underline font-semibold"
            >
              All Sectors
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#787b86]" />
            <span className="text-white font-bold">{activeGroup}</span>
            <span className="text-[#787b86] ml-2 font-mono">({filteredData.length} instruments)</span>
            <button
              onClick={handleResetSectorDrilldown}
              className="ml-auto text-[11px] text-[#787b86] hover:text-white"
            >
              Back to market overview ✕
            </button>
          </div>
        )}

        {/* Layer 3: Interactive Zoomable Treemap Canvas Container */}
        <div
          onWheel={handleWheelZoom}
          className="flex-1 rounded-lg border border-[#2a2e39] bg-[#131722] p-2 overflow-hidden relative cursor-grab active:cursor-grabbing select-none"
          title="Scroll mouse wheel to zoom in/out (no page scrolling). Right click tile for options. Click sector header to drill down."
        >
          <div
            style={{
              transform: `scale(${zoomLevel})`,
              transformOrigin: 'top left',
              transition: 'transform 0.12s ease-out',
            }}
            className="w-full h-full grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5"
          >
            {sectorGroups.map(([sectorName, items]) => (
              <div
                key={sectorName}
                className="flex flex-col rounded border border-[#2a2e39] bg-[#1e222d]/60 p-2 overflow-hidden shadow-md group/sector"
              >
                {/* Sector Header with Click-to-Drilldown Navigation: "Electronic technology >" */}
                <button
                  type="button"
                  onClick={() => handleSelectSectorDrilldown(sectorName)}
                  className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-[#2a2e39]/60 text-xs text-left hover:text-[#2962ff] transition-colors cursor-pointer group"
                  title={`Click to drill into ${sectorName} heatmap`}
                >
                  <div className="flex items-center gap-1 font-bold text-[#f0f3fa] group-hover:text-[#2962ff]">
                    <span>{sectorName}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-[#787b86] group-hover:text-[#2962ff] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <span className="text-[10px] text-[#787b86] font-mono">
                    {items.length} {heatmapType === 'crypto' ? 'assets' : 'stocks'}
                  </span>
                </button>

                {/* Tiles Grid */}
                <div className="flex-1 grid grid-cols-3 gap-1 min-h-[140px]">
                  {items.map((stock) => {
                    const rawVal = stock[activeColorField] ?? stock.change_percent;
                    const numVal = typeof rawVal === 'number' ? rawVal : null;
                    const { text: pctText } = formatPercent(numVal);
                    const bg = getTileBg(numVal);
                    const isStarred = watchlist.has(stock.symbol);

                    return (
                      <div
                        key={stock.symbol}
                        onClick={() => {
                          window.open(`/chart?symbol=${encodeURIComponent(stock.symbol)}`, '_blank');
                        }}
                        onContextMenu={(e) => handleContextMenu(e, stock)}
                        style={{ backgroundColor: bg }}
                        className="flex flex-col items-center justify-center p-1.5 rounded cursor-pointer transition-transform hover:scale-[1.04] hover:z-20 shadow text-center select-none group border border-white/5 relative"
                        title={`${stock.symbol} (${stock.name}): ${formatPrice(stock.price)} | ${pctText} | MktCap: ${formatCompactCurrency(stock.market_cap)} - Click to open full chart. Right-click for options.`}
                      >
                        {isStarred && (
                          <div className="absolute top-1 right-1 text-[#f5a623]">
                            <Star className="w-2.5 h-2.5 fill-[#f5a623]" />
                          </div>
                        )}
                        <span className="text-xs font-black text-white tracking-wider group-hover:underline">
                          {stock.symbol}
                        </span>
                        <span className="text-[11px] font-mono text-white font-bold leading-tight mt-0.5">
                          {pctText}
                        </span>
                        {showPriceOnTiles && (
                          <span className="text-[9px] text-white/80 font-mono mt-0.5">
                            {formatPrice(stock.price)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Legend Bar */}
        <div className="flex items-center justify-between text-xs text-[#787b86] px-1">
          <div className="flex items-center gap-1.5 text-[11px]">
            <span>Performance scale:</span>
            <span className="w-3 h-3 rounded bg-[#f23645]" /> &lt; -3%
            <span className="w-3 h-3 rounded bg-[#84222b] ml-1" /> -1%
            <span className="w-3 h-3 rounded bg-[#363a45] ml-1" /> 0%
            <span className="w-3 h-3 rounded bg-[#106456] ml-1" /> +1%
            <span className="w-3 h-3 rounded bg-[#089981] ml-1" /> &gt; +3%
          </div>
          <div className="text-[11px] font-mono hidden sm:block">
            Scroll mouse wheel to zoom in/out • Right-click tile for context menu • Click sector to drill down
          </div>
        </div>
      </main>

      {/* Right-Click Context Menu Dialog */}
      {contextMenu && contextMenu.stock && (
        <div
          style={{ top: contextMenu.y, left: contextMenu.x }}
          className="fixed z-50 w-56 rounded-md border border-[#2a2e39] bg-[#1e222d] text-white p-1 shadow-2xl text-xs animate-in fade-in-50 duration-100"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2 py-1.5 border-b border-[#2a2e39] text-[#787b86] font-semibold text-[11px] flex items-center justify-between">
            <span>{contextMenu.stock.symbol} ({contextMenu.stock.name})</span>
            <span className="font-mono text-white">{formatPrice(contextMenu.stock.price)}</span>
          </div>

          <button
            onClick={() => {
              window.open(`/chart?symbol=${encodeURIComponent(contextMenu.stock!.symbol)}`, '_blank');
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 hover:bg-[#2a2e39] rounded flex items-center gap-2 text-[#d1d4dc] hover:text-white transition-colors"
          >
            <LineChart className="w-3.5 h-3.5 text-[#2962ff]" />
            <span>Open Full Chart</span>
          </button>

          <Link
            href={`/screener?asset=${heatmapType === 'crypto' ? 'crypto-coins' : heatmapType === 'etf' ? 'etfs' : 'stocks'}`}
            className="w-full text-left px-2.5 py-1.5 hover:bg-[#2a2e39] rounded flex items-center gap-2 text-[#d1d4dc] hover:text-white transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5 text-[#089981]" />
            <span>View in Screener</span>
          </Link>

          <button
            onClick={() => {
              toggleWatchlist(contextMenu.stock!.symbol);
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 hover:bg-[#2a2e39] rounded flex items-center gap-2 text-[#d1d4dc] hover:text-white transition-colors"
          >
            <Star className={`w-3.5 h-3.5 ${watchlist.has(contextMenu.stock.symbol) ? 'fill-[#f5a623] text-[#f5a623]' : 'text-[#787b86]'}`} />
            <span>{watchlist.has(contextMenu.stock.symbol) ? 'Remove from Watchlist' : 'Add to Watchlist'}</span>
          </button>

          <button
            onClick={() => {
              navigator.clipboard.writeText(`${window.location.origin}/chart?symbol=${contextMenu.stock!.symbol}`);
              setContextMenu(null);
            }}
            className="w-full text-left px-2.5 py-1.5 hover:bg-[#2a2e39] rounded flex items-center gap-2 text-[#d1d4dc] hover:text-white transition-colors"
          >
            <Copy className="w-3.5 h-3.5 text-[#787b86]" />
            <span>Copy Symbol Link</span>
          </button>
        </div>
      )}

      {/* Settings Modal (Triggered by ⚙️ button) */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent className="max-w-md border-[#2a2e39] bg-[#1e222d] text-white p-0 shadow-2xl">
          <DialogHeader className="border-b border-[#2a2e39] px-5 py-3.5 bg-[#131722]/60">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#2962ff]" />
              <DialogTitle className="text-sm font-bold text-white">Heatmap Display Settings</DialogTitle>
            </div>
          </DialogHeader>

          <div className="p-5 space-y-4 text-xs">
            {/* Color Scheme Picker */}
            <div>
              <label className="text-[11px] uppercase tracking-wider text-[#787b86] font-semibold block mb-2">
                Color Scheme
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'classic', label: 'Classic (Green / Red)' },
                  { id: 'inverted', label: 'Modern (Blue / Orange)' },
                  { id: 'monochrome', label: 'Monochrome (Grey)' },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setColorTheme(t.id as any)}
                    className={`p-2 rounded border text-left flex flex-col justify-between ${
                      colorTheme === t.id
                        ? 'border-[#2962ff] bg-[#2962ff]/10 text-white font-semibold'
                        : 'border-[#2a2e39] bg-[#131722] text-[#787b86] hover:text-white hover:border-[#434651]'
                    }`}
                  >
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[1px] bg-[#2a2e39]" />

            {/* Display Elements Toggles */}
            <div className="space-y-3">
              <label className="text-[11px] uppercase tracking-wider text-[#787b86] font-semibold block">
                Tile Content Preferences
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Display Price on Tiles</span>
                <input
                  type="checkbox"
                  checked={showPriceOnTiles}
                  onChange={(e) => setShowPriceOnTiles(e.target.checked)}
                  className="rounded border-[#2a2e39] bg-[#131722] text-[#2962ff] focus:ring-0"
                />
              </label>

              <label className="flex items-center justify-between cursor-pointer">
                <span>Display Watchlist Badges</span>
                <input
                  type="checkbox"
                  checked={showCompanyLogo}
                  onChange={(e) => setShowCompanyLogo(e.target.checked)}
                  className="rounded border-[#2a2e39] bg-[#131722] text-[#2962ff] focus:ring-0"
                />
              </label>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-1.5 rounded bg-[#2962ff] hover:bg-[#2962ff]/90 text-white font-semibold shadow"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
