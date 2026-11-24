import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import { PortfolioTransaction } from '@/lib/portfolio/portfolio-contracts';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTransaction: (tx: PortfolioTransaction) => void;
}

export const AddTransactionModal: React.FC<AddTransactionModalProps> = ({
  isOpen,
  onClose,
  onAddTransaction,
}) => {
  const [type, setType] = useState<'BUY' | 'SELL' | 'DEPOSIT'>('BUY');
  const [symbol, setSymbol] = useState('NVDA');
  const [exchange, setExchange] = useState('NASDAQ');
  const [shares, setShares] = useState('10');
  const [price, setPrice] = useState('145.00');
  const [fee, setFee] = useState('2.00');
  const [amount, setAmount] = useState('1000.00');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (type === 'BUY' || type === 'SELL') {
      onAddTransaction({
        id: `tx-${Date.now()}`,
        portfolioId: 'port-main-001',
        type,
        symbol: symbol.toUpperCase(),
        exchange,
        instrumentCurrency: 'USD',
        shares: parseFloat(shares) || 1,
        pricePerShare: parseFloat(price) || 0,
        feeAmount: parseFloat(fee) || 0,
        feeCurrency: 'USD',
        timestampUtc: new Date().toISOString(),
        status: 'POSTED',
      });
    } else {
      onAddTransaction({
        id: `tx-${Date.now()}`,
        portfolioId: 'port-main-001',
        type: 'DEPOSIT',
        amount: parseFloat(amount) || 100,
        currency: 'USD',
        depositSource: 'Bank Transfer',
        timestampUtc: new Date().toISOString(),
        status: 'POSTED',
      });
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl w-full max-w-md shadow-2xl overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2e39]">
          <h3 className="text-sm font-bold text-white tracking-wide">Add Transaction</h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {/* Transaction Type Selector */}
          <div>
            <label className="text-[11px] text-[#787b86] font-medium block mb-1.5 uppercase">
              Action
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['BUY', 'SELL', 'DEPOSIT'] as const).map((t) => (
                <button
                  type="button"
                  key={t}
                  onClick={() => setType(t)}
                  className={`py-1.5 rounded font-semibold text-xs border transition-colors ${
                    type === t
                      ? t === 'BUY'
                        ? 'bg-[#089981]/20 border-[#089981] text-[#089981]'
                        : t === 'SELL'
                        ? 'bg-[#f23645]/20 border-[#f23645] text-[#f23645]'
                        : 'bg-[#2962ff]/20 border-[#2962ff] text-[#2962ff]'
                      : 'bg-[#131722] border-[#2a2e39] text-[#787b86] hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Trade Inputs */}
          {type !== 'DEPOSIT' ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                    Symbol
                  </label>
                  <input
                    type="text"
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    required
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white font-mono uppercase outline-none focus:border-[#2962ff]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                    Exchange
                  </label>
                  <select
                    value={exchange}
                    onChange={(e) => setExchange(e.target.value)}
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white outline-none cursor-pointer"
                  >
                    <option value="NASDAQ">NASDAQ</option>
                    <option value="NYSE">NYSE</option>
                    <option value="BINANCE">BINANCE</option>
                    <option value="TSE">TSE</option>
                    <option value="LSE">LSE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                    Shares / Quantity
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={shares}
                    onChange={(e) => setShares(e.target.value)}
                    required
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white font-mono outline-none focus:border-[#2962ff]"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                    Price per Share ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    required
                    className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white font-mono outline-none focus:border-[#2962ff]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                  Commission / Fees ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white font-mono outline-none focus:border-[#2962ff]"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="text-[11px] text-[#787b86] font-medium block mb-1">
                Deposit Amount ($)
              </label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full bg-[#131722] border border-[#2a2e39] rounded px-3 py-1.5 text-white font-mono outline-none focus:border-[#2962ff]"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[#2a2e39]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded bg-[#131722] border border-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center space-x-1 px-4 py-1.5 rounded bg-[#2962ff] hover:bg-[#1e53e5] text-white font-semibold transition-colors shadow-sm"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Record Trade</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
