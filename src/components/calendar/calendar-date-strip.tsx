import React, { useRef } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { DayBucketInterval } from '@/lib/calendar/time-adapter';
import { HEADER_DAY_COUNTS } from '@/lib/calendar/fixture-data';

interface CalendarDateStripProps {
  days: DayBucketInterval[];
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  weekLabel: string;
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  onPickDate: (dateStr: string) => void;
}

export const CalendarDateStrip: React.FC<CalendarDateStripProps> = ({
  days,
  selectedDate,
  onSelectDate,
  weekLabel,
  onPrevWeek,
  onNextWeek,
  onToday,
  onPickDate,
}) => {
  const dateInputRef = useRef<HTMLInputElement>(null);

  const handleCalendarClick = () => {
    if (dateInputRef.current) {
      if (typeof dateInputRef.current.showPicker === 'function') {
        dateInputRef.current.showPicker();
      } else {
        dateInputRef.current.focus();
      }
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      onPickDate(e.target.value);
    }
  };

  return (
    <div className="bg-[#131722] border-b border-[#2a2e39] px-4 py-2 select-none">
      {/* Date Navigation Controls */}
      <div className="flex items-center space-x-3 mb-2.5">
        <button
          onClick={onToday}
          className="px-2.5 py-1 text-xs font-medium rounded bg-[#1e222d] border border-[#2a2e39] text-[#d1d4dc] hover:text-white hover:border-[#363a45] transition-colors"
        >
          Today
        </button>

        {/* Date Picker Button with hidden native date input */}
        <div className="relative flex items-center">
          <button
            onClick={handleCalendarClick}
            className="p-1 rounded bg-[#1e222d] border border-[#2a2e39] text-[#787b86] hover:text-white hover:border-[#363a45] transition-colors"
            title="Choose date from calendar"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
          </button>
          <input
            ref={dateInputRef}
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            className="absolute opacity-0 pointer-events-none w-0 h-0"
            tabIndex={-1}
          />
        </div>

        {/* Previous / Next Week Buttons */}
        <div className="flex items-center space-x-1">
          <button
            onClick={onPrevWeek}
            className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
            title="Previous Week"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onNextWeek}
            className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
            title="Next Week"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Current Week Interval Display */}
        <span className="text-xs font-semibold text-white ml-1">{weekLabel}</span>
      </div>

      {/* 7-Day Multi-Class Aggregation Cards */}
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const isSelected = day.dateStr === selectedDate;
          const counts = HEADER_DAY_COUNTS[day.dateStr] || { economic: 0, earnings: 0, dividends: 0 };

          return (
            <button
              key={day.dateStr}
              onClick={() => onSelectDate(day.dateStr)}
              className={`flex flex-col p-2 rounded text-left transition-all border ${
                isSelected
                  ? 'bg-[#1e222d] border-[#2962ff] shadow-sm ring-1 ring-[#2962ff]'
                  : 'bg-[#181b24] border-[#2a2e39] hover:border-[#363a45] hover:bg-[#1e222d]'
              }`}
            >
              {/* Day Header */}
              <div className="flex items-center justify-between mb-1.5">
                <span className={`text-xs font-semibold ${isSelected ? 'text-[#2962ff]' : 'text-white'}`}>
                  {day.dayLabel}
                </span>
                {day.isToday && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2962ff]" title="Today" />
                )}
              </div>

              {/* Event Class Counts */}
              <div className="space-y-0.5 text-[10px] text-[#787b86]">
                {counts.economic > 0 && (
                  <div className="flex justify-between">
                    <span>Economic</span>
                    <span className="text-[#d1d4dc] font-mono">{counts.economic}</span>
                  </div>
                )}
                {counts.earnings > 0 && (
                  <div className="flex justify-between">
                    <span>Earnings</span>
                    <span className="text-[#d1d4dc] font-mono">{counts.earnings}</span>
                  </div>
                )}
                {counts.dividends > 0 && (
                  <div className="flex justify-between">
                    <span>Dividends</span>
                    <span className="text-[#d1d4dc] font-mono">{counts.dividends}</span>
                  </div>
                )}
                {counts.ipo && counts.ipo > 0 ? (
                  <div className="flex justify-between">
                    <span>IPO</span>
                    <span className="text-[#d1d4dc] font-mono">{counts.ipo}</span>
                  </div>
                ) : null}
                {counts.economic === 0 && counts.earnings === 0 && counts.dividends === 0 && !counts.ipo && (
                  <span className="text-[#434651] italic">No scheduled events</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
