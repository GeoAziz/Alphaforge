import { createHmac } from 'node:crypto';

export type AppRole =
  | 'administrator'
  | 'marketplace_reviewer'
  | 'creator'
  | 'subscriber';

export const ROLE_HOME_MAP: Record<AppRole, string> = {
  administrator: '/dashboard',
  marketplace_reviewer: '/reviewer/queue',
  creator: '/creator/verification',
  subscriber: '/overview',
};

export function isSafeSameOriginRedirect(
  target: string | null | undefined,
  origin: string,
): boolean {
  if (!target || !target.startsWith('/') || target.startsWith('//')) {
    return false;
  }
  try {
    const parsed = new URL(target, origin);
    return parsed.origin === origin;
  } catch {
    return false;
  }
}

export function resolveRoleFromEmail(email: string): AppRole {
  const normalized = email.toLowerCase();
  if (normalized.startsWith('admin@')) return 'administrator';
  if (normalized.startsWith('reviewer@')) return 'marketplace_reviewer';
  if (normalized.startsWith('creator')) return 'creator';
  return 'subscriber';
}

export interface VerifiedSession {
  uid: string;
  role: AppRole;
  exp: number;
}

export function verifySessionCookie(cookieValue?: string): VerifiedSession | null {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!cookieValue || !secret || secret.length < 32) return null;

  const [encodedPayload, encodedSignature, ...extra] = cookieValue.split('.');
  if (!encodedPayload || !encodedSignature || extra.length > 0) return null;

  try {
    const expectedSig = createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');
    if (encodedSignature !== expectedSig) return null;

    const payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as Partial<VerifiedSession>;

    if (
      typeof payload.uid !== 'string' ||
      !payload.uid ||
      typeof payload.exp !== 'number' ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      uid: payload.uid,
      role: payload.role ?? 'subscriber',
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}
