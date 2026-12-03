import { describe, expect, it, vi } from 'vitest';
import { SyncBus } from '@/lib/charting/sync-bus';

describe('chart pane SyncBus', () => {
  it('synchronizes enabled events and prevents source/origin echo loops', () => {
    const bus = new SyncBus();
    const first = vi.fn();
    const second = vi.fn((event) => {
      bus.publish('pane-2', { kind: 'crosshair', time_utc_ms: 10, price: 2 }, event.origin_pane_id);
    });
    bus.subscribe('pane-1', { symbol: true, interval: true, crosshair: true }, first);
    bus.subscribe('pane-2', { symbol: true, interval: false, crosshair: true }, second);

    bus.publish('pane-1', { kind: 'interval', interval: '5m' });
    expect(second).not.toHaveBeenCalled();

    const event = bus.publish('pane-1', { kind: 'crosshair', time_utc_ms: 10, price: 2 });
    expect(second).toHaveBeenCalledTimes(1);
    expect(event.origin_pane_id).toBe('pane-1');
    expect(first).not.toHaveBeenCalled();
  });
});
