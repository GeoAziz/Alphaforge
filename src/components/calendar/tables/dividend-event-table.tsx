import React from 'react';
import { DividendEvent } from '@/lib/calendar/domain-contracts';
import Link from 'next/link';

interface DividendEventTableProps {
  events: DividendEvent[];
}

export const DividendEventTable: React.FC<DividendEventTableProps> = ({ events }) => {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#787b86]">
        <p className="text-sm">No ex-dividend distributions for the selected day.</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-4 w-32">Symbol</th>
            <th className="py-2.5 px-4">Company</th>
            <th className="py-2.5 px-3 w-28 text-right">Cash Amount</th>
            <th className="py-2.5 px-3 w-24 text-right">Yield</th>
            <th className="py-2.5 px-4 w-28 text-right">Pay Date</th>
            <th className="py-2.5 px-4 w-28 text-right">Frequency</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e222d] font-mono text-[11px]">
          {events.map((evt) => (
            <tr
              key={evt.id}
              className="hover:bg-[#1e222d]/60 transition-colors group cursor-pointer"
            >
              {/* Symbol & Exchange */}
              <td className="py-2.5 px-4">
                <Link
                  href={`/chart?symbol=${evt.exchange}:${evt.symbol}&event=${evt.id}&eventKind=dividend&v=1`}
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

              {/* Cash Amount */}
              <td className="py-2.5 px-3 text-right text-white font-semibold">
                ${evt.cashAmount.toFixed(2)}
              </td>

              {/* Yield */}
              <td className="py-2.5 px-3 text-right text-[#089981] font-semibold">
                {evt.dividendYieldPct !== null ? `${evt.dividendYieldPct.toFixed(2)}%` : '—'}
              </td>

              {/* Pay Date */}
              <td className="py-2.5 px-4 text-right text-[#787b86]">
                {evt.paymentDate || '—'}
              </td>

              {/* Frequency */}
              <td className="py-2.5 px-4 text-right text-[#787b86] capitalize font-sans text-[11px]">
                {evt.frequency.toLowerCase().replace('_', ' ')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
