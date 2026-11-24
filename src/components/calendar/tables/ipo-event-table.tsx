import React from 'react';
import { IPOEvent } from '@/lib/calendar/domain-contracts';
import Link from 'next/link';

interface IPOEventTableProps {
  events: IPOEvent[];
}

export const IPOEventTable: React.FC<IPOEventTableProps> = ({ events }) => {
  if (events.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-[#787b86]">
        <p className="text-sm">No IPO filings or listings for the selected day.</p>
      </div>
    );
  }

  const formatDealSize = (amount: number | null) => {
    if (!amount) return '—';
    if (amount >= 1e9) return `$${(amount / 1e9).toFixed(2)}B`;
    if (amount >= 1e6) return `$${(amount / 1e6).toFixed(2)}M`;
    return `$${amount.toLocaleString()}`;
  };

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-4 w-32">Symbol</th>
            <th className="py-2.5 px-4">Company</th>
            <th className="py-2.5 px-3 w-28">Status</th>
            <th className="py-2.5 px-3 w-32 text-right">Offer Price</th>
            <th className="py-2.5 px-4 w-28 text-right">Shares Offered</th>
            <th className="py-2.5 px-4 w-28 text-right">Deal Size</th>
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
                {evt.symbol ? (
                  <Link
                    href={`/chart?symbol=${evt.exchange || 'NASDAQ'}:${evt.symbol}&event=${evt.id}&eventKind=ipo&v=1`}
                    className="font-bold text-white group-hover:text-[#2962ff] transition-colors"
                  >
                    {evt.symbol}
                  </Link>
                ) : (
                  <span className="text-[#434651] italic font-sans text-[11px]">Pending</span>
                )}
                {evt.exchange && (
                  <span className="text-[10px] text-[#787b86] ml-1.5">{evt.exchange}</span>
                )}
              </td>

              {/* Company Name */}
              <td className="py-2.5 px-4 font-sans text-[#d1d4dc] font-medium">
                {evt.companyName}
              </td>

              {/* Status */}
              <td className="py-2.5 px-3 font-sans">
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                    evt.status === 'PRICED'
                      ? 'bg-[#089981]/20 text-[#089981] border-[#089981]/30'
                      : evt.status === 'UPCOMING'
                      ? 'bg-[#2962ff]/20 text-[#2962ff] border-[#2962ff]/30'
                      : 'bg-[#1e222d] text-[#787b86] border-[#2a2e39]'
                  }`}
                >
                  {evt.status}
                </span>
              </td>

              {/* Offer Price Range or Final */}
              <td className="py-2.5 px-3 text-right text-white font-semibold">
                {evt.finalOfferPrice
                  ? `$${evt.finalOfferPrice.toFixed(2)}`
                  : evt.offerPriceLow && evt.offerPriceHigh
                  ? `$${evt.offerPriceLow} - $${evt.offerPriceHigh}`
                  : '—'}
              </td>

              {/* Shares Offered */}
              <td className="py-2.5 px-4 text-right text-[#787b86]">
                {evt.sharesOffered ? evt.sharesOffered.toLocaleString() : '—'}
              </td>

              {/* Deal Size */}
              <td className="py-2.5 px-4 text-right text-[#d1d4dc]">
                {formatDealSize(evt.dealSizeAmount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
