import React from 'react';
import { ChevronUp, ChevronDown, Clock, Globe } from 'lucide-react';

interface CalendarTopBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  timezone: string;
  onSelectTimezone: (tz: string) => void;
  currentTimeStr: string;
  isG20Active: boolean;
  onToggleG20: () => void;
}

export const CalendarTopBar: React.FC<CalendarTopBarProps> = ({
  collapsed,
  onToggleCollapse,
  timezone,
  onSelectTimezone,
  currentTimeStr,
  isG20Active,
  onToggleG20,
}) => {
  return (
    <div className="flex items-center justify-between px-4 py-2 bg-[#131722] border-b border-[#2a2e39] text-[#d1d4dc] select-none text-xs">
      {/* Left: Title and Collapse Chevron */}
      <div className="flex items-center space-x-3">
        <h1 className="text-base font-semibold text-white tracking-wide">Calendar</h1>
        <button
          onClick={onToggleCollapse}
          className="p-1 hover:bg-[#2a2e39] rounded text-[#787b86] hover:text-white transition-colors"
          title={collapsed ? 'Expand header dates' : 'Collapse header dates'}
        >
          {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
        </button>
      </div>

      {/* Right: G20 quick-filter badge and Live Clock / Timezone Dropdown */}
      <div className="flex items-center space-x-3">
        {/* G20 Filter Button */}
        <button
          onClick={onToggleG20}
          className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors border ${
            isG20Active
              ? 'bg-[#2962ff]/20 text-[#2962ff] border-[#2962ff]'
              : 'bg-[#1e222d] text-[#787b86] border-[#2a2e39] hover:text-white hover:border-[#363a45]'
          }`}
          title="Filter to G20 economic nations"
        >
          <Globe className="w-3.5 h-3.5 mr-1" />
          <span>G20</span>
        </button>

        {/* Live Clock / Timezone */}
        <div className="flex items-center space-x-1.5 px-2 py-1 bg-[#1e222d] rounded border border-[#2a2e39] text-[#d1d4dc]">
          <Clock className="w-3.5 h-3.5 text-[#787b86]" />
          <span className="font-mono">{currentTimeStr}</span>
          <select
            value={timezone}
            onChange={(e) => onSelectTimezone(e.target.value)}
            className="bg-transparent text-xs text-[#787b86] hover:text-white outline-none cursor-pointer pr-1"
          >
            <option value="UTC" className="bg-[#1e222d] text-white">UTC</option>
            <option value="America/New_York" className="bg-[#1e222d] text-white">America/New_York (EST)</option>
            <option value="Europe/London" className="bg-[#1e222d] text-white">Europe/London (GMT)</option>
            <option value="Asia/Tokyo" className="bg-[#1e222d] text-white">Asia/Tokyo (JST)</option>
            <option value="Asia/Singapore" className="bg-[#1e222d] text-white">Asia/Singapore (SGT)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
