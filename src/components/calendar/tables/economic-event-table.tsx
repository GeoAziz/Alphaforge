import React, { useState } from 'react';
import { EconomicEvent } from '@/lib/calendar/domain-contracts';
import { formatTimeInZone } from '@/lib/calendar/time-adapter';
import { exportToIcs, getGoogleCalendarUrl } from '@/lib/calendar/export-ics';
import { ChevronRight, ChevronDown, CalendarPlus, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface EconomicEventTableProps {
  events: EconomicEvent[];
  timezone: string;
}

export const EconomicEventTable: React.FC<EconomicEventTableProps> = ({ events, timezone }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#787b86]">
        <p className="text-sm">No economic events match the selected criteria.</p>
        <p className="text-xs text-[#434651] mt-1">Try resetting filters or selecting another day.</p>
      </div>
    );
  }

  const getFlagEmoji = (countryCode: string) => {
    if (countryCode === 'EU') return '🇪🇺';
    const codePoints = countryCode
      .toUpperCase()
      .split('')
      .map((char) => 127397 + char.charCodeAt(0));
    return String.fromCodePoint(...codePoints);
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedId(expandedId === id ? null : id);
  };

  const handleExportIcs = (evt: EconomicEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    exportToIcs({
      title: `${evt.countryName}: ${evt.indicatorName}`,
      description: `Macroeconomic Release: ${evt.indicatorName}\\nPeriod: ${evt.period}\\nForecast: ${evt.forecast ?? 'N/A'}${evt.unit}\\nPrior: ${evt.prior ?? 'N/A'}${evt.unit}`,
      startDateUtc: evt.releaseTimestampUtc,
      durationMinutes: 30,
    });
  };

  const handleGoogleCalendar = (evt: EconomicEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getGoogleCalendarUrl({
      title: `${evt.countryName}: ${evt.indicatorName}`,
      description: `Macroeconomic Release: ${evt.indicatorName}\nPeriod: ${evt.period}\nForecast: ${evt.forecast ?? 'N/A'}${evt.unit}\nPrior: ${evt.prior ?? 'N/A'}${evt.unit}`,
      startDateUtc: evt.releaseTimestampUtc,
      durationMinutes: 30,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-2 w-8 text-center"></th>
            <th className="py-2.5 px-3 w-20">Time</th>
            <th className="py-2.5 px-3 w-36">Country</th>
            <th className="py-2.5 px-2 w-10 text-center">Imp</th>
            <th className="py-2.5 px-4">Event</th>
            <th className="py-2.5 px-4 w-24 text-right">Actual</th>
            <th className="py-2.5 px-4 w-24 text-right">Forecast</th>
            <th className="py-2.5 px-4 w-24 text-right">Prior</th>
            <th className="py-2.5 px-3 w-16 text-center">Export</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e222d] font-mono text-[11px]">
          {events.map((evt) => {
            const timeStr = formatTimeInZone(evt.releaseTimestampUtc, timezone);
            const isExpanded = expandedId === evt.id;

            return (
              <React.Fragment key={evt.id}>
                <tr
                  onClick={(e) => toggleExpand(evt.id, e)}
                  className={`hover:bg-[#1e222d]/60 transition-colors group cursor-pointer ${
                    isExpanded ? 'bg-[#1e222d]/40' : ''
                  }`}
                >
                  {/* Accordion Chevron */}
                  <td className="py-2.5 px-2 text-center text-[#787b86] group-hover:text-white">
                    {isExpanded ? <ChevronDown className="w-3.5 h-3.5 mx-auto" /> : <ChevronRight className="w-3.5 h-3.5 mx-auto opacity-60 group-hover:opacity-100" />}
                  </td>

                  {/* Time */}
                  <td className="py-2.5 px-3 text-[#787b86] font-normal">{timeStr}</td>

                  {/* Country */}
                  <td className="py-2.5 px-3 font-sans">
                    <div className="flex items-center space-x-2">
                      <span className="text-base leading-none">{getFlagEmoji(evt.country)}</span>
                      <span className="text-[#d1d4dc] font-medium truncate max-w-[100px]">
                        {evt.countryName}
                      </span>
                    </div>
                  </td>

                  {/* Importance */}
                  <td className="py-2.5 px-2 text-center">
                    <div className="inline-flex items-end space-x-0.5 h-3">
                      <div
                        className={`w-0.5 rounded-sm h-1 ${
                          evt.numericImportance && evt.numericImportance >= 1 ? 'bg-[#2962ff]' : 'bg-[#363a45]'
                        }`}
                      />
                      <div
                        className={`w-0.5 rounded-sm h-2 ${
                          evt.numericImportance && evt.numericImportance >= 2 ? 'bg-[#2962ff]' : 'bg-[#363a45]'
                        }`}
                      />
                      <div
                        className={`w-0.5 rounded-sm h-3 ${
                          evt.numericImportance && evt.numericImportance >= 3 ? 'bg-[#2962ff]' : 'bg-[#363a45]'
                        }`}
                      />
                    </div>
                  </td>

                  {/* Event Indicator Name & Link to Chart */}
                  <td className="py-2.5 px-4 font-sans">
                    <div className="flex items-center space-x-2">
                      <Link
                        href={`/chart?symbol=ECONOMICS:${evt.country}_${evt.indicatorId}&event=${evt.id}&v=1`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#d1d4dc] group-hover:text-[#2962ff] transition-colors font-medium hover:underline flex items-center space-x-1"
                        title={`Open chart for ${evt.indicatorName}`}
                      >
                        <span>{evt.indicatorName}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-0 group-hover:opacity-70 transition-opacity" />
                      </Link>
                      <span className="text-[10px] text-[#787b86]">({evt.period})</span>
                    </div>
                  </td>

                  {/* Actual */}
                  <td className="py-2.5 px-4 text-right font-semibold">
                    {evt.actual !== null ? (
                      <span className="text-white">
                        {evt.actual}
                        {evt.unit}
                      </span>
                    ) : (
                      <span className="text-[#434651]">—</span>
                    )}
                  </td>

                  {/* Forecast */}
                  <td className="py-2.5 px-4 text-right text-[#787b86]">
                    {evt.forecast !== null ? (
                      <span>
                        {evt.forecast}
                        {evt.unit}
                      </span>
                    ) : (
                      <span className="text-[#434651]">—</span>
                    )}
                  </td>

                  {/* Prior */}
                  <td className="py-2.5 px-4 text-right text-[#787b86]">
                    {evt.prior !== null ? (
                      <span>
                        {evt.prior}
                        {evt.unit}
                      </span>
                    ) : (
                      <span className="text-[#434651]">—</span>
                    )}
                  </td>

                  {/* Export Actions */}
                  <td className="py-2.5 px-3 text-center">
                    <div className="flex items-center justify-center space-x-1">
                      <button
                        onClick={(e) => handleExportIcs(evt, e)}
                        className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-[#2962ff] transition-colors"
                        title="Download .ics event file"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Inline Accordion Detail View */}
                {isExpanded && (
                  <tr className="bg-[#181b24] text-xs font-sans">
                    <td colSpan={9} className="py-3 px-6 border-b border-[#2a2e39]">
                      <div className="grid grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            Indicator Details
                          </span>
                          <p className="text-white font-medium">{evt.indicatorName}</p>
                          <p className="text-[#787b86] text-[11px]">Category: {evt.category}</p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            Consensus Dispersion
                          </span>
                          <p className="text-[#d1d4dc] text-[11px]">
                            Forecast: <span className="text-white font-mono">{evt.forecast ?? 'Unassigned'}{evt.unit}</span>
                          </p>
                          <p className="text-[#787b86] text-[11px]">
                            Prior Revision: <span className="font-mono">{evt.revisedPrior ?? 'None'}</span>
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            Audit & Provenance
                          </span>
                          <p className="text-[#787b86] text-[11px] truncate">Source: {evt.provenance.sourceIdentity}</p>
                          <p className="text-[#787b86] text-[11px]">Class: <span className="text-emerald-400 font-mono text-[10px]">{evt.provenance.classification}</span></p>
                        </div>

                        <div className="flex flex-col justify-center items-end space-y-1.5">
                          <button
                            onClick={(e) => handleGoogleCalendar(evt, e)}
                            className="px-2.5 py-1 rounded bg-[#2962ff]/10 hover:bg-[#2962ff]/20 text-[#2962ff] border border-[#2962ff]/30 text-[11px] font-medium transition-colors"
                          >
                            Add to Google Calendar
                          </button>
                          <Link
                            href={`/chart?symbol=ECONOMICS:${evt.country}_${evt.indicatorId}&event=${evt.id}&v=1`}
                            className="text-[#787b86] hover:text-white text-[11px] underline"
                          >
                            Open Institutional Chart →
                          </Link>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
