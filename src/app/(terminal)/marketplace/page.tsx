'use client';

import { useState, useMemo } from 'react';
import { SpotlightCard } from '@/components/shared/spotlight-card';
import { MarketplaceStrategy } from '@/lib/types';
import { Search, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Dialog, 
  DialogContent 
} from '@/components/ui/dialog';
import {
  Sheet,
  SheetContent
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useIsMobile } from '@/hooks/use-mobile';
import { MarketplaceGrid } from '@/components/marketplace/marketplace-grid';
import { MarketplaceDisclaimer } from '@/components/marketplace/marketplace-disclaimer';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { mockMarketplaceStrategies } from '@/data/mock-strategies';

export default function MarketplacePage() {
  const isMobile = useIsMobile();
  const [strategies] = useState<MarketplaceStrategy[]>(mockMarketplaceStrategies);
  const [selectedStrategy, setSelectedStrategy] = useState<MarketplaceStrategy | null>(null);
  const [showDisclaimer, setShowDisclaimer] = useState(false);
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [pricingFilter, setPricingFilter] = useState("all");
  
  const filteredStrategies = useMemo(() => {
    return strategies.filter(s => {
      const matchesSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           s.creator.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesRisk = riskFilter === "all" || s.riskLevel === riskFilter;
      const matchesPricing = pricingFilter === "all" || s.pricingModel === pricingFilter;
      return matchesSearch && matchesRisk && matchesPricing;
    });
  }, [strategies, searchQuery, riskFilter, pricingFilter]);

  function handleSubscribeInitiate(strategy: MarketplaceStrategy) {
    setSelectedStrategy(strategy);
    setShowDisclaimer(true);
  }

  function closeDisclaimer() {
    setShowDisclaimer(false);
    setSelectedStrategy(null);
  }

  return (
    <div className="p-5 md:p-8 space-y-8 pb-24 animate-page">
      <header className="space-y-1">
        <h1 className="text-3xl font-black tracking-tight uppercase leading-none">Marketplace</h1>
        <p className="text-muted-foreground text-sm font-medium">Explore strategy previews. Listing evidence is not verified.</p>
      </header>

      <DemoDataNotice />

      <div className="space-y-4">
        <div className="flex items-center gap-2 px-2">
          <Award size={16} className="text-accent" />
          <h3 className="text-[10px] font-black uppercase tracking-widest text-text-muted">Provider previews</h3>
        </div>
        <SpotlightCard className="p-5 border-accent/10 bg-accent/5 text-sm text-text-secondary">
          Provider reputation, assets, and listing verification are not available from an authoritative source.
        </SpotlightCard>
      </div>

      <div className="flex flex-col lg:flex-row items-center gap-4 bg-elevated/20 p-4 rounded-2xl border border-border-subtle sticky top-4 z-30 backdrop-blur-xl shadow-2xl">
        <div className="relative flex-1 w-full">
          <Search aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
          <Input 
            aria-label="Search strategies or providers"
            placeholder="Search strategies or providers..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12 bg-surface/50 border-border-subtle text-[10px] font-black uppercase tracking-widest"
          />
        </div>
        <div className="flex items-center gap-2 w-full lg:w-auto">
          <Select value={riskFilter} onValueChange={setRiskFilter}>
            <SelectTrigger className="flex-1 lg:w-[140px] h-12 bg-surface/50 border-border-subtle text-[10px] font-black uppercase">
              <SelectValue placeholder="Risk" />
            </SelectTrigger>
            <SelectContent className="glass">
              <SelectItem value="all">All Risk</SelectItem>
              <SelectItem value="Low">Low</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="High">High</SelectItem>
            </SelectContent>
          </Select>
          <Select value={pricingFilter} onValueChange={setPricingFilter}>
            <SelectTrigger className="flex-1 lg:w-[160px] h-12 bg-surface/50 border-border-subtle text-[10px] font-black uppercase">
              <SelectValue placeholder="Model" />
            </SelectTrigger>
            <SelectContent className="glass">
              <SelectItem value="all">All Models</SelectItem>
              <SelectItem value="Subscription">Subscription</SelectItem>
              <SelectItem value="Profit Share">Profit Share</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <MarketplaceGrid 
        strategies={filteredStrategies} 
        onSubscribe={handleSubscribeInitiate}
        subscribingId={null}
        isLoading={false}
      />

      {isMobile ? (
        <Sheet open={showDisclaimer} onOpenChange={(open) => !open && closeDisclaimer()}>
          <SheetContent side="bottom" className="glass border-border-subtle h-[90vh] p-0 rounded-t-3xl overflow-hidden">
            <MarketplaceDisclaimer />
            <div className="p-6 bg-elevated/10 border-t border-border-subtle">
              <Button disabled className="w-full h-14 bg-primary text-primary-foreground font-black uppercase text-xs gap-2 rounded-2xl shadow-xl">
                Subscription unavailable in preview
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      ) : (
        <Dialog open={showDisclaimer} onOpenChange={(open) => !open && closeDisclaimer()}>
          <DialogContent className="glass border-border-subtle sm:max-w-[600px] p-0 overflow-hidden shadow-2xl">
            <MarketplaceDisclaimer />
            <div className="p-8 bg-elevated/10 border-t border-border-subtle flex gap-4">
              <Button variant="ghost" onClick={closeDisclaimer} className="flex-1 h-14 font-black uppercase text-xs">
                Close
              </Button>
              <Button disabled className="flex-[2] h-14 bg-primary text-primary-foreground font-black uppercase text-xs gap-2 rounded-2xl shadow-xl">
                Subscription unavailable in preview
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
