import { z } from 'zod';

/**
 * ============================================================================
 * AlphaForge Portfolio Workstation — Domain Contracts (AF-UI-RE-003-PLAN-REV1)
 * ============================================================================
 */

export const AssetClassSchema = z.enum([
  'STOCK',
  'ETF',
  'CRYPTO',
  'CASH',
]);
export type AssetClass = z.infer<typeof AssetClassSchema>;

export const BaseTransactionSchema = z.object({
  id: z.string().min(1),
  portfolioId: z.string().min(1),
  timestampUtc: z.string().datetime(),
  notes: z.string().optional().nullable(),
  sourceRecordId: z.string().optional().nullable(),
  status: z.enum(['POSTED', 'PENDING', 'CANCELLED']).default('POSTED'),
});

export const BuyTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('BUY'),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  instrumentCurrency: z.string().length(3),
  shares: z.number().positive(),
  pricePerShare: z.number().positive(),
  feeAmount: z.number().nonnegative().default(0),
  feeCurrency: z.string().length(3).default('USD'),
});

export const SellTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('SELL'),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  instrumentCurrency: z.string().length(3),
  shares: z.number().positive(),
  pricePerShare: z.number().positive(),
  feeAmount: z.number().nonnegative().default(0),
  feeCurrency: z.string().length(3).default('USD'),
});

export const DividendTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('DIVIDEND'),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  grossAmount: z.number().positive(),
  withholdingTax: z.number().nonnegative().default(0),
  netAmount: z.number().positive(),
  currency: z.string().length(3),
  isReinvested: z.boolean().default(false),
  reinvestedShares: z.number().positive().optional().nullable(),
  reinvestedPrice: z.number().positive().optional().nullable(),
});

export const DepositTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('DEPOSIT'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  depositSource: z.string().optional().nullable(),
});

export const WithdrawalTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('WITHDRAWAL'),
  amount: z.number().positive(),
  currency: z.string().length(3),
  withdrawalDestination: z.string().optional().nullable(),
});

export const SplitTransactionSchema = BaseTransactionSchema.extend({
  type: z.literal('SPLIT'),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  splitRatioNumerator: z.number().positive(),
  splitRatioDenominator: z.number().positive(),
});

export const PortfolioTransactionSchema = z.discriminatedUnion('type', [
  BuyTransactionSchema,
  SellTransactionSchema,
  DividendTransactionSchema,
  DepositTransactionSchema,
  WithdrawalTransactionSchema,
  SplitTransactionSchema,
]);
export type PortfolioTransaction = z.infer<typeof PortfolioTransactionSchema>;

export const HoldingPositionSchema = z.object({
  id: z.string().min(1),
  portfolioId: z.string().min(1),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  companyName: z.string().min(1),
  assetClass: AssetClassSchema,
  shares: z.number().nonnegative(),
  avgBuyPrice: z.number().nonnegative(),
  currentPrice: z.number().nonnegative(),
  marketValue: z.number().nonnegative(),
  costBasis: z.number().nonnegative(),
  unrealizedPnL: z.number(),
  unrealizedPnLPct: z.number(),
  realizedPnL: z.number(),
  dayChangeAmount: z.number(),
  dayChangePct: z.number(),
  allocationPct: z.number().min(0).max(100),
});
export type HoldingPosition = z.infer<typeof HoldingPositionSchema>;

export const PortfolioSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  currency: z.string().length(3).default('USD'),
  portfolioValue: z.number().nonnegative(),
  cashBalance: z.number().nonnegative().default(0),
  totalInvested: z.number().nonnegative(),
  unrealizedGain: z.number(),
  unrealizedGainPct: z.number(),
  lastDayGain: z.number(),
  lastDayGainPct: z.number(),
  realizedGain: z.number(),
  totalDividends: z.number().nonnegative().default(0),
  totalGain: z.number(),
  totalGainPct: z.number(),
  annualizedYieldPct: z.number().optional().nullable(),
});
export type PortfolioSummary = z.infer<typeof PortfolioSummarySchema>;

export type PortfolioTab = 'overview' | 'holdings' | 'transactions' | 'analysis';
