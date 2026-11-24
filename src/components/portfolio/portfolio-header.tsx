import React from 'react';
import { PortfolioSummary } from '@/lib/portfolio/portfolio-contracts';
import { Plus, ArrowUpRight, TrendingUp, DollarSign, Wallet, FileText, ChevronDown } from 'lucide-react';

interface PortfolioHeaderProps {
  summary: PortfolioSummary;
  onOpenAddTransaction: () => void;
  onOpenCsvImport: () => void;
  portfolios: { id: string; name: string }[];
  currentPortfolioId: string;
  onSelectPortfolio: (id: string) => void;
}

export const PortfolioHeader: React.FC<PortfolioHeaderProps> = ({
  summary,
  onOpenAddTransaction,
  onOpenCsvImport,
  portfolios,
  currentPortfolioId,
  onSelectPortfolio,
}) => {
  return (
    <div className="bg-[#131722] border-b border-[#2a2e39] p-4 select-none">
      {/* Top Row: Portfolio Name Selector & Action Buttons */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 text-lg font-bold text-white">
            <span className="text-red-500 text-sm">❤️</span>
            <select
              value={currentPortfolioId}
              onChange={(e) => onSelectPortfolio(e.target.value)}
              className="bg-transparent text-lg font-bold text-white hover:text-[#2962ff] outline-none cursor-pointer pr-2 appearance-none"
            >
              {portfolios.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#1e222d] text-white">
                  {p.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-[#787b86]" />
          </div>
          <span className="text-xs text-[#787b86] hidden md:inline-block">
            {summary.description}
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenCsvImport}
            className="flex items-center space-x-1 px-3 py-1.5 rounded bg-[#1e222d] border border-[#2a2e39] text-[#d1d4dc] hover:text-white hover:border-[#363a45] text-xs font-medium transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[#787b86]" />
            <span>Import CSV</span>
          </button>
          <button
            onClick={onOpenAddTransaction}
            className="flex items-center space-x-1 px-3 py-1.5 rounded bg-[#2962ff] hover:bg-[#1e53e5] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {/* 4-Card Institutional Performance Header (Exact Reconciled Reference Values) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1: Portfolio Value */}
        <div className="p-3.5 rounded bg-[#1e222d] border border-[#2a2e39] hover:border-[#363a45] transition-all">
          <div className="flex items-center justify-between text-[#787b86] text-xs mb-1">
            <span className="font-medium">Portfolio value</span>
            <Wallet className="w-3.5 h-3.5 text-[#2962ff]" />
          </div>
          <div className="text-xl font-bold font-mono text-white tracking-tight">
            +${summary.portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
            <span className="text-xs text-[#787b86] font-normal">{summary.currency}</span>
          </div>
          <div className="text-[11px] text-[#787b86] mt-1 font-mono">
            Cash ${summary.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>

        {/* Card 2: Unrealized Gain */}
        <div className="p-3.5 rounded bg-[#1e222d] border border-[#2a2e39] hover:border-[#363a45] transition-all">
          <div className="flex items-center justify-between text-[#787b86] text-xs mb-1">
            <span className="font-medium">Unrealized gain</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#089981]" />
          </div>
          <div className="text-xl font-bold font-mono text-[#089981] tracking-tight">
            +${summary.unrealizedGain.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
            <span className="text-xs font-medium">+{summary.unrealizedGainPct.toFixed(2)}%</span>
          </div>
          <div className="text-[11px] text-[#787b86] mt-1 font-mono">
            Last day <span className="text-[#089981]">+{summary.lastDayGain.toFixed(2)} (+{summary.lastDayGainPct.toFixed(2)}%)</span>
          </div>
        </div>

        {/* Card 3: Realized Gain */}
        <div className="p-3.5 rounded bg-[#1e222d] border border-[#2a2e39] hover:border-[#363a45] transition-all">
          <div className="flex items-center justify-between text-[#787b86] text-xs mb-1">
            <span className="font-medium">Realized gain</span>
            <DollarSign className="w-3.5 h-3.5 text-[#089981]" />
          </div>
          <div className="text-xl font-bold font-mono text-white tracking-tight">
            +${summary.realizedGain.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
            <span className="text-xs text-[#787b86] font-normal">{summary.currency}</span>
          </div>
          <div className="text-[11px] text-[#787b86] mt-1 font-mono">
            Total dividends <span className="text-[#089981]">+{summary.totalDividends.toFixed(2)} {summary.currency}</span>
          </div>
        </div>

        {/* Card 4: Total Gain */}
        <div className="p-3.5 rounded bg-[#1e222d] border border-[#2a2e39] hover:border-[#363a45] transition-all">
          <div className="flex items-center justify-between text-[#787b86] text-xs mb-1">
            <span className="font-medium">Total gain</span>
            <TrendingUp className="w-3.5 h-3.5 text-[#089981]" />
          </div>
          <div className="text-xl font-bold font-mono text-[#089981] tracking-tight">
            +${summary.totalGain.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
            <span className="text-xs font-medium">+{summary.totalGainPct.toFixed(2)}%</span>
          </div>
          <div className="text-[11px] text-[#787b86] mt-1 font-mono">
            Annualized yield <span className="text-white font-medium">{summary.annualizedYieldPct}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
