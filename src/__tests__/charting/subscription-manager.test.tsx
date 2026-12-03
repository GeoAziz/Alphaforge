import { describe, it, expect, vi } from 'vitest';
import {
  MarketDataSubscriptionManager,
  SubscriptionContract,
} from '@/lib/charting/subscription-manager';

describe('R2-02 MarketDataSubscriptionManager', () => {
  const baseContract: SubscriptionContract = {
    canonical_instrument_id: 'af:cry:BTCUSDT',
    interval: '15m',
    provider_id: 'binance',
    source_authority: 'exchange_direct',
    feed_entitlement: 'public_free',
    delivery_path: 'python_market_data_service',
  };

  it('shares compatible subscriptions and closes only when refCount hits 0', () => {
    const mgr = new MarketDataSubscriptionManager();
    const closeFn = vi.fn();
    const openFn = vi.fn(() => closeFn);

    const r1 = mgr.acquire(baseContract, openFn);
    expect(r1.reused).toBe(false);
    expect(r1.refCount).toBe(1);

    const r2 = mgr.acquire({ ...baseContract }, openFn);
    expect(r2.reused).toBe(true);
    expect(r2.refCount).toBe(2);
    expect(openFn).toHaveBeenCalledTimes(1);

    expect(mgr.release(baseContract)).toBe(1);
    expect(closeFn).not.toHaveBeenCalled();

    expect(mgr.release(baseContract)).toBe(0);
    expect(closeFn).toHaveBeenCalledTimes(1);
    expect(mgr.getActiveCount()).toBe(0);
  });

  it('does not share streams across incompatible provider or entitlement contracts', () => {
    const mgr = new MarketDataSubscriptionManager();
    mgr.acquire(baseContract, () => () => {});
    mgr.acquire({ ...baseContract, feed_entitlement: 'pro_realtime' }, () => () => {});
    expect(mgr.getActiveCount()).toBe(2);
  });
});
