import type {
  AppealDossier,
  BacktestRun,
  CreatorDashboardData,
  CreatorListing,
  CreatorNotification,
  CreatorProfile,
  CreatorStrategy,
  PaperTradingSession,
  ReviewFeedback,
  StrategyVersion,
  VerificationRequirement,
  VerificationSubmission,
} from './types';

const getBaseUrl = (): string => {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    return '';
  }
  return 'http://127.0.0.1:8000';
};

async function creatorFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${getBaseUrl()}/api/v1/creator${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`Creator API error (${res.status}): ${text}`);
  }
  return res.json() as Promise<T>;
}

export const creatorApi = {
  getDashboard: () => creatorFetch<CreatorDashboardData>('/dashboard'),
  listNotifications: () => creatorFetch<{ notifications: CreatorNotification[] }>('/notifications'),
  markNotificationRead: (id: string) =>
    creatorFetch<{ notification: CreatorNotification }>(`/notifications/${id}/read`, { method: 'POST' }),
  listStrategies: () => creatorFetch<{ strategies: CreatorStrategy[] }>('/strategies'),
  createStrategy: (payload: { name: string; type: string; asset_class: string; hypothesis: string }) =>
    creatorFetch<{ strategy: CreatorStrategy }>('/strategies', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getStrategy: (id: string) =>
    creatorFetch<{
      strategy: CreatorStrategy;
      versions: StrategyVersion[];
      backtests: BacktestRun[];
      paper_sessions: PaperTradingSession[];
    }>(`/strategies/${id}`),
  listBacktests: () => creatorFetch<{ backtests: BacktestRun[] }>('/backtests'),
  runBacktest: (payload: { strategy_id: string; version: string; dataset: string }) =>
    creatorFetch<{ backtest: BacktestRun }>('/backtests/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listPaperSessions: () => creatorFetch<{ sessions: PaperTradingSession[] }>('/paper-trading'),
  startPaperSession: (payload: { strategy_id: string; version: string }) =>
    creatorFetch<{ session: PaperTradingSession }>('/paper-trading/start', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getVerification: () =>
    creatorFetch<{ requirements: VerificationRequirement[]; pipeline: VerificationSubmission[] }>(
      '/verification/requirements'
    ),
  submitVerification: (payload: { strategy_id: string; version: string; notes?: string }) =>
    creatorFetch<{ submission: VerificationSubmission }>('/verification/submit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listListings: () => creatorFetch<{ listings: CreatorListing[] }>('/listings'),
  listReviewsAndAppeals: () =>
    creatorFetch<{ reviews: ReviewFeedback[]; appeals: AppealDossier[] }>('/reviews'),
  createAppeal: (payload: { strategy_id: string; review_id: string; rationale: string }) =>
    creatorFetch<{ appeal: AppealDossier }>('/appeals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getProfile: () => creatorFetch<{ profile: CreatorProfile }>('/profile'),
  updateProfile: (payload: Partial<CreatorProfile>) =>
    creatorFetch<{ profile: CreatorProfile }>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
};
