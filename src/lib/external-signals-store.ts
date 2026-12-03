import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { ExternalSignal, SignalDirection, SignalIngestionRule, WebhookEvent } from '@/lib/types';
import { mockExternalSignals, mockIngestionRule, mockWebhookEvents } from '@/data/mock-external-signals';

interface UserExternalState {
  webhookSecret: string;
  rule: SignalIngestionRule;
  signals: ExternalSignal[];
  events: WebhookEvent[];
}

interface StoreData {
  users: Record<string, UserExternalState>;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_PATH = path.join(DATA_DIR, 'external-signals.json');

// Sliding-window rate limiter: max 30 requests per 60 seconds per key
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;
const rateLimitBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(key) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) {
    rateLimitBuckets.set(key, timestamps);
    return { allowed: false, remaining: 0 };
  }
  timestamps.push(now);
  rateLimitBuckets.set(key, timestamps);
  return { allowed: true, remaining: RATE_LIMIT_MAX - timestamps.length };
}

function readStore(): StoreData {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      return JSON.parse(raw) as StoreData;
    }
  } catch {
    // Fallback to empty store on parse error
  }
  return { users: {} };
}

function writeStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function ensureUserState(store: StoreData, userId: string): UserExternalState {
  if (!store.users[userId]) {
    const now = new Date().toISOString();
    store.users[userId] = {
      webhookSecret: `af_whsec_${crypto.randomBytes(16).toString('hex')}`,
      rule: { ...mockIngestionRule, id: `rule-${userId}`, userId, createdAt: now, updatedAt: now },
      signals: [...mockExternalSignals],
      events: mockWebhookEvents.map((e) => ({ ...e, userId })),
    };
    writeStore(store);
  }
  return store.users[userId];
}

export function getWebhookSecret(userId: string): string {
  const store = readStore();
  const state = ensureUserState(store, userId);
  return state.webhookSecret;
}

export function rotateWebhookSecret(userId: string): string {
  const store = readStore();
  const state = ensureUserState(store, userId);
  state.webhookSecret = `af_whsec_${crypto.randomBytes(16).toString('hex')}`;
  writeStore(store);
  return state.webhookSecret;
}

export function getSignals(userId: string): ExternalSignal[] {
  const store = readStore();
  return ensureUserState(store, userId).signals;
}

export function getWebhookEvents(userId: string): WebhookEvent[] {
  const store = readStore();
  return ensureUserState(store, userId).events;
}

export function getIngestionRule(userId: string): SignalIngestionRule {
  const store = readStore();
  return ensureUserState(store, userId).rule;
}

export function updateIngestionRule(
  userId: string,
  patch: Partial<Pick<SignalIngestionRule, 'minConfidence' | 'autoExecute' | 'cooldownSeconds' | 'maxPositionsOpen' | 'riskMultiplier'>>
): SignalIngestionRule {
  const store = readStore();
  const state = ensureUserState(store, userId);
  state.rule = {
    ...state.rule,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);
  return state.rule;
}

export function resolveUserByToken(token: string): string | null {
  const store = readStore();
  for (const [userId, state] of Object.entries(store.users)) {
    if (state.webhookSecret === token) return userId;
  }
  return null;
}

export function verifyHmacSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const normalized = signatureHeader.replace(/^sha256=/i, '').trim();
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(normalized, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

export interface IngestWebhookResult {
  ok: boolean;
  statusCode: number;
  event: WebhookEvent;
  signal?: ExternalSignal;
  error?: string;
}

export function ingestTradingViewWebhook(params: {
  rawBody: string;
  sourceIp?: string;
  signatureHeader: string | null;
  tokenParam: string | null;
  userIdParam: string | null;
}): IngestWebhookResult {
  const store = readStore();
  const now = new Date().toISOString();

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(params.rawBody || '{}') as Record<string, unknown>;
  } catch {
    const failedEvent: WebhookEvent = {
      id: `wh-${Date.now()}`,
      userId: params.userIdParam || 'unknown',
      timestamp: now,
      sourceIp: params.sourceIp,
      signatureValid: false,
      payload: { raw: params.rawBody },
      processingStatus: 'failed',
      errorMessage: 'Malformed JSON payload',
    };
    if (params.userIdParam) {
      ensureUserState(store, params.userIdParam).events.unshift(failedEvent);
      writeStore(store);
    }
    return { ok: false, statusCode: 400, event: failedEvent, error: 'Malformed JSON payload' };
  }

  const token = params.tokenParam || (typeof parsed.secret === 'string' ? parsed.secret : null);
  const resolvedUserId =
    params.userIdParam || (token ? resolveUserByToken(token) : null) || 'demo-user';
  const state = ensureUserState(store, resolvedUserId);

  const signatureValid =
    verifyHmacSignature(params.rawBody, params.signatureHeader, state.webhookSecret) ||
    (token !== null && token === state.webhookSecret);

  if (!signatureValid) {
    const failedEvent: WebhookEvent = {
      id: `wh-${Date.now()}`,
      userId: resolvedUserId,
      timestamp: now,
      sourceIp: params.sourceIp,
      signatureValid: false,
      payload: parsed,
      processingStatus: 'failed',
      errorMessage: 'Invalid HMAC signature or webhook token',
    };
    state.events.unshift(failedEvent);
    writeStore(store);
    return { ok: false, statusCode: 401, event: failedEvent, error: 'Invalid HMAC signature or webhook token' };
  }

  // Parse TradingView alert fields
  const rawSymbol = String(parsed.symbol || parsed.ticker || 'BTCUSDT');
  const asset = rawSymbol.includes(':') ? rawSymbol.split(':')[1] : rawSymbol;
  const rawDir = String(parsed.direction || parsed.action || 'LONG').toUpperCase();
  const direction: SignalDirection = rawDir === 'SELL' || rawDir === 'SHORT' ? 'SHORT' : 'LONG';

  const rawConf = Number(parsed.confidence ?? 0.8);
  const confidence = rawConf <= 1 ? Math.round(rawConf * 100) : Math.round(rawConf);

  // Evaluate against SignalIngestionRule
  const rule = state.rule;
  let rejectionReason: string | undefined;

  if (confidence < rule.minConfidence) {
    rejectionReason = `Confidence ${confidence}% below ${rule.minConfidence}% threshold`;
  } else {
    const lastSignal = state.signals.find((s) => s.asset === asset && s.status !== 'rejected');
    if (lastSignal) {
      const elapsedSec = (Date.now() - new Date(lastSignal.timestamp).getTime()) / 1000;
      if (elapsedSec < rule.cooldownSeconds) {
        rejectionReason = `Cooldown active (${Math.ceil(rule.cooldownSeconds - elapsedSec)}s remaining)`;
      }
    }
  }

  const openPositions = state.signals.filter((s) => s.status === 'executed').length;
  if (!rejectionReason && rule.autoExecute && openPositions >= rule.maxPositionsOpen) {
    rejectionReason = `Max open positions (${rule.maxPositionsOpen}) reached`;
  }

  const signalId = `ext-sig-${Date.now()}`;
  const status: ExternalSignal['status'] = rejectionReason
    ? 'rejected'
    : rule.autoExecute
      ? 'executed'
      : 'processed';

  const newSignal: ExternalSignal = {
    id: signalId,
    source: 'tradingview',
    asset,
    direction,
    confidence,
    timestamp: now,
    webhookPayload: parsed,
    status,
    rejectionReason,
    ...(status === 'executed'
      ? {
          executionContext: {
            riskMultiplier: rule.riskMultiplier,
            positionSize: Math.round(500 * rule.riskMultiplier),
            executedAt: now,
            orderId: `ord-${Date.now().toString().slice(-5)}`,
          },
        }
      : {}),
  };

  const event: WebhookEvent = {
    id: `wh-${Date.now()}`,
    userId: resolvedUserId,
    timestamp: now,
    sourceIp: params.sourceIp,
    signatureValid: true,
    payload: parsed,
    processingStatus: 'processed',
    matchedSignalId: signalId,
  };

  state.signals.unshift(newSignal);
  state.events.unshift(event);
  writeStore(store);

  return { ok: true, statusCode: 200, event, signal: newSignal };
}
