import { ScreenerStockItem } from './mock-universe';
import { getUniverseByAssetClass } from './multi-asset-universe';
import { ScreenerQueryRequest, FilterNode } from './query-ast';
import { evaluateFilterNode } from './canonical-metrics';

export interface ScreenerQueryResult {
  data: ScreenerStockItem[];
  totalMatching: number;
  hasMore: boolean;
  nextCursor?: string;
  executionTimeMs: number;
}

export function executeScreenerQuery(req: ScreenerQueryRequest): ScreenerQueryResult {
  const startTime = Date.now();
  const assetClass = req.universe?.assetClass || 'STOCKS';
  let items = [...getUniverseByAssetClass(assetClass)];

  // 1. Universe filtering
  if (req.universe) {
    if (req.universe.exchanges && !req.universe.exchanges.includes('ALL')) {
      items = items.filter((item) => req.universe.exchanges.includes(item.exchange as any));
    }
    if (!req.universe.includeHalted) {
      items = items.filter((item) => item.trading_status === 'ACTIVE');
    }
  }

  // 2. Search query filtering
  if (req.searchQuery && req.searchQuery.trim().length > 0) {
    const q = req.searchQuery.trim().toLowerCase();
    items = items.filter(
      (item) => item.symbol.toLowerCase().includes(q) || item.name.toLowerCase().includes(q)
    );
  }

  // 3. Filter AST evaluation
  if (req.filterTree) {
    items = items.filter((item) => evaluateFilterNode(item, req.filterTree as FilterNode));
  }

  // 4. Sorting with deterministic NULLS LAST and instrument_id tie-breaker
  const sortMetric = req.sort.metric as keyof ScreenerStockItem;
  const isAsc = req.sort.direction === 'asc';
  const nullsFirst = req.sort.nullsPlacement === 'first';

  items.sort((a, b) => {
    const valA = a[sortMetric];
    const valB = b[sortMetric];

    if (valA === null || valA === undefined) {
      if (valB === null || valB === undefined) {
        return a.instrument_id.localeCompare(b.instrument_id);
      }
      return nullsFirst ? -1 : 1;
    }
    if (valB === null || valB === undefined) {
      return nullsFirst ? 1 : -1;
    }

    if (valA < valB) return isAsc ? -1 : 1;
    if (valA > valB) return isAsc ? 1 : -1;

    return a.instrument_id.localeCompare(b.instrument_id);
  });

  const totalMatching = items.length;
  const limit = req.limit || 50;
  const pagedItems = items.slice(0, limit);
  const hasMore = items.length > limit;

  let nextCursor: string | undefined;
  if (hasMore && pagedItems.length > 0) {
    const lastItem = pagedItems[pagedItems.length - 1];
    nextCursor = Buffer.from(
      JSON.stringify({
        lastValue: lastItem[sortMetric],
        lastInstrumentId: lastItem.instrument_id,
        asOf: new Date().toISOString(),
      })
    ).toString('base64');
  }

  return {
    data: pagedItems,
    totalMatching,
    hasMore,
    nextCursor,
    executionTimeMs: Date.now() - startTime,
  };
}
