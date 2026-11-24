'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  Activity, 
  Bell, 
  Play, 
  Undo2, 
  Redo2, 
  Grid2X2, 
  Cloud, 
  Settings, 
  Maximize2, 
  Camera,
  ChevronDown,
  Star
} from 'lucide-react';
import { ChartInstrument, ChartStyleType } from '@/lib/charting/types';
import { 
  TRADINGVIEW_INTERVALS, 
  DEFAULT_FAVORITE_INTERVALS, 
  TimeframeInterval, 
  getIntervalConfig 
} from '@/lib/charting/interval-config';
import { cn } from '@/lib/utils';

interface TopToolbarProps {
  activeInstrument: ChartInstrument;
  activeInterval: string;
  activeStyle: ChartStyleType;
  showRSI: boolean;
  onSymbolClick: () => void;
  onIntervalChange: (interval: string) => void;
  onStyleChange: (style: ChartStyleType) => void;
  onToggleRSI: () => void;
  onOpenAlertModal: () => void;
  onToggleReplay: () => void;
  onOpenSettings: () => void;
  onFullscreen: () => void;
  onTakeScreenshot: () => void;
}

const CATEGORIES = ['Minutes', 'Hours', 'Days', 'Weeks/Months'] as const;

export function TopToolbar({
  activeInstrument,
  activeInterval,
  activeStyle,
  showRSI,
  onSymbolClick,
  onIntervalChange,
  onStyleChange,
  onToggleRSI,
  onOpenAlertModal,
  onToggleReplay,
  onOpenSettings,
  onFullscreen,
  onTakeScreenshot,
}: TopToolbarProps) {
  const [styleDropdownOpen, setStyleDropdownOpen] = useState(false);
  const [intervalDropdownOpen, setIntervalDropdownOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(DEFAULT_FAVORITE_INTERVALS);

  const intervalDropdownRef = useRef<HTMLDivElement>(null);
  const styleDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        intervalDropdownRef.current && 
        !intervalDropdownRef.current.contains(event.target as Node)
      ) {
        setIntervalDropdownOpen(false);
      }
      if (
        styleDropdownRef.current && 
        !styleDropdownRef.current.contains(event.target as Node)
      ) {
        setStyleDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleFavorite = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setFavorites(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const currentConfig = getIntervalConfig(activeInterval);

  return (
    <div className="h-12 border-b border-[#2a2e39] bg-[#1e222d] px-3 flex items-center justify-between shrink-0 select-none z-20">
      {/* Left: Brand + Symbol + Intervals + Styles + Indicators */}
      <div className="flex items-center gap-1.5">
        {/* Brand Watermark Badge */}
        <div className="flex items-center gap-1.5 mr-2">
          <div className="w-5 h-5 rounded bg-[#2962ff] flex items-center justify-center font-black text-white text-[11px]">
            α
          </div>
          <span className="font-bold text-xs tracking-wider text-white hidden sm:inline">ALPHAFORGE</span>
        </div>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* Symbol Selector */}
        <button
          onClick={onSymbolClick}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded bg-[#2a2e39]/60 hover:bg-[#2a2e39] text-white transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-[#787b86]" />
          <span className="font-bold text-sm tracking-tight">{activeInstrument.ticker}</span>
          <span className="text-[10px] text-[#787b86] uppercase font-mono">{activeInstrument.exchange}</span>
          <ChevronDown className="w-3 h-3 text-[#787b86]" />
        </button>

        {/* Compare / Add Symbol Button */}
        <button 
          title="Compare or Add Symbol (+)"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* TradingView-Style Timeframe / Interval Bar */}
        <div className="flex items-center gap-0.5 relative" ref={intervalDropdownRef}>
          {/* Active indicator if active interval is not in favorites */}
          {!favorites.includes(currentConfig.id) && (
            <button
              onClick={() => onIntervalChange(currentConfig.id)}
              className="px-2 py-1 rounded text-xs font-semibold bg-[#2962ff] text-white"
            >
              {currentConfig.label}
            </button>
          )}

          {/* Pinned Favorite Timeframe Buttons */}
          {favorites.map((tfId) => {
            const config = getIntervalConfig(tfId);
            const isActive = activeInterval.toLowerCase() === config.id.toLowerCase() || 
                             activeInterval.toLowerCase() === config.label.toLowerCase();
            return (
              <button
                key={config.id}
                onClick={() => onIntervalChange(config.id)}
                className={cn(
                  "px-2 py-1 rounded text-xs font-semibold transition-colors duration-150",
                  isActive 
                    ? "bg-[#2962ff] text-white font-bold" 
                    : "text-[#787b86] hover:text-white hover:bg-[#2a2e39]"
                )}
                title={`Set interval to ${config.label}`}
              >
                {config.label}
              </button>
            );
          })}

          {/* Dropdown Chevron Trigger */}
          <button
            onClick={() => setIntervalDropdownOpen(!intervalDropdownOpen)}
            className={cn(
              "p-1 rounded text-[#787b86] hover:text-white hover:bg-[#2a2e39] transition-colors",
              intervalDropdownOpen && "bg-[#2a2e39] text-white"
            )}
            title="Timeframe Interval Menu"
          >
            <ChevronDown className={cn("w-3.5 h-3.5 transition-transform duration-150", intervalDropdownOpen && "rotate-180")} />
          </button>

          {/* TradingView Complete Categorized Timeframe Modal Dropdown */}
          {intervalDropdownOpen && (
            <div className="absolute top-9 left-0 w-60 bg-[#1e222d] border border-[#2a2e39] rounded-md shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-100 max-h-[80vh] overflow-y-auto">
              <div className="px-3 pb-1 text-[11px] font-bold tracking-wider uppercase text-[#787b86] border-b border-[#2a2e39]">
                Time Intervals
              </div>

              {CATEGORIES.map((cat) => {
                const categoryIntervals = TRADINGVIEW_INTERVALS.filter(i => i.category === cat);
                if (categoryIntervals.length === 0) return null;

                return (
                  <div key={cat} className="py-1 border-b border-[#2a2e39]/50 last:border-0">
                    <div className="px-3 py-1 text-[10px] font-semibold uppercase text-[#787b86]/80">
                      {cat}
                    </div>
                    {categoryIntervals.map((item) => {
                      const isActive = activeInterval.toLowerCase() === item.id.toLowerCase() ||
                                       activeInterval.toLowerCase() === item.label.toLowerCase();
                      const isFav = favorites.includes(item.id);

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            onIntervalChange(item.id);
                            setIntervalDropdownOpen(false);
                          }}
                          className={cn(
                            "flex items-center justify-between px-3 py-1.5 text-xs cursor-pointer hover:bg-[#2a2e39] transition-colors group",
                            isActive ? "text-[#2962ff] font-bold bg-[#2962ff]/10" : "text-[#d1d4dc]"
                          )}
                        >
                          <span className="flex items-center gap-2">
                            <span>{item.label}</span>
                            <span className="text-[10px] text-[#787b86] font-normal">
                              ({item.category === 'Minutes' ? `${item.value} min` : item.category === 'Hours' ? `${item.value} hr` : item.label})
                            </span>
                          </span>

                          {/* Star favorite toggle */}
                          <button
                            onClick={(e) => toggleFavorite(item.id, e)}
                            className={cn(
                              "p-1 rounded hover:bg-[#363a45] transition-colors",
                              isFav ? "text-[#f5a623]" : "text-[#787b86]/40 opacity-0 group-hover:opacity-100 hover:text-[#f5a623]"
                            )}
                            title={isFav ? "Remove from toolbar" : "Add to toolbar"}
                          >
                            <Star className={cn("w-3.5 h-3.5", isFav && "fill-[#f5a623]")} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* Chart Style Selector */}
        <div className="relative" ref={styleDropdownRef}>
          <button
            onClick={() => setStyleDropdownOpen(!styleDropdownOpen)}
            className="flex items-center gap-1 px-2 py-1 rounded text-xs capitalize text-[#d1d4dc] hover:bg-[#2a2e39]"
          >
            <span>{activeStyle}</span>
            <ChevronDown className="w-3 h-3 text-[#787b86]" />
          </button>

          {styleDropdownOpen && (
            <div className="absolute top-8 left-0 w-36 bg-[#1e222d] border border-[#2a2e39] rounded shadow-xl py-1 z-50">
              {(['candlestick', 'bar', 'area', 'line'] as ChartStyleType[]).map((style) => (
                <button
                  key={style}
                  onClick={() => {
                    onStyleChange(style);
                    setStyleDropdownOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs capitalize hover:bg-[#2a2e39]",
                    activeStyle === style ? "text-[#2962ff] font-bold" : "text-[#d1d4dc]"
                  )}
                >
                  {style}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* Indicators Dialog Trigger */}
        <button
          onClick={onToggleRSI}
          className={cn(
            "flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold transition-colors",
            showRSI ? "bg-[#7e57c2]/20 text-[#b39ddb] border border-[#7e57c2]/40" : "text-[#787b86] hover:text-white hover:bg-[#2a2e39]"
          )}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Indicators {showRSI ? '(1)' : ''}</span>
        </button>

        {/* Price Alert Button */}
        <button
          onClick={onOpenAlertModal}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#787b86] hover:text-white hover:bg-[#2a2e39]"
          title="Create Price Alert"
        >
          <Bell className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Alert</span>
        </button>

        {/* Bar Replay Mode Trigger */}
        <button
          onClick={onToggleReplay}
          className="flex items-center gap-1 px-2 py-1 rounded text-xs text-[#787b86] hover:text-white hover:bg-[#2a2e39]"
          title="Bar Replay Simulation"
        >
          <Play className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Replay</span>
        </button>
      </div>

      {/* Right: Layout + Actions + Properties + Fullscreen */}
      <div className="flex items-center gap-1">
        {/* Undo / Redo Actions */}
        <button 
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button 
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* Multi-Chart Grid Layout Preset */}
        <button 
          title="Select Layout (Single, 2-Pane, 4-Grid)"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors flex items-center gap-1"
        >
          <Grid2X2 className="w-4 h-4" />
          <ChevronDown className="w-3 h-3 text-[#787b86]" />
        </button>

        {/* Cloud Workspace Sync */}
        <button 
          title="Workspace Auto-Saved to Cloud"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#2962ff] transition-colors"
        >
          <Cloud className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-[#2a2e39] mx-1" />

        {/* Chart Properties Settings */}
        <button
          onClick={onOpenSettings}
          title="Chart Settings"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Take Screenshot */}
        <button
          onClick={onTakeScreenshot}
          title="Take Snapshot"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Camera className="w-4 h-4" />
        </button>

        {/* Fullscreen Mode */}
        <button
          onClick={onFullscreen}
          title="Toggle Fullscreen"
          className="p-1.5 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
