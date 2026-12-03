const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' ? `http://${window.location.hostname}:8000` : 'http://localhost:8000');

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/api/v1/reviewer${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    cache: 'no-store',
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export interface ValidationGate {
  id: string;
  name: string;
  threshold: string;
  observed: string;
  method: 'automated' | 'manual' | 'hybrid';
  verification_status: 'verified' | 'unverified' | 'failed';
  outcome: 'passed' | 'failed' | 'blocked' | 'unverified';
  ref: string;
  verified_by?: string;
  verified_at?: string;
  verification_note?: string;
}

export interface Submission {
  id: string;
  name: string;
  creator: string;
  creator_id: string;
  category: string;
  asset_class: string;
  version: string;
  submitted: string;
  status: string;
  assignment: 'me' | 'pool' | 'other';
  assigned_reviewer: string | null;
  sla_hours: number;
  sla_status: 'ok' | 'approaching' | 'overdue';
  conflict: 'clear' | 'potential' | 'blocked';
  conflict_determination?: {
    by: string;
    role: string;
    decision: string;
    rationale: string;
    ts: string;
  };
  priority: 'high' | 'medium' | 'low';
  metrics: Record<string, number>;
  gates: ValidationGate[];
  blocking_gates?: ValidationGate[];
  disclosures: Record<string, string>;
}

export const reviewerApi = {
  getOverview: () => req<any>('/overview'),
  listSubmissions: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(
      Object.entries(params)
        .filter(([, v]) => v !== '' && v !== undefined)
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return req<{ items: Submission[]; total: number; page: number; page_size: number }>(`/submissions?${qs}`);
  },
  getSubmission: (id: string) => req<Submission>(`/submissions/${id}`),
  claimSubmission: (id: string) => req<Submission>(`/submissions/${id}/claim`, { method: 'POST' }),
  releaseSubmission: (id: string) => req<Submission>(`/submissions/${id}/release`, { method: 'POST' }),
  reassignSubmission: (id: string, target_reviewer: string, reason: string) =>
    req<Submission>(`/submissions/${id}/reassign`, {
      method: 'POST',
      body: JSON.stringify({ target_reviewer, reason }),
    }),
  verifyGate: (subId: string, gateId: string, attested: boolean, note: string) =>
    req<{ gate: ValidationGate; blocking_gates: ValidationGate[] }>(
      `/submissions/${subId}/gates/${gateId}/verify`,
      { method: 'POST', body: JSON.stringify({ attested, note }) }
    ),
  resolveConflict: (subId: string, decision: 'clear' | 'confirm', rationale: string) =>
    req<Submission>(`/submissions/${subId}/conflict/resolve`, {
      method: 'POST',
      body: JSON.stringify({ decision, rationale, officer: 'E. Vance (Governance Lead)' }),
    }),
  issueDecision: (
    subId: string,
    payload: { outcome: 'approve' | 'changes' | 'reject'; rationale: string; actions?: string[]; policy_ref?: string }
  ) => req<Submission>(`/submissions/${subId}/decision`, { method: 'POST', body: JSON.stringify(payload) }),
  listAppeals: () => req<{ items: any[] }>('/appeals'),
  claimAppeal: (id: string) => req<any>(`/appeals/${id}/claim`, { method: 'POST' }),
  resolveAppeal: (id: string, outcome: 'upheld' | 'overturned' | 'return', rationale: string) =>
    req<any>(`/appeals/${id}/resolve`, { method: 'POST', body: JSON.stringify({ outcome, rationale }) }),
  listListings: () => req<{ items: any[]; kpis: Record<string, number> }>('/listings'),
  flagListing: (id: string) => req<any>(`/listings/${id}/flag`, { method: 'POST' }),
  recommendSuspension: (id: string) => req<any>(`/listings/${id}/recommend-suspension`, { method: 'POST' }),
  escalateListing: (id: string) => req<any>(`/listings/${id}/escalate`, { method: 'POST' }),
  getAuditLog: (params?: { q?: string; action?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return req<{ items: any[] }>(`/audit-log${qs ? `?${qs}` : ''}`);
  },
  getPolicies: (params?: { q?: string; category?: string }) => {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return req<{ items: any[] }>(`/policies${qs ? `?${qs}` : ''}`);
  },
  getProfile: () => req<any>('/profile'),
  addDeclaration: (type: string, desc: string) =>
    req<any>('/profile/declarations', { method: 'POST', body: JSON.stringify({ type, desc }) }),
  removeDeclaration: (idx: number) => req<any>(`/profile/declarations/${idx}`, { method: 'DELETE' }),
  getSettings: () => req<any>('/settings'),
  patchSettings: (payload: any) => req<any>('/settings', { method: 'PATCH', body: JSON.stringify(payload) }),
  markNotificationsRead: () => req<any>('/notifications/read-all', { method: 'POST' }),
};
