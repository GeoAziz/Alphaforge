export function formatPrice(val: number | null | undefined, currency = 'USD'): string {
  if (val === null || val === undefined || isNaN(val)) return '—';
  if (val >= 1000) {
    return `${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
  }
  if (val < 0.01 && val > 0) {
    return `${val.toFixed(4)} ${currency}`;
  }
  return `${val.toFixed(2)} ${currency}`;
}

export function formatPercent(val: number | null | undefined): { text: string; isPositive: boolean; isNegative: boolean } {
  if (val === null || val === undefined || isNaN(val)) {
    return { text: '—', isPositive: false, isNegative: false };
  }
  const isPositive = val > 0;
  const isNegative = val < 0;
  const sign = isPositive ? '+' : '';
  return {
    text: `${sign}${val.toFixed(2)}%`,
    isPositive,
    isNegative,
  };
}

export function formatCompactNumber(val: number | null | undefined, suffix = ''): string {
  if (val === null || val === undefined || isNaN(val)) return '—';
  const abs = Math.abs(val);
  let formatted = '';
  if (abs >= 1e12) {
    formatted = `${(val / 1e12).toFixed(2)} T`;
  } else if (abs >= 1e9) {
    formatted = `${(val / 1e9).toFixed(2)} B`;
  } else if (abs >= 1e6) {
    formatted = `${(val / 1e6).toFixed(2)} M`;
  } else if (abs >= 1e3) {
    formatted = `${(val / 1e3).toFixed(2)} K`;
  } else {
    formatted = val.toFixed(2);
  }
  return suffix ? `${formatted} ${suffix}` : formatted;
}

export function formatCompactCurrency(val: number | null | undefined, currency = 'USD'): string {
  if (val === null || val === undefined || isNaN(val)) return '—';
  const formatted = formatCompactNumber(val);
  return `${formatted} ${currency}`;
}

export function formatGenericNumber(val: number | null | undefined, decimals = 2): string {
  if (val === null || val === undefined || isNaN(val)) return '—';
  return val.toFixed(decimals);
}
