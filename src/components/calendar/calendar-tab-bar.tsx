import React from 'react';
import { CalendarDomain } from '@/lib/calendar/domain-contracts';

interface CalendarTabBarProps {
  activeDomain: CalendarDomain;
  onSelectDomain: (domain: CalendarDomain) => void;
}

export const CalendarTabBar: React.FC<CalendarTabBarProps> = ({
  activeDomain,
  onSelectDomain,
}) => {
  const tabs: { domain: CalendarDomain; label: string }[] = [
    { domain: 'economic', label: 'Economic' },
    { domain: 'earnings', label: 'Earnings' },
    { domain: 'dividends', label: 'Dividends' },
    { domain: 'ipo', label: 'IPO' },
  ];

  return (
    <div className="flex items-center space-x-1 px-4 py-2 bg-[#131722] border-b border-[#2a2e39] select-none">
      {tabs.map((tab) => {
        const isActive = activeDomain === tab.domain;
        return (
          <button
            key={tab.domain}
            onClick={() => onSelectDomain(tab.domain)}
            className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
              isActive
                ? 'bg-white text-black shadow'
                : 'bg-[#1e222d] text-[#787b86] hover:text-white hover:bg-[#2a2e39]'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};
