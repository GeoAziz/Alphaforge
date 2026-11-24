import { z } from 'zod';

/**
 * ============================================================================
 * AlphaForge Calendar Workstation — Domain Contracts (AF-UI-RE-002-FINAL)
 * ============================================================================
 */

export const ProvenanceMetadataSchema = z.object({
  sourceIdentity: z.string().min(1).describe('Source feed or authority (e.g. SEC_EDGAR, BLS, DESTATIS, ART-REF-003)'),
  sourceRecordId: z.string().min(1).describe('Unique ID within the provider domain'),
  ingestionTimestamp: z.string().datetime().describe('UTC timestamp when record was ingested'),
  publicationTimestamp: z.string().datetime().nullable().describe('Official release timestamp by publisher'),
  classification: z.enum(['OBSERVED', 'HISTORICAL_CAPTURE', 'SYNTHETIC', 'PROPOSED']),
  revisionNumber: z.number().int().nonnegative().default(0),
});
export type ProvenanceMetadata = z.infer<typeof ProvenanceMetadataSchema>;

export const MarketCapSnapshotSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().length(3),
  asOfDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  provenance: ProvenanceMetadataSchema,
});
export type MarketCapSnapshot = z.infer<typeof MarketCapSnapshotSchema>;

// 1. Economic Event
export const EconomicEventSchema = z.object({
  id: z.string().min(1),
  indicatorId: z.string().min(1),
  indicatorName: z.string().min(1),
  country: z.string().length(2).describe('ISO 3166-1 alpha-2 code'),
  countryName: z.string().min(1),
  currency: z.string().length(3).nullable().describe('Nullable for unitless or index-only indicators'),
  numericImportance: z.number().int().min(1).max(3).nullable().describe('1=Low, 2=Medium, 3=High'),
  importance: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  releaseTimestampUtc: z.string().datetime().describe('Canonical ISO 8601 UTC timestamp'),
  period: z.string().min(1),
  actual: z.number().nullable(),
  forecast: z.number().nullable(),
  prior: z.number().nullable(),
  revisedPrior: z.number().nullable(),
  unit: z.string().default('%'),
  scale: z.enum(['NONE', 'THOUSANDS', 'MILLIONS', 'BILLIONS', 'TRILLIONS']).default('NONE'),
  isConfirmedTime: z.boolean().default(true),
  category: z.string().default('General'),
  provenance: ProvenanceMetadataSchema,
});
export type EconomicEvent = z.infer<typeof EconomicEventSchema>;

// 2. Earnings Event
export const EarningsEventSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  companyName: z.string().min(1),
  fiscalPeriod: z.string().min(1),
  fiscalQuarter: z.number().int().min(1).max(4),
  fiscalYear: z.number().int(),
  reportDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Statutory calendar date YYYY-MM-DD'),
  releaseTimeOfDay: z.enum(['BEFORE_MARKET_OPEN', 'AFTER_MARKET_CLOSE', 'DURING_MARKET_HOURS', 'UNCONFIRMED']).default('UNCONFIRMED'),
  releaseTimestampUtc: z.string().datetime().nullable(),
  epsCurrency: z.string().length(3).nullable(),
  epsActual: z.number().nullable(),
  epsForecast: z.number().nullable(),
  epsPriorYear: z.number().nullable(),
  revenueCurrency: z.string().length(3).nullable(),
  revenueScale: z.enum(['NONE', 'THOUSANDS', 'MILLIONS', 'BILLIONS', 'TRILLIONS']).default('NONE'),
  revenueActual: z.number().nullable(),
  revenueForecast: z.number().nullable(),
  marketCapSnapshot: MarketCapSnapshotSchema.nullable(),
  provenance: ProvenanceMetadataSchema,
});
export type EarningsEvent = z.infer<typeof EarningsEventSchema>;

// 3. Dividend Event
export const DividendEventSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  exchange: z.string().min(1),
  companyName: z.string().min(1),
  exDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe('Statutory ex-dividend date YYYY-MM-DD'),
  cashAmount: z.number().positive(),
  currency: z.string().length(3).default('USD'),
  dividendYieldPct: z.number().nonnegative().nullable(),
  recordDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  paymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  declarationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  frequency: z.enum(['ANNUAL', 'SEMI_ANNUAL', 'QUARTERLY', 'MONTHLY', 'INTERIM', 'SPECIAL', 'IRREGULAR']).default('QUARTERLY'),
  distributionType: z.enum(['REGULAR_CASH', 'SPECIAL_CASH', 'RETURN_OF_CAPITAL', 'STOCK_DIVIDEND']).default('REGULAR_CASH'),
  provenance: ProvenanceMetadataSchema,
});
export type DividendEvent = z.infer<typeof DividendEventSchema>;

// 4. IPO Event
export const IPOEventSchema = z.object({
  id: z.string().min(1),
  sourceEntityId: z.string().min(1),
  companyName: z.string().min(1),
  symbol: z.string().nullable(),
  exchange: z.string().nullable(),
  filingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  expectedListingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  status: z.enum(['UPCOMING', 'PRICED', 'FILED', 'WITHDRAWN']).default('UPCOMING'),
  currency: z.string().length(3).default('USD'),
  offerPriceLow: z.number().nonnegative().nullable(),
  offerPriceHigh: z.number().nonnegative().nullable(),
  finalOfferPrice: z.number().nonnegative().nullable(),
  sharesOffered: z.number().positive().nullable(),
  dealSizeAmount: z.number().positive().nullable(),
  amendmentNumber: z.number().int().nonnegative().default(0),
  provenance: ProvenanceMetadataSchema,
});
export type IPOEvent = z.infer<typeof IPOEventSchema>;

export type CalendarDomain = 'economic' | 'earnings' | 'dividends' | 'ipo';
