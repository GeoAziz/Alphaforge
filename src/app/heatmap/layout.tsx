import React from 'react';
import { MarketDataProvider } from '@/providers/market-data-provider';

export default function HeatmapLayout({ children }: { children: React.ReactNode }) {
  return <MarketDataProvider>{children}</MarketDataProvider>;
}
