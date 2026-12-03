export type IntervalUnit = 'm' | 'h' | 'D' | 'W' | 'M';

export interface TimeframeInterval {
  id: string; // e.g. '15m', '1h', '1D'
  label: string; // Display label
  category: 'Minutes' | 'Hours' | 'Days' | 'Weeks/Months';
  seconds: number; // Resolution in seconds
  value: number;
  unit: IntervalUnit;
}

export interface CustomIntervalInput {
  value: number;
  unit: Exclude<IntervalUnit, 'M'>;
}

const CUSTOM_INTERVAL_LIMITS: Record<CustomIntervalInput['unit'], number> = {
  m: 1440,
  h: 168,
  D: 365,
  W: 52,
};

export function createCustomInterval(input: CustomIntervalInput): TimeframeInterval {
  const { value, unit } = input;
  const maxValue = CUSTOM_INTERVAL_LIMITS[unit];
  if (
    maxValue === undefined ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > maxValue
  ) {
    throw new RangeError(`Custom interval value must be an integer from 1 to ${maxValue ?? 0}`);
  }

  const category: TimeframeInterval['category'] =
    unit === 'm' ? 'Minutes' : unit === 'h' ? 'Hours' : unit === 'D' ? 'Days' : 'Weeks/Months';
  const secondsPerUnit: Record<CustomIntervalInput['unit'], number> = {
    m: 60,
    h: 3600,
    D: 86400,
    W: 604800,
  };
  const id = `${value}${unit}`;

  return {
    id,
    label: id,
    category,
    seconds: value * secondsPerUnit[unit],
    value,
    unit,
  };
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
  const found =
    TRADINGVIEW_INTERVALS.find((tf) => tf.id === id) ??
    TRADINGVIEW_INTERVALS.find((tf) => tf.label.toLowerCase() === id.toLowerCase());
  if (found) return found;

  const customMatch = /^([1-9]\d*)(m|h|D|W|M)$/.exec(id);
  if (customMatch) {
    const value = Number(customMatch[1]);
    const unit = customMatch[2] as IntervalUnit;
    const secondsPerUnit: Record<IntervalUnit, number> = {
      m: 60,
      h: 3600,
      D: 86400,
      W: 604800,
      M: 2592000,
    };
    const category: TimeframeInterval['category'] =
      unit === 'm' ? 'Minutes' : unit === 'h' ? 'Hours' : unit === 'D' ? 'Days' : 'Weeks/Months';
    return {
      id,
      label: id,
      category,
      seconds: value * secondsPerUnit[unit],
      value,
      unit,
    };
  }

  return TRADINGVIEW_INTERVALS.find((i) => i.id === '15m')!;
}
