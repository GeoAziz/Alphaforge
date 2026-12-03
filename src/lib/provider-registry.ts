export type LicensingStatus =
  | 'PERMITTED'
  | 'RESTRICTED'
  | 'PROHIBITED'
  | 'BLOCKED_UNVERIFIED'
  | 'PENDING'
  | 'UNKNOWN'
  | 'DATASET_DEP'
  | 'CONTRACT_DEP';

export type UseCaseRight =
  | 'access'
  | 'storage'
  | 'analysis'
  | 'display'
  | 'redistribution'
  | 'derivedSignalPublication'
  | 'modelTraining'
  | 'postTerminationRetention';

export interface ProviderRegistryEntry {
  providerId: string;
  name: string;
  priority: 'P0' | 'P1' | 'P2' | 'P3';
  category: string;
  docStatus: 'VERIFIED_DOCS' | 'NOT_VERIFIED';
  rights: Record<UseCaseRight, LicensingStatus>;
}

const BLOCKING_STATUSES: LicensingStatus[] = [
  'PROHIBITED',
  'BLOCKED_UNVERIFIED',
  'PENDING',
  'UNKNOWN',
];

export const PROVIDER_REGISTRY: ProviderRegistryEntry[] = [
  {
    providerId: 'prov-binance',
    name: 'Binance',
    priority: 'P0',
    category: 'Crypto Market Data',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'PERMITTED',
      storage: 'PENDING',
      analysis: 'PENDING',
      display: 'PENDING',
      redistribution: 'RESTRICTED',
      derivedSignalPublication: 'PENDING',
      modelTraining: 'UNKNOWN',
      postTerminationRetention: 'UNKNOWN',
    },
  },
  {
    providerId: 'prov-kraken',
    name: 'Kraken',
    priority: 'P0',
    category: 'Crypto Market Data',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'PERMITTED',
      storage: 'PENDING',
      analysis: 'PENDING',
      display: 'PENDING',
      redistribution: 'RESTRICTED',
      derivedSignalPublication: 'PENDING',
      modelTraining: 'UNKNOWN',
      postTerminationRetention: 'UNKNOWN',
    },
  },
  {
    providerId: 'prov-fred',
    name: 'FRED',
    priority: 'P1',
    category: 'Macro Data',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'PERMITTED',
      storage: 'PERMITTED',
      analysis: 'DATASET_DEP',
      display: 'DATASET_DEP',
      redistribution: 'DATASET_DEP',
      derivedSignalPublication: 'DATASET_DEP',
      modelTraining: 'DATASET_DEP',
      postTerminationRetention: 'DATASET_DEP',
    },
  },
  {
    providerId: 'prov-cftc',
    name: 'CFTC COT',
    priority: 'P1',
    category: 'Futures Positioning',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'PERMITTED',
      storage: 'PERMITTED',
      analysis: 'PERMITTED',
      display: 'PERMITTED',
      redistribution: 'PERMITTED',
      derivedSignalPublication: 'PENDING',
      modelTraining: 'PENDING',
      postTerminationRetention: 'PERMITTED',
    },
  },
  {
    providerId: 'prov-tradingview',
    name: 'TradingView',
    priority: 'P3',
    category: 'Community / Webhooks',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'RESTRICTED',
      storage: 'PENDING',
      analysis: 'PENDING',
      display: 'RESTRICTED',
      redistribution: 'PROHIBITED',
      derivedSignalPublication: 'PENDING',
      modelTraining: 'UNKNOWN',
      postTerminationRetention: 'UNKNOWN',
    },
  },
  {
    providerId: 'prov-mql5',
    name: 'MQL5 Signals',
    priority: 'P3',
    category: 'Signal Marketplace',
    docStatus: 'VERIFIED_DOCS',
    rights: {
      access: 'PROHIBITED',
      storage: 'PROHIBITED',
      analysis: 'PROHIBITED',
      display: 'PROHIBITED',
      redistribution: 'PROHIBITED',
      derivedSignalPublication: 'PROHIBITED',
      modelTraining: 'PROHIBITED',
      postTerminationRetention: 'PROHIBITED',
    },
  },
];

export function isUseCasePermitted(providerId: string, useCase: UseCaseRight): boolean {
  const provider = PROVIDER_REGISTRY.find((p) => p.providerId === providerId);
  if (!provider) return false;
  const status = provider.rights[useCase];
  return !BLOCKING_STATUSES.includes(status);
}
