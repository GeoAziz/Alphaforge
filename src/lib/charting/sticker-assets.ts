export type StickerAssetCategory = 'emoji' | 'sticker' | 'icon';

export interface StickerAsset {
  id: string;
  category: StickerAssetCategory;
  label: string;
  glyph: string;
}

export const STICKER_ASSETS: readonly StickerAsset[] = [
  { id: 'emoji-sun', category: 'emoji', label: 'Sun', glyph: '☀️' },
  { id: 'emoji-rocket', category: 'emoji', label: 'Rocket', glyph: '🚀' },
  { id: 'emoji-chart', category: 'emoji', label: 'Chart', glyph: '📈' },
  { id: 'emoji-warning', category: 'emoji', label: 'Warning', glyph: '⚠️' },
  { id: 'sticker-bull', category: 'sticker', label: 'Bull', glyph: '🐂' },
  { id: 'sticker-bear', category: 'sticker', label: 'Bear', glyph: '🐻' },
  { id: 'sticker-diamond', category: 'sticker', label: 'Diamond', glyph: '◆' },
  { id: 'icon-star', category: 'icon', label: 'Star', glyph: '★' },
  { id: 'icon-flag', category: 'icon', label: 'Flag', glyph: '⚑' },
  { id: 'icon-pin', category: 'icon', label: 'Pin', glyph: '⌖' },
] as const;

export function resolveStickerAsset(assetId: string): StickerAsset {
  return STICKER_ASSETS.find((asset) => asset.id === assetId) ?? {
    id: 'fallback-diamond',
    category: 'icon',
    label: 'Unknown asset',
    glyph: '◆',
  };
}
