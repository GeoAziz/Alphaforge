import { MarketDataProvider } from '@/providers/market-data-provider';
import { ScreenerContainer } from '@/components/screener/screener-container';
import { LandingNavbar } from '@/components/landing/navbar';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Stock Screener: Search & Filter Stocks — AlphaForge',
  description: 'Search, filter and rank stocks with real-time financial metrics, ratios, and technical ratings across all US national exchanges.',
};

export default function StandaloneScreenerPage() {
  return (
    <MarketDataProvider>
      <div className="flex h-screen w-screen flex-col bg-[#131722] text-[#d1d4dc] overflow-hidden">
        {/* Top Global Navigation Bar */}
        <LandingNavbar />

        {/* 100% Full-Width Edge-to-Edge Screener Workstation */}
        <main className="flex-1 w-full overflow-hidden flex flex-col">
          <ScreenerContainer />
        </main>
      </div>
    </MarketDataProvider>
  );
}
