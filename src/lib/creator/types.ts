export type StrategyStage = 'draft' | 'paper_trading' | 'verification' | 'published';

export interface CreatorProfile {
  id: string;
  name: string;
  short_name: string;
  handle: string;
  bio: string;
  tier: string;
  email: string;
  mfa_enabled: boolean;
  timezone: string;
  theme: string;
}

export interface CreatorNotification {
  id: string;
  title: string;
  detail: string;
  category: 'backtest' | 'verification' | 'listing' | string;
  read: boolean;
  created_at: string;
}

export interface CreatorStrategy {
  id: string;
  name: string;
  slug: string;
  type: string;
  asset_class: string;
  stage: StrategyStage;
  status: string;
  hypothesis: string;
  current_version: string;
  sharpe: number;
  max_drawdown: number;
  cagr: number;
  win_rate: number;
  updated_at: string;
}

export interface StrategyVersion {
  version: string;
  status: string;
  notes: string;
  created_at: string;
  sharpe: number;
  max_drawdown: number;
}

export interface BacktestRun {
  id: string;
  strategy_id: string;
  strategy_name: string;
  version: string;
  dataset: string;
  sharpe: number;
  cagr: number;
  max_drawdown: number;
  win_rate: number;
  status: string;
  created_at: string;
}

export interface PaperTradingSession {
  id: string;
  strategy_id: string;
  strategy_name: string;
  version: string;
  status: string;
  days_active: number;
  pnl_pct: number;
  sharpe: number;
  signals_emitted: number;
  started_at: string;
}

export interface VerificationRequirement {
  id: string;
  title: string;
  category: string;
  threshold: string;
  status: string;
}

export interface VerificationSubmission {
  id: string;
  strategy_id: string;
  strategy_name: string;
  version: string;
  stage: string;
  status: string;
  submitted_at: string;
}

export interface CreatorListing {
  id: string;
  strategy_id: string;
  strategy_name: string;
  status: string;
  subscribers: number;
  aum_usd: number;
  uptime_pct: number;
  monthly_fee_usd: number;
  health: string;
}

export interface ReviewFeedback {
  id: string;
  strategy_id: string;
  strategy_name: string;
  decision: string;
  reviewer: string;
  summary: string;
  created_at: string;
}

export interface AppealDossier {
  id: string;
  strategy_id: string;
  strategy_name: string;
  review_id: string;
  status: string;
  rationale: string;
  created_at: string;
}

export interface CreatorDashboardData {
  profile: CreatorProfile;
  unread_notifications: number;
  pipeline_counts: {
    total: number;
    draft: number;
    paper_trading: number;
    verification: number;
    published: number;
  };
  strategies: CreatorStrategy[];
  recent_notifications: CreatorNotification[];
}
