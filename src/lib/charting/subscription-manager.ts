import type {
  SourceAuthority,
  DeliveryPath,
  FeedEntitlement,
} from '@/lib/charting/types';

export interface SubscriptionContract {
  canonical_instrument_id: string;
  interval: string;
  provider_id: string;
  source_authority: SourceAuthority;
  feed_entitlement: FeedEntitlement;
  delivery_path: DeliveryPath;
}

interface ManagedStream {
  key: string;
  contract: SubscriptionContract;
  refCount: number;
  close: () => void;
}

export function buildSubscriptionKey(c: SubscriptionContract): string {
  return [
    c.canonical_instrument_id,
    c.interval,
    c.provider_id,
    c.source_authority,
    c.feed_entitlement,
    c.delivery_path,
  ].join('|');
}

export class MarketDataSubscriptionManager {
  private streams = new Map<string, ManagedStream>();

  public acquire(contract: SubscriptionContract, openStream: () => () => void): { key: string; refCount: number; reused: boolean } {
    const key = buildSubscriptionKey(contract);
    const existing = this.streams.get(key);
    if (existing) {
      existing.refCount += 1;
      return { key, refCount: existing.refCount, reused: true };
    }
    const close = openStream();
    this.streams.set(key, { key, contract, refCount: 1, close });
    return { key, refCount: 1, reused: false };
  }

  public release(contract: SubscriptionContract): number {
    const key = buildSubscriptionKey(contract);
    const existing = this.streams.get(key);
    if (!existing) return 0;
    existing.refCount -= 1;
    if (existing.refCount <= 0) {
      existing.close();
      this.streams.delete(key);
      return 0;
    }
    return existing.refCount;
  }

  public getActiveCount(): number {
    return this.streams.size;
  }

  public getRefCount(contract: SubscriptionContract): number {
    return this.streams.get(buildSubscriptionKey(contract))?.refCount ?? 0;
  }
}
