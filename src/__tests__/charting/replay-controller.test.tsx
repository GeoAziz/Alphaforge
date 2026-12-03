import { describe, it, expect } from 'vitest';
import { ReplayController } from '@/lib/charting/replay-controller';
import { asEpochMillis } from '@/lib/charting/time-adapter';

describe('D16 ReplayController Zero-Look-Ahead', () => {
  const bars = Array.from({ length: 10 }, (_, i) => ({
    time: asEpochMillis(1700000000000 + i * 60_000),
    open: 100 + i,
    high: 101 + i,
    low: 99 + i,
    close: 100 + i,
    volume: 1000,
  }));

  it('truncates future bars strictly at cursorIndex', () => {
    const rc = new ReplayController(bars, 4);
    const visible = rc.getVisibleBars();
    expect(visible.length).toBe(5);
    expect(Number(visible[visible.length - 1].time)).toBe(Number(bars[4].time));
    expect(rc.stepForward()).toBe(true);
    expect(rc.getVisibleBars().length).toBe(6);
  });
});
