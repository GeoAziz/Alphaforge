import React, { useState } from 'react';
import { EarningsEvent } from '@/lib/calendar/domain-contracts';
import { exportToIcs } from '@/lib/calendar/export-ics';
import { ChevronRight, ChevronDown, CalendarPlus, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface EarningsEventTableProps {
  events: EarningsEvent[];
}

export const EarningsEventTable: React.FC<EarningsEventTableProps> = ({ events }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#787b86]">
        <p className="text-sm">No earnings announcements for the selected day.</p>
        <p className="text-xs text-[#434651] mt-1">Select another day or check next week's schedule.</p>
      </div>
    );
  }

  const formatMarketCap = (amount: number) => {
    if (amount >= 1e12) return `$${(amount / 1e12).toFixed(2)}T`;
    if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)}B`;
    if (amount >= 1e6) return `$${(amount / 1e6).toFixed(2)}M`;
    return `$${amount.toLocaleString()}`;
  };

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedId(expandedId === id ? null : id);
  };

  const handleExportIcs = (evt: EarningsEvent, e: React.MouseEvent) => {
    e.stopPropagation();
    const releaseTime = evt.releaseTimestampUtc || `${evt.reportDate}T21:00:00.000Z`;
    exportToIcs({
      title: `${evt.symbol} (${evt.companyName}) Q${evt.fiscalQuarter} Earnings`,
      description: `Earnings Announcement for ${evt.companyName}\\nFiscal Period: ${evt.fiscalPeriod}\\nTiming: ${evt.releaseTimeOfDay}\\nEPS Estimate: $${evt.epsForecast ?? 'N/A'}\\nRevenue Estimate: $${evt.revenueForecast ?? 'N/A'}B`,
      startDateUtc: releaseTime,
      durationMinutes: 45,
    });
  };

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-2 w-8 text-center"></th>
            <th className="py-2.5 px-4 w-32">Symbol</th>
            <th className="py-2.5 px-4">Company</th>
            <th className="py-2.5 px-3 w-24">Timing</th>
            <th className="py-2.5 px-4 w-28 text-right">EPS Act / Est</th>
            <th className="py-2.5 px-4 w-28 text-right">Rev Act / Est</th>
            <th className="py-2.5 px-4 w-28 text-right">Market Cap</th>
            <th className="py-2.5 px-3 w-16 text-center">Export</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e222d] font-mono text-[11px]">
          {events.map((evt) => {
            const epsBeat =
              evt.epsActual !== null && evt.epsForecast !== null
                ? evt.epsActual >= evt.epsForecast
                : null;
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

                  {/* Symbol & Exchange */}
                  <td className="py-2.5 px-4">
                    <Link
                      href={`/chart?symbol=${evt.exchange}:${evt.symbol}&event=${evt.id}&eventKind=earnings&v=1`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-bold text-white group-hover:text-[#2962ff] transition-colors"
                    >
                      {evt.symbol}
                    </Link>
                    <span className="text-[10px] text-[#787b86] ml-1.5">{evt.exchange}</span>
                  </td>

                  {/* Company Name */}
                  <td className="py-2.5 px-4 font-sans text-[#d1d4dc] font-medium">
                    {evt.companyName}
                  </td>

                  {/* Release Timing */}
                  <td className="py-2.5 px-3 font-sans">
                    <span className="px-1.5 py-0.5 rounded bg-[#1e222d] border border-[#2a2e39] text-[10px] text-[#787b86]">
                      {evt.releaseTimeOfDay === 'AFTER_MARKET_CLOSE'
                        ? 'AMC'
                        : evt.releaseTimeOfDay === 'BEFORE_MARKET_OPEN'
                        ? 'BMO'
                        : 'During'}
                    </span>
                  </td>

                  {/* EPS Actual / Forecast */}
                  <td className="py-2.5 px-4 text-right">
                    <span
                      className={`font-semibold ${
                        epsBeat === true
                          ? 'text-[#089981]'
                          : epsBeat === false
                          ? 'text-[#f23645]'
                          : 'text-white'
                      }`}
                    >
                      {evt.epsActual !== null ? `$${evt.epsActual.toFixed(2)}` : '—'}
                    </span>
                    <span className="text-[#787b86] ml-1 text-[10px]">
                      / {evt.epsForecast !== null ? `$${evt.epsForecast.toFixed(2)}` : '—'}
                    </span>
                  </td>

                  {/* Revenue Actual / Forecast */}
                  <td className="py-2.5 px-4 text-right text-[#d1d4dc]">
                    <span>
                      {evt.revenueActual !== null ? `$${evt.revenueActual}B` : '—'}
                    </span>
                    <span className="text-[#787b86] ml-1 text-[10px]">
                      / {evt.revenueForecast !== null ? `$${evt.revenueForecast}B` : '—'}
                    </span>
                  </td>

                  {/* Market Cap Snapshot */}
                  <td className="py-2.5 px-4 text-right text-[#787b86]">
                    {evt.marketCapSnapshot
                      ? formatMarketCap(evt.marketCapSnapshot.amount)
                      : '—'}
                  </td>

                  {/* Export Button */}
                  <td className="py-2.5 px-3 text-center">
                    <button
                      onClick={(e) => handleExportIcs(evt, e)}
                      className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-[#2962ff] transition-colors"
                      title="Add to personal calendar (.ics)"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>

                {/* Inline Accordion Detail View */}
                {isExpanded && (
                  <tr className="bg-[#181b24] text-xs font-sans">
                    <td colSpan={8} className="py-3 px-6 border-b border-[#2a2e39]">
                      <div className="grid grid-cols-4 gap-4">
                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            Reporting Scope
                          </span>
                          <p className="text-white font-medium">{evt.companyName}</p>
                          <p className="text-[#787b86] text-[11px]">Period: {evt.fiscalPeriod} (Q{evt.fiscalQuarter})</p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            Year-over-Year Trajectory
                          </span>
                          <p className="text-[#d1d4dc] text-[11px]">
                            Prior Year EPS: <span className="font-mono text-white">${evt.epsPriorYear?.toFixed(2) ?? 'N/A'}</span>
                          </p>
                          <p className="text-[#787b86] text-[11px]">
                            Report Date: <span className="font-mono">{evt.reportDate}</span>
                          </p>
                        </div>

                        <div className="space-y-1">
                          <span className="text-[10px] uppercase text-[#787b86] tracking-wider font-semibold">
                            SEC Provenance
                          </span>
                          <p className="text-[#787b86] text-[11px] truncate">Accession: {evt.provenance.sourceRecordId}</p>
                          <p className="text-[#787b86] text-[11px]">Status: Unaudited Form 10-Q</p>
                        </div>

                        <div className="flex flex-col justify-center items-end space-y-1.5">
                          <Link
                            href={`/screener?preset=earnings_announcements`}
                            className="px-2.5 py-1 rounded bg-[#2962ff]/10 hover:bg-[#2962ff]/20 text-[#2962ff] border border-[#2962ff]/30 text-[11px] font-medium transition-colors flex items-center space-x-1"
                          >
                            <span>Screen Peers</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </Link>
                          <Link
                            href={`/chart?symbol=${evt.exchange}:${evt.symbol}&event=${evt.id}&eventKind=earnings&v=1`}
                            className="text-[#787b86] hover:text-white text-[11px] underline"
                          >
                            Launch Superchart →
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
