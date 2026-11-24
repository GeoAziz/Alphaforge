import {
  calculateMarketCap,
  calculatePriceChange,
  calculateEpsGrowthYoY,
  calculateDividendYieldTTM,
  calculateRoeTTM,
  classifyAnalystConsensus,
} from '../../lib/screener/canonical-metrics';

declare const describe: (name: string, fn: () => void) => void;
declare const test: (name: string, fn: () => void) => void;
declare const expect: (actual: any) => any;

describe('Canonical Financial Metrics Suite', () => {
  // CL-01: Market Cap Point-in-Time
  test('calculates market cap using point-in-time common shares and split factor', () => {
    // 100M shares at $150 = $15B
    expect(calculateMarketCap(150, 100_000_000, 1.0)).toBe(15_000_000_000);
    // 2-for-1 forward split adjustment
    expect(calculateMarketCap(75, 100_000_000, 2.0)).toBe(15_000_000_000);
    // Invalid share count or negative price returns null
    expect(calculateMarketCap(-10, 100_000_000)).toBeNull();
    expect(calculateMarketCap(150, 0)).toBeNull();
    expect(calculateMarketCap(150, null)).toBeNull();
  });

  // CL-02: Price Change & No-Trade Semantics
  test('price change correctly reports no session trades and halted states', () => {
    // Session with 0 volume returns NO_SESSION_TRADES, not 0.00%
    const noTrade = calculatePriceChange(150, 150, 0, false);
    expect(noTrade.changePercent).toBeNull();
    expect(noTrade.status).toBe('NO_SESSION_TRADES');

    // Halted stock
    const halted = calculatePriceChange(150, 145, 1000, true);
    expect(halted.changePercent).toBeNull();
    expect(halted.status).toBe('HALTED');

    // Active trades with genuine price match (unchanged)
    const flat = calculatePriceChange(150, 150, 50000, false);
    expect(flat.changePercent).toBe(0.0);
    expect(flat.status).toBe('ACTIVE_TRADES');

    // Normal trade
    const active = calculatePriceChange(165, 150, 50000, false);
    expect(active.changePercent).toBeCloseTo(10.0);
    expect(active.changeAbsolute).toBe(15.0);
    expect(active.status).toBe('ACTIVE_TRADES');
  });

  // CL-02: Piecewise EPS YoY Transitions
  test('evaluates EPS transitions correctly for zero and negative bases', () => {
    // Standard growth: 2.0 to 3.0 -> +50%
    const std = calculateEpsGrowthYoY(3.0, 2.0);
    expect(std.transitionState).toBe('STANDARD_GROWTH');
    expect(std.growthPercent).toBeCloseTo(50.0);

    // Turnaround profitable: -1.0 to +0.5 -> TURNAROUND_PROFITABLE (null percent)
    const turnaround = calculateEpsGrowthYoY(0.5, -1.0);
    expect(turnaround.transitionState).toBe('TURNAROUND_PROFITABLE');
    expect(turnaround.growthPercent).toBeNull();

    // Turnaround loss: +2.0 to -1.0 -> TURNAROUND_LOSS
    const loss = calculateEpsGrowthYoY(-1.0, 2.0);
    expect(loss.transitionState).toBe('TURNAROUND_LOSS');
    expect(loss.growthPercent).toBeNull();

    // Zero-bound transitions
    const breakEvenLoss = calculateEpsGrowthYoY(0.0, 2.0);
    expect(breakEvenLoss.transitionState).toBe('BREAK_EVEN_LOSS');

    const breakEvenGain = calculateEpsGrowthYoY(0.0, -2.0);
    expect(breakEvenGain.transitionState).toBe('BREAK_EVEN_GAIN');

    const baseZeroProfit = calculateEpsGrowthYoY(1.5, 0.0);
    expect(baseZeroProfit.transitionState).toBe('BASE_ZERO_PROFIT');

    const zeroUnchanged = calculateEpsGrowthYoY(0.0, 0.0);
    expect(zeroUnchanged.transitionState).toBe('ZERO_UNCHANGED');
  });

  // CL-04: Dividend Yield Split Adjustments
  test('adjusts historical dividends for subsequent splits and handles non-payers', () => {
    // Non-payer returns 0.00%
    expect(calculateDividendYieldTTM(100, [], true)).toBe(0.0);

    // Newly listed asset (<365d) returns null
    expect(calculateDividendYieldTTM(100, [], false, true)).toBeNull();

    // 2 quarterly payments of $0.50 before a 2:1 split = $1.00 each post-split + 2 post-split payments of $0.25
    const payments = [
      { cashAmount: 0.50, paymentDate: '2026-01-15', splitFactorAfterPayment: 2.0 },
      { cashAmount: 0.50, paymentDate: '2026-04-15', splitFactorAfterPayment: 2.0 },
      { cashAmount: 0.25, paymentDate: '2026-07-15', splitFactorAfterPayment: 1.0 },
      { cashAmount: 0.25, paymentDate: '2026-10-15', splitFactorAfterPayment: 1.0 },
    ];
    // Total adjusted dividends: 0.50*2 + 0.50*2 + 0.25*1 + 0.25*1 = 2.50
    // At share price $50: yield = (2.50 / 50) * 100 = 5.0%
    expect(calculateDividendYieldTTM(50, payments)).toBeCloseTo(5.0);
  });

  // CL-02: Negative Equity ROE
  test('rejects negative equity for ROE calculation', () => {
    // Negative equity annotated as NEGATIVE_EQUITY, not positive ROE
    const res = calculateRoeTTM(-50_000_000, -200_000_000);
    expect(res.roePercent).toBeNull();
    expect(res.annotation).toBe('NEGATIVE_EQUITY');

    // Positive equity
    const normal = calculateRoeTTM(50_000_000, 250_000_000);
    expect(normal.roePercent).toBeCloseTo(20.0);
    expect(normal.annotation).toBe('NORMAL');
  });

  // CL-05: Analyst Rating Classification
  test('cleanly distinguishes UNRATED from NEUTRAL', () => {
    expect(classifyAnalystConsensus(3.0, 0)).toBe('UNRATED');
    expect(classifyAnalystConsensus(3.0, 5)).toBe('NEUTRAL');
    expect(classifyAnalystConsensus(1.2, 10)).toBe('STRONG_BUY');
    expect(classifyAnalystConsensus(2.0, 8)).toBe('BUY');
    expect(classifyAnalystConsensus(4.0, 4)).toBe('SELL');
  });
});
