import { describe, expect, it } from 'vitest';
import { createCustomInterval, getIntervalConfig } from '@/lib/charting/interval-config';
import { getMinimumAnchorCount } from '@/lib/charting/drawing-engine';
import { resolveStickerAsset } from '@/lib/charting/sticker-assets';

describe('Phase 1B chart interaction contracts', () => {
  it('creates validated custom intervals and distinguishes monthly from minute bars', () => {
    expect(createCustomInterval({ value: 7, unit: 'm' })).toMatchObject({
      id: '7m',
      seconds: 420,
      category: 'Minutes',
    });
    expect(createCustomInterval({ value: 2, unit: 'D' }).seconds).toBe(172800);
    expect(getIntervalConfig('1M').seconds).toBe(2592000);
    expect(getIntervalConfig('1m').seconds).toBe(60);
    expect(() => createCustomInterval({ value: 0, unit: 'm' })).toThrow(RangeError);
  });

  it('requires tool-specific anchor counts and resolves unknown sticker ids safely', () => {
    expect(getMinimumAnchorCount('pitchfork')).toBe(3);
    expect(getMinimumAnchorCount('xabcd')).toBe(5);
    expect(getMinimumAnchorCount('anchored_vwap')).toBe(1);
    expect(resolveStickerAsset('untrusted-external-url')).toMatchObject({
      id: 'fallback-diamond',
      glyph: '◆',
    });
  });
});
