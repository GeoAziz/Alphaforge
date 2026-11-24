'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { CalendarDomain } from '@/lib/calendar/domain-contracts';
import { getWeekWindow } from '@/lib/calendar/time-adapter';
import {
  MOCK_ECONOMIC_EVENTS,
  MOCK_EARNINGS_EVENTS,
  MOCK_DIVIDEND_EVENTS,
  MOCK_IPO_EVENTS,
} from '@/lib/calendar/fixture-data';
import { CalendarTopBar } from './calendar-top-bar';
import { CalendarDateStrip } from './calendar-date-strip';
import { CalendarTabBar } from './calendar-tab-bar';
import { CalendarFilterToolbar } from './calendar-filter-toolbar';
import { EconomicEventTable } from './tables/economic-event-table';
import { EarningsEventTable } from './tables/earnings-event-table';
import { DividendEventTable } from './tables/dividend-event-table';
import { IPOEventTable } from './tables/ipo-event-table';

interface CalendarWorkstationProps {
  initialDomain?: CalendarDomain;
}

export const CalendarWorkstation: React.FC<CalendarWorkstationProps> = ({
  initialDomain = 'economic',
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Initialize state from URL params if present
  const paramDomain = searchParams.get('domain') as CalendarDomain;
  const paramDate = searchParams.get('date');
  const paramImportance = searchParams.get('importance');
  const paramTz = searchParams.get('tz');

  // Domain selection
  const [domain, setDomain] = useState<CalendarDomain>(paramDomain || initialDomain);

  // Layout & Date State
  const [collapsed, setCollapsed] = useState(false);
  const [timezone, setTimezone] = useState(paramTz || 'UTC');
  const [anchorDate, setAnchorDate] = useState(paramDate || '2026-11-23');
  const [selectedDate, setSelectedDate] = useState(paramDate || '2026-11-23');

  // Filters State
  const [minImportance, setMinImportance] = useState<number>(
    paramImportance ? parseInt(paramImportance, 10) : -1
  );
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [isG20Active, setIsG20Active] = useState<boolean>(true);

  // Two-way URL synchronization
  const updateUrlParams = useCallback(
    (newParams: { domain?: string; date?: string; importance?: number; tz?: string }) => {
      const current = new URLSearchParams(Array.from(searchParams.entries()));

      if (newParams.domain !== undefined) current.set('domain', newParams.domain);
      if (newParams.date !== undefined) current.set('date', newParams.date);
      if (newParams.importance !== undefined) {
        if (newParams.importance === -1) current.delete('importance');
        else current.set('importance', String(newParams.importance));
      }
      if (newParams.tz !== undefined) {
        if (newParams.tz === 'UTC') current.delete('tz');
        else current.set('tz', newParams.tz);
      }

      const query = current.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false });
    },
    [router, pathname, searchParams]
  );

  // Handlers with URL sync
  const handleSelectDomain = (newDomain: CalendarDomain) => {
    setDomain(newDomain);
    updateUrlParams({ domain: newDomain });
  };

  const handleSelectDate = (dateStr: string) => {
    setSelectedDate(dateStr);
    updateUrlParams({ date: dateStr });
  };

  const handleSelectTimezone = (tz: string) => {
    setTimezone(tz);
    updateUrlParams({ tz });
  };

  const handleChangeImportance = (val: number) => {
    setMinImportance(val);
    updateUrlParams({ importance: val });
  };

  // Time & Week Calculations
  const weekWindow = useMemo(() => {
    return getWeekWindow(anchorDate, timezone);
  }, [anchorDate, timezone]);

  // Navigate Weeks by exactly +/- 7 UTC days
  const handlePrevWeek = () => {
    const [y, m, d] = anchorDate.split('-').map(Number);
    const prevDate = new Date(Date.UTC(y, m - 1, d - 7));
    const newAnchor = prevDate.toISOString().split('T')[0];
    setAnchorDate(newAnchor);
    setSelectedDate(newAnchor);
    updateUrlParams({ date: newAnchor });
  };

  const handleNextWeek = () => {
    const [y, m, d] = anchorDate.split('-').map(Number);
    const nextDate = new Date(Date.UTC(y, m - 1, d + 7));
    const newAnchor = nextDate.toISOString().split('T')[0];
    setAnchorDate(newAnchor);
    setSelectedDate(newAnchor);
    updateUrlParams({ date: newAnchor });
  };

  const handleToday = () => {
    setAnchorDate('2026-11-23');
    setSelectedDate('2026-11-23');
    updateUrlParams({ date: '2026-11-23' });
  };

  const handlePickDate = (pickedDateStr: string) => {
    setAnchorDate(pickedDateStr);
    setSelectedDate(pickedDateStr);
    updateUrlParams({ date: pickedDateStr });
  };

  // Reset Filters
  const handleResetFilters = () => {
    setMinImportance(-1);
    setSelectedCategory('ALL');
    setIsG20Active(true);
    updateUrlParams({ importance: -1 });
  };

  // 1. Filter Economic Events by selected day, importance, category, and G20
  const filteredEconomicEvents = useMemo(() => {
    return MOCK_ECONOMIC_EVENTS.filter((evt) => {
      // Date filter
      const evtDateStr = evt.releaseTimestampUtc.split('T')[0];
      if (evtDateStr !== selectedDate) return false;

      // Importance predicate
      if (minImportance === 0 && (evt.numericImportance === null || evt.numericImportance < 2)) return false;
      if (minImportance === 1 && (evt.numericImportance === null || evt.numericImportance < 3)) return false;

      // Category filter
      if (selectedCategory !== 'ALL' && evt.category !== selectedCategory) return false;

      // G20 filter
      if (isG20Active) {
        const g20 = ['US', 'EU', 'DE', 'FR', 'GB', 'JP', 'CN', 'IN', 'ID', 'IT', 'CA', 'KR', 'RU', 'BR', 'MX', 'AU', 'SA', 'TR', 'AR', 'ZA'];
        if (!g20.includes(evt.country)) return false;
      }

      return true;
    });
  }, [selectedDate, minImportance, selectedCategory, isG20Active]);

  // 2. Filter Earnings Events by selected day
  const filteredEarningsEvents = useMemo(() => {
    return MOCK_EARNINGS_EVENTS.filter((evt) => evt.reportDate === selectedDate);
  }, [selectedDate]);

  // 3. Filter Dividend Events by selected day
  const filteredDividendEvents = useMemo(() => {
    return MOCK_DIVIDEND_EVENTS.filter((evt) => evt.exDate === selectedDate);
  }, [selectedDate]);

  // 4. Filter IPO Events by selected day
  const filteredIPOEvents = useMemo(() => {
    return MOCK_IPO_EVENTS.filter((evt) => evt.expectedListingDate === selectedDate);
  }, [selectedDate]);

  // Available categories for dropdown
  const categories = useMemo(() => {
    const set = new Set<string>();
    MOCK_ECONOMIC_EVENTS.forEach((e) => set.add(e.category));
    return Array.from(set);
  }, []);

  return (
    <div className="flex flex-col h-full w-full bg-[#131722] text-white">
      {/* Layer 1: Top Bar */}
      <CalendarTopBar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed(!collapsed)}
        timezone={timezone}
        onSelectTimezone={handleSelectTimezone}
        currentTimeStr="10:51 (UTC)"
        isG20Active={isG20Active}
        onToggleG20={() => setIsG20Active(!isG20Active)}
      />

      {/* Layer 2: 7-Day Date Navigation Strip */}
      {!collapsed && (
        <CalendarDateStrip
          days={weekWindow.days}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          weekLabel={weekWindow.weekLabel}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onToday={handleToday}
          onPickDate={handlePickDate}
        />
      )}

      {/* Layer 3: Calendar Mode Pill Tabs */}
      <CalendarTabBar activeDomain={domain} onSelectDomain={handleSelectDomain} />

      {/* Layer 4: Filter Toolbar */}
      <CalendarFilterToolbar
        domain={domain}
        minImportance={minImportance}
        onChangeImportance={handleChangeImportance}
        selectedCategory={selectedCategory}
        onChangeCategory={setSelectedCategory}
        onResetFilters={handleResetFilters}
        categories={categories}
      />

      {/* Layer 5: Event Table by Domain */}
      <div className="flex-1 overflow-y-auto bg-[#131722]">
        {domain === 'economic' && (
          <EconomicEventTable events={filteredEconomicEvents} timezone={timezone} />
        )}
        {domain === 'earnings' && <EarningsEventTable events={filteredEarningsEvents} />}
        {domain === 'dividends' && <DividendEventTable events={filteredDividendEvents} />}
        {domain === 'ipo' && <IPOEventTable events={filteredIPOEvents} />}

        {/* Coming Soon Lazy Load Pill at bottom */}
        <div className="flex justify-center py-6">
          <button className="px-4 py-1.5 rounded-full bg-[#1e222d] border border-[#2a2e39] text-[#787b86] hover:text-white hover:border-[#363a45] text-xs font-medium transition-colors shadow-sm">
            Coming soon
          </button>
        </div>
      </div>
    </div>
  );
};
