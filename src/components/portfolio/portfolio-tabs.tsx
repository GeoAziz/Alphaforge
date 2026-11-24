import React from 'react';
import { PortfolioTab } from '@/lib/portfolio/portfolio-contracts';
import { LayoutDashboard, PieChart, ListFilter, BarChart3 } from 'lucide-react';

interface PortfolioTabsProps {
  activeTab: PortfolioTab;
  onSelectTab: (tab: PortfolioTab) => void;
  holdingsCount: number;
  transactionsCount: number;
}

export const PortfolioTabs: React.FC<PortfolioTabsProps> = ({
  activeTab,
  onSelectTab,
  holdingsCount,
  transactionsCount,
}) => {
  const tabs: { id: PortfolioTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" /> },
    { id: 'holdings', label: 'Holdings', icon: <PieChart className="w-3.5 h-3.5 mr-1.5" />, badge: holdingsCount },
    { id: 'transactions', label: 'Transactions', icon: <ListFilter className="w-3.5 h-3.5 mr-1.5" />, badge: transactionsCount },
    { id: 'analysis', label: 'Analysis', icon: <BarChart3 className="w-3.5 h-3.5 mr-1.5" /> },
  ];

  return (
    <div className="flex items-center space-x-1 px-4 bg-[#131722] border-b border-[#2a2e39] select-none">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onSelectTab(tab.id)}
            className={`flex items-center px-4 py-3 text-xs font-semibold border-b-2 transition-colors ${
              isActive
                ? 'border-[#2962ff] text-white bg-[#1e222d]/40'
                : 'border-transparent text-[#787b86] hover:text-[#d1d4dc] hover:bg-[#1e222d]/20'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span className={`ml-2 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                isActive ? 'bg-[#2962ff]/20 text-[#2962ff]' : 'bg-[#2a2e39] text-[#787b86]'
              }`}>
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
