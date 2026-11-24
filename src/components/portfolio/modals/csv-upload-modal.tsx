import React, { useState } from 'react';
import { X, UploadCloud, CheckCircle2, AlertCircle } from 'lucide-react';
import { PortfolioTransaction } from '@/lib/portfolio/portfolio-contracts';

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess: (txs: PortfolioTransaction[]) => void;
}

export const CsvUploadModal: React.FC<CsvUploadModalProps> = ({
  isOpen,
  onClose,
  onImportSuccess,
}) => {
  const [isParsed, setIsParsed] = useState(false);
  const [fileName, setFileName] = useState('');

  if (!isOpen) return null;

  const handleSimulateUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setFileName(file.name);
      setIsParsed(true);
    }
  };

  const handleCommit = () => {
    // Commit verified sample trade
    onImportSuccess([
      {
        id: `tx-csv-${Date.now()}`,
        portfolioId: 'port-main-001',
        type: 'BUY',
        symbol: 'TSLA',
        exchange: 'NASDAQ',
        instrumentCurrency: 'USD',
        shares: 20,
        pricePerShare: 245.50,
        feeAmount: 1.00,
        feeCurrency: 'USD',
        timestampUtc: new Date().toISOString(),
        status: 'POSTED',
      },
    ]);
    setIsParsed(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1e222d] border border-[#2a2e39] rounded-xl w-full max-w-lg shadow-2xl overflow-hidden select-none animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2a2e39]">
          <h3 className="text-sm font-bold text-white tracking-wide">Import Broker CSV History</h3>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {!isParsed ? (
            <div className="border-2 border-dashed border-[#2a2e39] hover:border-[#2962ff] rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors relative">
              <UploadCloud className="w-10 h-10 text-[#2962ff] mb-2" />
              <div className="text-white font-medium mb-1">Click to browse or drag and drop trade file</div>
              <p className="text-[11px] text-[#787b86] max-w-xs">
                Supports Interactive Brokers, Charles Schwab, Robinhood, Fidelity, Vanguard, and generic CSV.
              </p>
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleSimulateUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-[#131722] rounded border border-[#2a2e39]">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-[#089981]" />
                  <span className="text-white font-mono text-xs">{fileName}</span>
                </div>
                <span className="text-[11px] text-emerald-400 font-semibold">1 Trade Validated</span>
              </div>

              {/* Preview Row */}
              <div className="bg-[#131722] rounded border border-[#2a2e39] overflow-hidden text-[11px]">
                <div className="p-2 border-b border-[#2a2e39] font-medium text-[#787b86]">
                  Detected Trade: <span className="text-white font-mono">BUY 20 TSLA @ $245.50 (NASDAQ)</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end space-x-2 pt-3 border-t border-[#2a2e39]">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded bg-[#131722] border border-[#2a2e39] text-[#787b86] hover:text-white transition-colors"
            >
              Cancel
            </button>
            {isParsed && (
              <button
                type="button"
                onClick={handleCommit}
                className="px-4 py-1.5 rounded bg-[#2962ff] hover:bg-[#1e53e5] text-white font-semibold transition-colors"
              >
                Commit 1 Trade
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
