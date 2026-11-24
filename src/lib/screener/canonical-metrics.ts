import { FilterNode } from './query-ast';

export type EPSTransitionState =
  | 'DATA_UNAVAILABLE'
  | 'GROWTH_EXPANDED'
  | 'GROWTH_SLOWED'
  | 'FLAT_POSITIVE'
  | 'BREAKEVEN_FROM_PROFIT'
  | 'TURNAROUND_LOSS'
  | 'TURNAROUND_PROFITABLE'
  | 'BREAKEVEN_FROM_LOSS'
  | 'DEFICIT_EXPANDED'
  | 'DEFICIT_REDUCED'
  | 'DEFICIT_UNCHANGED'
  | 'BASE_ZERO_FLAT'
  | 'BASE_ZERO_TRANSITION'
  | 'STANDARD_GROWTH'
  | 'BREAK_EVEN_LOSS'
  | 'BREAK_EVEN_GAIN'
  | 'BASE_ZERO_PROFIT'
  | 'ZERO_UNCHANGED';

export interface EPSEvaluationResult {
  growthPercent: number | null;
  transitionState?: EPSTransitionState;
  stateToken?: EPSTransitionState;
}

export function calculateMarketCap(
  price: number | null | undefined,
  shares: number | null | undefined,
  splitFactor: number = 1.0
): number | null {
  if (price === null || price === undefined || price <= 0) return null;
  if (shares === null || shares === undefined || shares <= 0) return null;
  return price * shares * (splitFactor || 1.0);
}

export function calculatePriceChange(
  currentPrice: number,
  prevClose: number,
  volume: number = 0,
  isHalted: boolean = false
): {
  changePercent: number | null;
  changeAbsolute: number | null;
  status: 'NO_SESSION_TRADES' | 'HALTED' | 'ACTIVE_TRADES';
} {
  if (isHalted) {
    return { changePercent: null, changeAbsolute: null, status: 'HALTED' };
  }
  if (volume === 0) {
    return { changePercent: null, changeAbsolute: null, status: 'NO_SESSION_TRADES' };
  }
  const changeAbsolute = currentPrice - prevClose;
  const changePercent = prevClose > 0 ? (changeAbsolute / prevClose) * 100 : 0.0;
  return { changePercent, changeAbsolute, status: 'ACTIVE_TRADES' };
}

export function calculateEpsGrowthYoY(
  currentEPS: number | null | undefined,
  priorEPS: number | null | undefined
): EPSEvaluationResult {
  if (priorEPS === null || priorEPS === undefined || currentEPS === null || currentEPS === undefined) {
    return { growthPercent: null, transitionState: 'DATA_UNAVAILABLE' };
  }
  if (priorEPS === 0 && currentEPS === 0) {
    return { growthPercent: null, transitionState: 'ZERO_UNCHANGED' };
  }
  if (priorEPS === 0 && currentEPS > 0) {
    return { growthPercent: null, transitionState: 'BASE_ZERO_PROFIT' };
  }
  if (priorEPS === 0) {
    return { growthPercent: null, transitionState: 'BASE_ZERO_TRANSITION' };
  }
  if (priorEPS > 0 && currentEPS === 0) {
    return { growthPercent: -100.0, transitionState: 'BREAK_EVEN_LOSS' };
  }
  if (priorEPS < 0 && currentEPS === 0) {
    return { growthPercent: null, transitionState: 'BREAK_EVEN_GAIN' };
  }
  if (priorEPS > 0 && currentEPS < 0) {
    return { growthPercent: null, transitionState: 'TURNAROUND_LOSS' };
  }
  if (priorEPS < 0 && currentEPS > 0) {
    return { growthPercent: null, transitionState: 'TURNAROUND_PROFITABLE' };
  }
  if (priorEPS > 0) {
    const growthPercent = ((currentEPS - priorEPS) / priorEPS) * 100;
    return { growthPercent, transitionState: 'STANDARD_GROWTH' };
  }
  return { growthPercent: null, transitionState: 'DATA_UNAVAILABLE' };
}

export function calculateDividendYieldTTM(
  price: number | null | undefined,
  payments: { cashAmount: number; paymentDate: string; splitFactorAfterPayment?: number }[],
  isConfirmedNonPayer: boolean = false,
  isNewlyListed: boolean = false
): number | null {
  if (price === null || price === undefined || price <= 0) return null;
  if (isNewlyListed) return null;
  if (isConfirmedNonPayer || !payments || payments.length === 0) return 0.0;
  
  const totalAdjusted = payments.reduce((acc, p) => {
    return acc + p.cashAmount * (p.splitFactorAfterPayment || 1.0);
  }, 0);
  return (totalAdjusted / price) * 100;
}

export function calculateRoeTTM(
  netIncome: number | null | undefined,
  equity: number | null | undefined
): { roePercent: number | null; annotation: 'NORMAL' | 'NEGATIVE_EQUITY' | 'UNAVAILABLE' } {
  if (netIncome === null || netIncome === undefined || equity === null || equity === undefined) {
    return { roePercent: null, annotation: 'UNAVAILABLE' };
  }
  if (equity <= 0) {
    return { roePercent: null, annotation: 'NEGATIVE_EQUITY' };
  }
  return { roePercent: (netIncome / equity) * 100, annotation: 'NORMAL' };
}

export function classifyAnalystConsensus(
  score: number | null | undefined,
  analystCount: number = 0
): 'UNRATED' | 'STRONG_BUY' | 'BUY' | 'NEUTRAL' | 'SELL' | 'STRONG_SELL' {
  if (!analystCount || analystCount === 0 || score === null || score === undefined) {
    return 'UNRATED';
  }
  if (score <= 1.5) return 'STRONG_BUY';
  if (score <= 2.5) return 'BUY';
  if (score <= 3.5) return 'NEUTRAL';
  if (score <= 4.5) return 'SELL';
  return 'STRONG_SELL';
}

export function evaluateFilterNode(record: Record<string, any>, node: FilterNode): boolean {
  if (!node) return true;

  if (node.type === 'AND_GROUP') {
    return node.children.every((child) => evaluateFilterNode(record, child));
  }
  if (node.type === 'OR_GROUP') {
    return node.children.some((child) => evaluateFilterNode(record, child));
  }
  if (node.type === 'NOT_GROUP') {
    return !evaluateFilterNode(record, node.child);
  }

  if (node.type === 'LOGICAL_GROUP') {
    if (node.operator === 'AND') {
      return node.children.every((child) => evaluateFilterNode(record, child));
    }
    if (node.operator === 'OR') {
      return node.children.some((child) => evaluateFilterNode(record, child));
    }
    if (node.operator === 'NOT') {
      const child = node.children[0];
      return child ? !evaluateFilterNode(record, child) : true;
    }
    return true;
  }

  if (node.type === 'NULL_CHECK' || node.type === 'NULL_CONDITION') {
    const val = record[node.metricId];
    return node.operator === 'IS_NULL' ? (val === null || val === undefined) : (val !== null && val !== undefined);
  }

  if (node.type === 'NUMERIC_SCALAR') {
    const val = record[node.metricId];
    if (val === null || val === undefined || typeof val !== 'number') return false;
    switch (node.operator) {
      case 'EQ': return Math.abs(val - node.value) < 1e-6;
      case 'NEQ': return Math.abs(val - node.value) >= 1e-6;
      case 'GT': return val > node.value;
      case 'GTE': return val >= node.value;
      case 'LT': return val < node.value;
      case 'LTE': return val <= node.value;
      default: return false;
    }
  }

  if (node.type === 'NUMERIC_RANGE') {
    const val = record[node.metricId];
    if (val === null || val === undefined || typeof val !== 'number') return false;
    return val >= node.minValue && val <= node.maxValue;
  }

  if (node.type === 'NUMERIC_CONDITION') {
    const val = record[node.metricId];
    if (val === null || val === undefined || typeof val !== 'number') return false;
    if (node.operator === 'BETWEEN' && Array.isArray(node.value)) {
      return val >= node.value[0] && val <= node.value[1];
    }
    const target = node.value as number;
    switch (node.operator) {
      case 'EQ': return Math.abs(val - target) < 1e-6;
      case 'NEQ': return Math.abs(val - target) >= 1e-6;
      case 'GT': return val > target;
      case 'GTE': return val >= target;
      case 'LT': return val < target;
      case 'LTE': return val <= target;
      default: return false;
    }
  }

  if (node.type === 'CATEGORICAL_EXACT') {
    const val = record[node.metricId];
    if (val === null || val === undefined) return false;
    const str = String(val).toLowerCase();
    const target = String(node.value).toLowerCase();
    return node.operator === 'EQ' ? str === target : str !== target;
  }

  if (node.type === 'CATEGORICAL_SET') {
    const val = record[node.metricId];
    if (val === null || val === undefined) return false;
    const str = String(val).toLowerCase();
    const list = node.values.map(v => String(v).toLowerCase());
    return node.operator === 'IN' ? list.includes(str) : !list.includes(str);
  }

  if (node.type === 'CATEGORICAL_CONDITION') {
    const val = record[node.metricId];
    if (val === null || val === undefined) return false;
    const str = String(val).toLowerCase();
    if (Array.isArray(node.value)) {
      const list = node.value.map(v => String(v).toLowerCase());
      return node.operator === 'NOT_IN' ? !list.includes(str) : list.includes(str);
    }
    const target = String(node.value).toLowerCase();
    return node.operator === 'NEQ' ? str !== target : str === target;
  }

  return true;
}
