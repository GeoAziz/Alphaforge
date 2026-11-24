import React from 'react';
import { PortfolioTransaction } from '@/lib/portfolio/portfolio-contracts';

interface PortfolioLedgerViewProps {
  transactions: PortfolioTransaction[];
  onOpenAddTransaction: () => void;
}

export const PortfolioLedgerView: React.FC<PortfolioLedgerViewProps> = ({
  transactions,
  onOpenAddTransaction,
}) => {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-[#787b86]">
        <p className="text-sm font-medium">Transaction ledger is empty.</p>
        <button
          onClick={onOpenAddTransaction}
          className="mt-3 px-3 py-1.5 rounded bg-[#2962ff] text-white text-xs font-semibold hover:bg-[#1e53e5] transition-colors"
        >
          Post a Trade
        </button>
      </div>
    );
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'BUY':
        return 'bg-[#089981]/20 text-[#089981] border-[#089981]/30';
      case 'SELL':
        return 'bg-[#f23645]/20 text-[#f23645] border-[#f23645]/30';
      case 'DIVIDEND':
        return 'bg-amber-400/20 text-amber-400 border-amber-400/30';
      case 'DEPOSIT':
        return 'bg-[#2962ff]/20 text-[#2962ff] border-[#2962ff]/30';
      default:
        return 'bg-[#1e222d] text-[#787b86] border-[#2a2e39]';
    }
  };

  return (
    <div className="w-full overflow-x-auto select-none">
      <table className="w-full text-left border-collapse text-xs">
        <thead>
          <tr className="border-b border-[#2a2e39] text-[#787b86] text-[11px] font-medium bg-[#131722]/50">
            <th className="py-2.5 px-4 w-28">Date</th>
            <th className="py-2.5 px-3 w-24">Type</th>
            <th className="py-2.5 px-4 w-32">Symbol</th>
            <th className="py-2.5 px-3 w-24 text-right">Shares</th>
            <th className="py-2.5 px-3 w-28 text-right">Price</th>
            <th className="py-2.5 px-4 w-32 text-right">Total Amount</th>
            <th className="py-2.5 px-3 w-20 text-right">Fee</th>
            <th className="py-2.5 px-3 w-24 text-center">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#1e222d] font-mono text-[11px]">
          {transactions.map((tx) => {
            const dateStr = tx.timestampUtc.split('T')[0];

            let symbolDisplay = '—';
            let sharesDisplay = '—';
            let priceDisplay = '—';
            let totalDisplay = '—';
            let feeDisplay = '—';

            if (tx.type === 'BUY' || tx.type === 'SELL') {
              symbolDisplay = `${tx.symbol} (${tx.exchange})`;
              sharesDisplay = tx.shares.toLocaleString();
              priceDisplay = `$${tx.pricePerShare.toFixed(2)}`;
              totalDisplay = `$${(tx.shares * tx.pricePerShare).toFixed(2)}`;
              feeDisplay = `$${tx.feeAmount.toFixed(2)}`;
            } else if (tx.type === 'DIVIDEND') {
              symbolDisplay = `${tx.symbol} (${tx.exchange})`;
              totalDisplay = `+$${tx.netAmount.toFixed(2)}`;
              feeDisplay = `$${tx.withholdingTax.toFixed(2)}`;
            } else if (tx.type === 'DEPOSIT') {
              totalDisplay = `+$${tx.amount.toFixed(2)}`;
            } else if (tx.type === 'WITHDRAWAL') {
              totalDisplay = `-$${tx.amount.toFixed(2)}`;
            }

            return (
              <tr
                key={tx.id}
                className="hover:bg-[#1e222d]/60 transition-colors"
              >
                {/* Date */}
                <td className="py-2.5 px-4 text-[#787b86]">{dateStr}</td>

                {/* Type Badge */}
                <td className="py-2.5 px-3 font-sans">
                  <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${getTypeBadge(tx.type)}`}>
                    {tx.type}
                  </span>
                </td>

                {/* Symbol */}
                <td className="py-2.5 px-4 text-white font-bold">{symbolDisplay}</td>

                {/* Shares */}
                <td className="py-2.5 px-3 text-right text-white">{sharesDisplay}</td>

                {/* Price */}
                <td className="py-2.5 px-3 text-right text-[#787b86]">{priceDisplay}</td>

                {/* Total */}
                <td className="py-2.5 px-4 text-right text-white font-semibold">{totalDisplay}</td>

                {/* Fee */}
                <td className="py-2.5 px-3 text-right text-[#787b86]">{feeDisplay}</td>

                {/* Status */}
                <td className="py-2.5 px-3 text-center font-sans">
                  <span className="text-[10px] text-emerald-400 font-medium">
                    {tx.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
