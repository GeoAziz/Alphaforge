'use client';

import { MarketplaceStrategy } from '@/lib/types';
import { MarketplaceCard } from './marketplace-card';

interface MarketplaceGridProps {
  strategies: MarketplaceStrategy[];
  onSubscribe: (strategy: MarketplaceStrategy) => void;
  subscribingId: string | null;
  isLoading: boolean;
}

/**
 * MarketplaceGrid - 12-column responsive grid layout for strategy nodes.
 */
export function MarketplaceGrid({ strategies, onSubscribe, subscribingId, isLoading }: MarketplaceGridProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="h-[500px] rounded-3xl bg-elevated/20 animate-pulse border border-border-subtle" />
        ))}
      </div>
    );
  }

  return (
    strategies.length === 0 ? (
      <div className="rounded-2xl border border-border-subtle bg-elevated/20 p-10 text-center text-sm text-text-secondary" role="status">
        No strategies match the selected search and filters.
      </div>
    ) : (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        {strategies.map((strategy) => (
          <MarketplaceCard 
            key={strategy.id} 
            strategy={strategy} 
            onSubscribe={onSubscribe}
            isSubscribing={subscribingId === strategy.id}
          />
        ))}
      </div>
    )
  );
}
