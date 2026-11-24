'use client';

import React, { useState } from 'react';
import { PortfolioTab, PortfolioTransaction } from '@/lib/portfolio/portfolio-contracts';
import {
  MOCK_PORTFOLIO_SUMMARY,
  MOCK_HOLDINGS,
  MOCK_TRANSACTIONS,
} from '@/lib/portfolio/mock-portfolio-data';
import { PortfolioHeader } from './portfolio-header';
import { PortfolioTabs } from './portfolio-tabs';
import { PortfolioOverviewView } from './views/portfolio-overview';
import { PortfolioHoldingsView } from './views/portfolio-holdings';
import { PortfolioLedgerView } from './views/portfolio-ledger';
import { PortfolioAnalysisView } from './views/portfolio-analysis';
import { AddTransactionModal } from './modals/add-transaction-modal';
import { CsvUploadModal } from './modals/csv-upload-modal';

export const PortfolioWorkstation: React.FC = () => {
  const [activeTab, setActiveTab] = useState<PortfolioTab>('overview');
  const [currentPortfolioId, setCurrentPortfolioId] = useState('port-main-001');

  // Modals state
  const [isAddTxOpen, setIsAddTxOpen] = useState(false);
  const [isCsvOpen, setIsCsvOpen] = useState(false);

  // Dynamic state
  const [transactions, setTransactions] = useState(MOCK_TRANSACTIONS);
  const [holdings, setHoldings] = useState(MOCK_HOLDINGS);
  const [summary, setSummary] = useState(MOCK_PORTFOLIO_SUMMARY);

  const portfolios = [
    { id: 'port-main-001', name: 'My main portfolio' },
    { id: 'port-tech-growth', name: 'Tech Core Growth' },
    { id: 'port-crypto-alpha', name: 'Crypto Alpha Vault' },
  ];

  const handleAddTransaction = (newTx: PortfolioTransaction) => {
    setTransactions([newTx, ...transactions]);

    // Update holdings or cash dynamically
    if (newTx.type === 'BUY') {
      const existing = holdings.find((h) => h.symbol === newTx.symbol);
      if (existing) {
        const updated = holdings.map((h) =>
          h.symbol === newTx.symbol
            ? { ...h, shares: h.shares + newTx.shares, marketValue: (h.shares + newTx.shares) * h.currentPrice }
            : h
        );
        setHoldings(updated);
      } else {
        setHoldings([
          ...holdings,
          {
            id: `hold-${newTx.symbol.toLowerCase()}`,
            portfolioId: currentPortfolioId,
            symbol: newTx.symbol,
            exchange: newTx.exchange,
            companyName: `${newTx.symbol} Asset`,
            assetClass: 'STOCK',
            shares: newTx.shares,
            avgBuyPrice: newTx.pricePerShare,
            currentPrice: newTx.pricePerShare * 1.05,
            marketValue: newTx.shares * newTx.pricePerShare * 1.05,
            costBasis: newTx.shares * newTx.pricePerShare,
            unrealizedPnL: newTx.shares * newTx.pricePerShare * 0.05,
            unrealizedPnLPct: 5.0,
            realizedPnL: 0,
            dayChangeAmount: 12.0,
            dayChangePct: 1.2,
            allocationPct: 15.0,
          },
        ]);
      }
    }
  };

  const handleImportCsv = (newTxs: PortfolioTransaction[]) => {
    newTxs.forEach((tx) => handleAddTransaction(tx));
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#131722] text-white overflow-hidden">
      {/* 4-Card Performance Header */}
      <PortfolioHeader
        summary={summary}
        onOpenAddTransaction={() => setIsAddTxOpen(true)}
        onOpenCsvImport={() => setIsCsvOpen(true)}
        portfolios={portfolios}
        currentPortfolioId={currentPortfolioId}
        onSelectPortfolio={setCurrentPortfolioId}
      />

      {/* 4-Pill View Switcher */}
      <PortfolioTabs
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        holdingsCount={holdings.length}
        transactionsCount={transactions.length}
      />

      {/* Main Tab View Canvas */}
      <div className="flex-1 overflow-y-auto bg-[#131722]">
        {activeTab === 'overview' && <PortfolioOverviewView />}
        {activeTab === 'holdings' && (
          <PortfolioHoldingsView
            holdings={holdings}
            onOpenAddTransaction={() => setIsAddTxOpen(true)}
          />
        )}
        {activeTab === 'transactions' && (
          <PortfolioLedgerView
            transactions={transactions}
            onOpenAddTransaction={() => setIsAddTxOpen(true)}
          />
        )}
        {activeTab === 'analysis' && <PortfolioAnalysisView />}
      </div>

      {/* Modals */}
      <AddTransactionModal
        isOpen={isAddTxOpen}
        onClose={() => setIsAddTxOpen(false)}
        onAddTransaction={handleAddTransaction}
      />
      <CsvUploadModal
        isOpen={isCsvOpen}
        onClose={() => setIsCsvOpen(false)}
        onImportSuccess={handleImportCsv}
      />
    </div>
  );
};
