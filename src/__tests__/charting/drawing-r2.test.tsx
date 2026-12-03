import { describe, it, expect } from 'vitest';
import { isChartInteractionMode } from '@/lib/charting/types';
import { CommandStack } from '@/lib/charting/command-stack';
import { computeAIRange } from '@/lib/charting/ai-range';
import { asEpochMillis } from '@/lib/charting/time-adapter';

describe('AF-CHART-DRAWING-IMPLEMENTATION-001-R2', () => {
  it('separates ChartInteractionMode from persistent DrawingToolType', () => {
    expect(isChartInteractionMode('cursor_demonstration')).toBe(true);
    expect(isChartInteractionMode('cursor_eraser')).toBe(true);
    expect(isChartInteractionMode('trendline')).toBe(false);
  });

  it('supports undo/redo with beforeState/afterState snapshots', () => {
    const stack = new CommandStack<string[]>();
    stack.push({ label: 'CreateEntity', beforeState: [], afterState: ['d1'] });
    expect(stack.canUndo()).toBe(true);
    expect(stack.undo()).toEqual([]);
    expect(stack.canRedo()).toBe(true);
    expect(stack.redo()).toEqual(['d1']);
  });

  it('returns INSUFFICIENT_DATA for <20 bars and READY for >=20 bars', () => {
    const mkBars = (n: number) =>
      Array.from({ length: n }, (_, i) => ({
        time: asEpochMillis(1700000000000 + i * 60_000),
        open: 100 + i * 0.1,
        high: 102 + i * 0.1,
        low: 99 + i * 0.1,
        close: 101 + i * 0.1,
        volume: 1000,
      }));

    const insufficient = computeAIRange(mkBars(10), 'snap_1', 'sha_1');
    expect(insufficient.status).toBe('INSUFFICIENT_DATA');

    const ready = computeAIRange(mkBars(25), 'snap_2', 'sha_2');
    expect(ready.status).toBe('READY');
    expect(ready.range_low).toBeDefined();
    expect(ready.range_high).toBeDefined();
    expect(ready.evaluation_version).toBe('1.0.0');
  });
});
