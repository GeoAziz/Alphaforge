import fs from 'fs';
import path from 'path';

export interface QuarantineItem {
  eventId: string;
  providerId: string;
  assetSymbol: string;
  reason: 'FALLBACK_UNCERTAIN' | 'CONFLICT_UNRESOLVED' | 'INSUFFICIENT_EVIDENCE';
  identityConfidence: 'NATIVE' | 'FALLBACK_UNCERTAIN';
  receivedAt: string;
  status: 'QUARANTINED' | 'RESOLVED_APPROVED' | 'RESOLVED_REJECTED';
  resolutionNote?: string;
  resolvedAt?: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const QUARANTINE_PATH = path.join(DATA_DIR, 'quarantine.json');

const SEED_QUARANTINE: QuarantineItem[] = [
  {
    eventId: 'af-q-1001',
    providerId: 'prov-tradingview',
    assetSymbol: 'BTCUSDT',
    reason: 'FALLBACK_UNCERTAIN',
    identityConfidence: 'FALLBACK_UNCERTAIN',
    receivedAt: new Date(Date.now() - 1800_000).toISOString(),
    status: 'QUARANTINED',
  },
  {
    eventId: 'af-q-1002',
    providerId: 'prov-tradingview',
    assetSymbol: 'ETHUSDT',
    reason: 'CONFLICT_UNRESOLVED',
    identityConfidence: 'NATIVE',
    receivedAt: new Date(Date.now() - 3600_000).toISOString(),
    status: 'QUARANTINED',
  },
];

function readQuarantine(): QuarantineItem[] {
  try {
    if (fs.existsSync(QUARANTINE_PATH)) {
      return JSON.parse(fs.readFileSync(QUARANTINE_PATH, 'utf-8')) as QuarantineItem[];
    }
  } catch {
    // fallback
  }
  return [...SEED_QUARANTINE];
}

function writeQuarantine(items: QuarantineItem[]): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(QUARANTINE_PATH, JSON.stringify(items, null, 2), 'utf-8');
}

export function listQuarantineItems(): QuarantineItem[] {
  return readQuarantine();
}

export function resolveQuarantineItem(
  eventId: string,
  decision: 'RESOLVED_APPROVED' | 'RESOLVED_REJECTED',
  resolutionNote?: string
): QuarantineItem | null {
  const items = readQuarantine();
  const idx = items.findIndex((i) => i.eventId === eventId);
  if (idx === -1) return null;
  items[idx] = {
    ...items[idx],
    status: decision,
    resolutionNote: resolutionNote || `Manually marked ${decision}`,
    resolvedAt: new Date().toISOString(),
  };
  writeQuarantine(items);
  return items[idx];
}
