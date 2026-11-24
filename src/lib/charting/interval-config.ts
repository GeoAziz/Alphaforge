export type IntervalUnit = 'm' | 'h' | 'D' | 'W' | 'M';

export interface TimeframeInterval {
  id: string; // e.g. '15m', '1h', '1D'
  label: string; // Display label
  category: 'Minutes' | 'Hours' | 'Days' | 'Weeks/Months';
  seconds: number; // Resolution in seconds
  value: number;
  unit: IntervalUnit;
}

export const TRADINGVIEW_INTERVALS: TimeframeInterval[] = [
  // Minutes
  { id: '1m', label: '1m', category: 'Minutes', seconds: 60, value: 1, unit: 'm' },
  { id: '3m', label: '3m', category: 'Minutes', seconds: 180, value: 3, unit: 'm' },
  { id: '5m', label: '5m', category: 'Minutes', seconds: 300, value: 5, unit: 'm' },
  { id: '15m', label: '15m', category: 'Minutes', seconds: 900, value: 15, unit: 'm' },
  { id: '30m', label: '30m', category: 'Minutes', seconds: 1800, value: 30, unit: 'm' },
  { id: '45m', label: '45m', category: 'Minutes', seconds: 2700, value: 45, unit: 'm' },

  // Hours
  { id: '1h', label: '1h', category: 'Hours', seconds: 3600, value: 1, unit: 'h' },
  { id: '2h', label: '2h', category: 'Hours', seconds: 7200, value: 2, unit: 'h' },
  { id: '3h', label: '3h', category: 'Hours', seconds: 10800, value: 3, unit: 'h' },
  { id: '4h', label: '4h', category: 'Hours', seconds: 14400, value: 4, unit: 'h' },

  // Days
  { id: '1D', label: '1D', category: 'Days', seconds: 86400, value: 1, unit: 'D' },

  // Weeks & Months
  { id: '1W', label: '1W', category: 'Weeks/Months', seconds: 604800, value: 1, unit: 'W' },
  { id: '1M', label: '1M', category: 'Weeks/Months', seconds: 2592000, value: 1, unit: 'M' },
];

export const DEFAULT_FAVORITE_INTERVALS: string[] = [
  '15m',
  '30m',
  '1h',
  '2h',
  '4h',
  '1D',
  '1W',
];

export function getIntervalConfig(id: string): TimeframeInterval {
  const normalized = id.toLowerCase();
  const found = TRADINGVIEW_INTERVALS.find(
    (tf) => tf.id.toLowerCase() === normalized || tf.label.toLowerCase() === normalized
  );
  if (found) return found;

  // Fallback defaults if non-standard or custom
  if (normalized.endsWith('m')) {
    const val = parseInt(normalized, 10) || 15;
    return { id, label: id, category: 'Minutes', seconds: val * 60, value: val, unit: 'm' };
  }
  if (normalized.endsWith('h')) {
    const val = parseInt(normalized, 10) || 1;
    return { id, label: id, category: 'Hours', seconds: val * 3600, value: val, unit: 'h' };
  }
  if (normalized.endsWith('d')) {
    return { id: '1D', label: '1D', category: 'Days', seconds: 86400, value: 1, unit: 'D' };
  }
  if (normalized.endsWith('w')) {
    return { id: '1W', label: '1W', category: 'Weeks/Months', seconds: 604800, value: 1, unit: 'W' };
  }

  return TRADINGVIEW_INTERVALS.find((i) => i.id === '15m')!;
}
