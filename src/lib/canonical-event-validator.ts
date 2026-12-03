export type RevisionType = 'CREATE' | 'UPDATE' | 'CANCEL' | 'EXPIRE';
export type IdentityMethod = 'NATIVE_SOURCE_ID' | 'FALLBACK_FINGERPRINT';
export type IdentityConfidence = 'NATIVE' | 'FALLBACK_UNCERTAIN';
export type IngestionMethod = 'WEBHOOK' | 'REST' | 'WEBSOCKET' | 'BOT' | 'CSV';
export type AssetClass = 'crypto' | 'fx' | 'equities' | 'commodities' | 'macro';
export type CanonicalDirection = 'LONG' | 'SHORT' | 'NEUTRAL';
export type GovernanceDisposition = 'EXPIRED' | 'CONFLICT_UNRESOLVED' | 'INSUFFICIENT_EVIDENCE';

export interface CanonicalExternalSignalEvent {
  schemaVersion: '2.0.0';
  eventType: 'EXTERNAL_SIGNAL';
  eventId: string;
  eventVersion: number;
  sourceEventId: string | null;
  providerId: string;
  providerSignalId: string;
  providerRevision: number | null;
  supersedesEventId: string | null;
  revisionType: RevisionType;
  identityMethod: IdentityMethod;
  identityConfidence: IdentityConfidence;
  ingestionMethod: IngestionMethod;
  rawEvidenceRef: string;
  rawPayloadHash: string;
  assetSymbol: string;
  assetClass: AssetClass;
  direction: CanonicalDirection;
  generatedAt: string;
  receivedAt: string;
  providerExpiresAt: string | null;
}

export interface PlatformGovernanceEvent {
  schemaVersion: '2.0.0';
  eventType: 'PLATFORM_GOVERNANCE_EVENT';
  eventId: string;
  targetEventId: string;
  expiryActor: 'PLATFORM';
  expiryReason: string;
  platformExpiresAt: string;
  disposition: GovernanceDisposition;
}

const SHA256_PATTERN = /^sha256:[a-f0-9]{64}$/;
const REVISION_TYPES: RevisionType[] = ['CREATE', 'UPDATE', 'CANCEL', 'EXPIRE'];
const IDENTITY_METHODS: IdentityMethod[] = ['NATIVE_SOURCE_ID', 'FALLBACK_FINGERPRINT'];
const IDENTITY_CONFIDENCES: IdentityConfidence[] = ['NATIVE', 'FALLBACK_UNCERTAIN'];
const INGESTION_METHODS: IngestionMethod[] = ['WEBHOOK', 'REST', 'WEBSOCKET', 'BOT', 'CSV'];
const ASSET_CLASSES: AssetClass[] = ['crypto', 'fx', 'equities', 'commodities', 'macro'];
const DIRECTIONS: CanonicalDirection[] = ['LONG', 'SHORT', 'NEUTRAL'];
const DISPOSITIONS: GovernanceDisposition[] = ['EXPIRED', 'CONFLICT_UNRESOLVED', 'INSUFFICIENT_EVIDENCE'];

export function validateCanonicalEvent(
  event: unknown
): { valid: true } | { valid: false; errors: string[] } {
  const errors: string[] = [];
  if (!event || typeof event !== 'object') {
    return { valid: false, errors: ['Event must be a non-null object'] };
  }

  const obj = event as Record<string, unknown>;
  if (obj.schemaVersion !== '2.0.0') errors.push('schemaVersion must be "2.0.0"');
  if (typeof obj.eventId !== 'string' || !obj.eventId) errors.push('eventId must be a non-empty string');

  if (obj.eventType === 'EXTERNAL_SIGNAL') {
    if (typeof obj.eventVersion !== 'number' || obj.eventVersion < 1) errors.push('eventVersion must be >= 1');
    if (typeof obj.providerId !== 'string' || !obj.providerId) errors.push('providerId is required');
    if (typeof obj.providerSignalId !== 'string' || !obj.providerSignalId) errors.push('providerSignalId is required');
    if (!REVISION_TYPES.includes(obj.revisionType as RevisionType)) errors.push('Invalid revisionType');
    if (!IDENTITY_METHODS.includes(obj.identityMethod as IdentityMethod)) errors.push('Invalid identityMethod');
    if (!IDENTITY_CONFIDENCES.includes(obj.identityConfidence as IdentityConfidence)) errors.push('Invalid identityConfidence');
    if (!INGESTION_METHODS.includes(obj.ingestionMethod as IngestionMethod)) errors.push('Invalid ingestionMethod');
    if (typeof obj.rawEvidenceRef !== 'string' || !obj.rawEvidenceRef) errors.push('rawEvidenceRef is required');
    if (typeof obj.rawPayloadHash !== 'string' || !SHA256_PATTERN.test(obj.rawPayloadHash)) {
      errors.push('rawPayloadHash must match ^sha256:[a-f0-9]{64}$');
    }
    if (typeof obj.assetSymbol !== 'string' || !obj.assetSymbol) errors.push('assetSymbol is required');
    if (!ASSET_CLASSES.includes(obj.assetClass as AssetClass)) errors.push('Invalid assetClass');
    if (!DIRECTIONS.includes(obj.direction as CanonicalDirection)) errors.push('Invalid direction');
    if (typeof obj.generatedAt !== 'string' || !obj.generatedAt) errors.push('generatedAt is required');
    if (typeof obj.receivedAt !== 'string' || !obj.receivedAt) errors.push('receivedAt is required');
  } else if (obj.eventType === 'PLATFORM_GOVERNANCE_EVENT') {
    if (typeof obj.targetEventId !== 'string' || !obj.targetEventId) errors.push('targetEventId is required');
    if (obj.expiryActor !== 'PLATFORM') errors.push('expiryActor must be "PLATFORM"');
    if (typeof obj.expiryReason !== 'string' || !obj.expiryReason) errors.push('expiryReason is required');
    if (typeof obj.platformExpiresAt !== 'string' || !obj.platformExpiresAt) errors.push('platformExpiresAt is required');
    if (!DISPOSITIONS.includes(obj.disposition as GovernanceDisposition)) errors.push('Invalid disposition');
  } else {
    errors.push('eventType must be EXTERNAL_SIGNAL or PLATFORM_GOVERNANCE_EVENT');
  }

  return errors.length === 0 ? { valid: true } : { valid: false, errors };
}
