'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { ScreenerTopBar } from './screener-top-bar';
import { ScreenerPresetChips } from './screener-preset-chips';
import { ScreenerFilterToolbar } from './screener-filter-toolbar';
import { ScreenerViewTabs } from './screener-view-tabs';
import { ScreenerTable } from './screener-table';
import { ScreenerHeatmap } from './screener-heatmap';
import { AddFilterModal, FilterMetricOption } from './add-filter-modal';
import { AiFilterModal } from './ai-filter-modal';
import { ColumnConfigDrawer } from './column-config-drawer';
import { VIEW_MODE_COLUMNS, ColumnDef } from '@/lib/screener/column-definitions';
import { getPresetsByAssetClass, ScreenerPreset } from '@/lib/screener/screener-presets';
import { executeScreenerQuery } from '@/lib/screener/query-service';
import { FilterNode } from '@/lib/screener/query-ast';

const VALID_ASSET_CLASSES = ['STOCKS', 'ETFS', 'CRYPTO_COINS', 'CEX_PAIRS', 'DEX_PAIRS', 'BONDS', 'FOREX'];

export function ScreenerContainer() {
  const searchParams = useSearchParams();

  // Read initial asset class from URL query or default to STOCKS
  const rawParam = searchParams.get('asset')?.toUpperCase().replace(/-/g, '_') || 'STOCKS';
  const initialAsset = VALID_ASSET_CLASSES.includes(rawParam) ? rawParam : 'STOCKS';

  const [assetClass, setAssetClass] = useState<string>(initialAsset);
  const presets = useMemo(() => getPresetsByAssetClass(assetClass), [assetClass]);
  const [activePreset, setActivePreset] = useState<ScreenerPreset>(presets[0]);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [sortMetric, setSortMetric] = useState<string>('market_cap');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFiltersList, setActiveFiltersList] = useState<any[]>([]);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);
  const [selectedMarket, setSelectedMarket] = useState<string>('US');
  const [viewMode, setViewMode] = useState<'table' | 'heatmap'>('table');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Modal & Drawer visibility states
  const [isAddFilterModalOpen, setIsAddFilterModalOpen] = useState<boolean>(false);
  const [isAiFilterModalOpen, setIsAiFilterModalOpen] = useState<boolean>(false);
  const [isColumnConfigOpen, setIsColumnConfigOpen] = useState<boolean>(false);

  // Custom column configuration override per view tab
  const [customColumnsOverride, setCustomColumnsOverride] = useState<Record<string, ColumnDef[]>>({});

  // Active columns for current view tab
  const currentColumns = useMemo(() => {
    if (customColumnsOverride[activeTab]) {
      return customColumnsOverride[activeTab];
    }
    return VIEW_MODE_COLUMNS[activeTab] || VIEW_MODE_COLUMNS.overview;
  }, [activeTab, customColumnsOverride]);

  // Handle asset class changes
  const handleSelectAssetClass = (newAsset: string) => {
    setAssetClass(newAsset);
    const newPresets = getPresetsByAssetClass(newAsset);
    setActivePreset(newPresets[0]);
    setSortMetric(newPresets[0].sortMetric);
    setSortDirection(newPresets[0].sortDirection);
    setActiveFiltersList([]);

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('asset', newAsset.toLowerCase().replace(/_/g, '-'));
      window.history.pushState({}, '', url.toString());
    }
  };

  // Handle Preset selection
  const handleSelectPreset = (preset: ScreenerPreset) => {
    setActivePreset(preset);
    setSortMetric(preset.sortMetric);
    setSortDirection(preset.sortDirection);
    if (preset.filterTree) {
      setActiveFiltersList([
        {
          id: `preset-${preset.id}`,
          metricId: (preset.filterTree as any).metricId || 'preset',
          label: 'Preset Filter',
          operator: (preset.filterTree as any).operator || 'EQ',
          value: (preset.filterTree as any).value,
          displayText: preset.label,
          filterNode: preset.filterTree,
        },
      ]);
    } else {
      setActiveFiltersList([]);
    }

    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('preset', preset.id);
      window.history.pushState({}, '', url.toString());
    }
  };

  // Quick filter callback
  const handleQuickFilter = (metric: string, op: any, val: any) => {
    let displayText = String(val);
    if (metric === 'market_cap') {
      if (val >= 200_000_000_000) displayText = '> $200B (Mega)';
      else if (Array.isArray(val)) displayText = `$${(val[0] / 1e9).toFixed(0)}B - $${(val[1] / 1e9).toFixed(0)}B`;
    } else if (metric === 'pe_ttm') {
      if (op === 'LT') displayText = '< 15 (Value)';
      else if (op === 'GT') displayText = '> 25 (Growth)';
      else if (Array.isArray(val)) displayText = `${val[0]} - ${val[1]}`;
    }

    const newFilter = {
      id: `filter-${metric}`,
      metricId: metric,
      label: metric.replace(/_/g, ' ').toUpperCase(),
      operator: op,
      value: val,
      displayText,
      filterNode: {
        type: typeof val === 'string' ? 'CATEGORICAL_CONDITION' : 'NUMERIC_CONDITION',
        metricId: metric,
        operator: op,
        value: val,
      } as FilterNode,
    };

    setActiveFiltersList((prev) => [...prev.filter((f) => f.metricId !== metric), newFilter]);
  };

  // Add filter modal selection callback
  const handleModalAddFilter = (metric: FilterMetricOption, op: string, val: any) => {
    let displayText = Array.isArray(val) ? `${val[0]} - ${val[1]}` : String(val);
    const newFilter = {
      id: `filter-${metric.fieldKey}-${Date.now()}`,
      metricId: metric.fieldKey,
      label: metric.label,
      operator: op,
      value: val,
      displayText: `${op} ${displayText}`,
      filterNode: {
        type: metric.dataType === 'Categorical' ? 'CATEGORICAL_CONDITION' : 'NUMERIC_CONDITION',
        metricId: metric.fieldKey,
        operator: op,
        value: val,
      } as FilterNode,
    };
    setActiveFiltersList((prev) => [...prev, newFilter]);
  };

  const handleRemoveFilter = (filterId: string) => {
    setActiveFiltersList((prev) => prev.filter((f) => f.id !== filterId));
  };

  const handleClearFilters = () => {
    setActiveFiltersList([]);
    setActivePreset(presets[0]);
  };

  // AI natural language prompt compiler
  const handleApplyAiPrompt = (promptText: string) => {
    const lower = promptText.toLowerCase();
    const newFilters: any[] = [];

    // Parse P/E
    if (lower.includes('p/e') || lower.includes('pe')) {
      const matchUnder = lower.match(/(?:p\/e|pe)\s*(?:under|<|less than)\s*(\d+)/);
      if (matchUnder) {
        const val = parseFloat(matchUnder[1]);
        newFilters.push({
          id: `ai-pe-${Date.now()}`,
          metricId: 'pe_ttm',
          label: 'P/E Ratio',
          operator: 'LT',
          value: val,
          displayText: `< ${val}`,
          filterNode: {
            type: 'NUMERIC_CONDITION',
            metricId: 'pe_ttm',
            operator: 'LT',
            value: val,
          } as FilterNode,
        });
      }
    }

    // Parse Market Cap
    if (lower.includes('mega cap') || lower.includes('mega-cap')) {
      newFilters.push({
        id: `ai-mcap-${Date.now()}`,
        metricId: 'market_cap',
        label: 'Market Cap',
        operator: 'GTE',
        value: 200_000_000_000,
        displayText: '>= $200B',
        filterNode: {
          type: 'NUMERIC_CONDITION',
          metricId: 'market_cap',
          operator: 'GTE',
          value: 200_000_000_000,
        } as FilterNode,
      });
    } else if (lower.includes('large cap') || lower.includes('large-cap')) {
      newFilters.push({
        id: `ai-mcap-${Date.now()}`,
        metricId: 'market_cap',
        label: 'Market Cap',
        operator: 'GTE',
        value: 10_000_000_000,
        displayText: '>= $10B',
        filterNode: {
          type: 'NUMERIC_CONDITION',
          metricId: 'market_cap',
          operator: 'GTE',
          value: 10_000_000_000,
        } as FilterNode,
      });
    }

    // Parse Dividend Yield
    if (lower.includes('dividend') || lower.includes('yield')) {
      const matchYield = lower.match(/(?:dividend|yield)\s*(?:over|>|greater than)\s*(\d+(?:\.\d+)?)/);
      const val = matchYield ? parseFloat(matchYield[1]) : 1.5;
      newFilters.push({
        id: `ai-div-${Date.now()}`,
        metricId: 'div_yield_ttm',
        label: 'Dividend Yield',
        operator: 'GT',
        value: val,
        displayText: `> ${val}%`,
        filterNode: {
          type: 'NUMERIC_CONDITION',
          metricId: 'div_yield_ttm',
          operator: 'GT',
          value: val,
        } as FilterNode,
      });
    }

    // Parse RSI
    if (lower.includes('rsi') || lower.includes('oversold')) {
      newFilters.push({
        id: `ai-rsi-${Date.now()}`,
        metricId: 'rsi_14',
        label: 'RSI (14)',
        operator: 'LT',
        value: 30,
        displayText: '< 30 (Oversold)',
        filterNode: {
          type: 'NUMERIC_CONDITION',
          metricId: 'rsi_14',
          operator: 'LT',
          value: 30,
        } as FilterNode,
      });
    }

    if (newFilters.length > 0) {
      setActiveFiltersList((prev) => [...prev, ...newFilters]);
    } else {
      // Fallback search keyword
      setSearchQuery(promptText);
    }
  };

  // CSV Export
  const handleExportCsv = () => {
    if (!queryResult.data || queryResult.data.length === 0) return;
    const headers = ['symbol', 'name', 'exchange', ...currentColumns.map((c) => c.fieldKey || c.id)];
    const csvRows = [headers.join(',')];

    queryResult.data.forEach((row: any) => {
      const values = headers.map((h) => {
        const val = row[h] ?? '';
        return typeof val === 'string' && val.includes(',') ? `"${val}"` : String(val);
      });
      csvRows.push(values.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `alphaforge-${assetClass.toLowerCase()}-screener-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Column sorting
  const handleSort = (metricId: string) => {
    if (sortMetric === metricId) {
      setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortMetric(metricId);
      setSortDirection('desc');
    }
  };

  // Column drawer updates
  const handleUpdateColumns = (newCols: ColumnDef[]) => {
    setCustomColumnsOverride((prev) => ({
      ...prev,
      [activeTab]: newCols,
    }));
  };

  // Consolidated query execution
  const queryResult = useMemo(() => {
    const rawNodes: FilterNode[] = activeFiltersList
      .map((f) => f.filterNode)
      .filter(Boolean);

    const filterTree: FilterNode | undefined =
      rawNodes.length === 1
        ? rawNodes[0]
        : rawNodes.length > 1
        ? { type: 'LOGICAL_GROUP', operator: 'AND', children: rawNodes }
        : undefined;

    return executeScreenerQuery({
      universe: {
        assetClass: assetClass as any,
        countries: [selectedMarket === 'GLOBAL' ? 'US' : selectedMarket],
        exchanges: ['ALL'],
        includeHalted: false,
      },
      filterTree,
      searchQuery,
      sort: {
        metric: sortMetric,
        direction: sortDirection,
        nullsPlacement: 'last',
      },
      limit: 100,
      viewMode: activeTab,
    });
  }, [assetClass, activeFiltersList, searchQuery, sortMetric, sortDirection, activeTab, refreshNonce, selectedMarket]);

  return (
    <div
      className={`flex flex-col h-full w-full bg-[#131722] text-[#d1d4dc] font-sans overflow-hidden ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* Layer 1: Top Bar (CTRL-01, CTRL-02, CTRL-04, CTRL-05, CTRL-14) */}
      <ScreenerTopBar
        assetClass={assetClass}
        onSelectAssetClass={handleSelectAssetClass}
        screenTitle={activePreset.label}
        onRefresh={() => setRefreshNonce((n) => n + 1)}
        totalCount={queryResult.totalMatching}
        onToggleFullscreen={() => setIsFullscreen((prev) => !prev)}
        onExportCsv={handleExportCsv}
      />

      {/* Layer 2: Preset Chips Carousel (CTRL-03) */}
      <ScreenerPresetChips
        presets={presets}
        activePresetId={activePreset.id}
        onSelectPreset={handleSelectPreset}
      />

      {/* Layer 3: Filter Toolbar (CTRL-06, CTRL-07, CTRL-08, CTRL-09, CTRL-10) */}
      <ScreenerFilterToolbar
        assetClass={assetClass}
        onQuickFilter={handleQuickFilter}
        activeFilters={activeFiltersList}
        onRemoveFilter={handleRemoveFilter}
        onClearFilters={handleClearFilters}
        onOpenAddFilterModal={() => setIsAddFilterModalOpen(true)}
        onOpenAiFilterModal={() => setIsAiFilterModalOpen(true)}
        selectedMarket={selectedMarket}
        onSelectMarket={setSelectedMarket}
      />

      {/* Layer 4: View Tabs Carousel (CTRL-11, CTRL-12) */}
      <ScreenerViewTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        viewMode={viewMode}
        onToggleViewMode={setViewMode}
      />

      {/* Layer 5: Data Grid OR Interactive Heatmap */}
      <div className="flex-1 overflow-hidden p-3 flex flex-col">
        {viewMode === 'table' ? (
          <ScreenerTable
            columns={currentColumns}
            data={queryResult.data}
            sortMetric={sortMetric}
            sortDirection={sortDirection}
            onSort={handleSort}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenColumnConfig={() => setIsColumnConfigOpen(true)}
          />
        ) : (
          <ScreenerHeatmap data={queryResult.data} />
        )}
      </div>

      {/* CTRL-06: AI Filter Modal Dialog */}
      <AiFilterModal
        isOpen={isAiFilterModalOpen}
        onClose={() => setIsAiFilterModalOpen(false)}
        onApplyPrompt={handleApplyAiPrompt}
      />

      {/* CTRL-10: Add Filter Modal Dialog */}
      <AddFilterModal
        isOpen={isAddFilterModalOpen}
        onClose={() => setIsAddFilterModalOpen(false)}
        onSelectMetric={handleModalAddFilter}
        activeMetricIds={activeFiltersList.map((f) => f.metricId)}
      />

      {/* CTRL-13: Column Configuration Drawer */}
      <ColumnConfigDrawer
        isOpen={isColumnConfigOpen}
        onClose={() => setIsColumnConfigOpen(false)}
        activeColumns={currentColumns}
        activeTab={activeTab}
        onUpdateColumns={handleUpdateColumns}
      />
    </div>
  );
}
