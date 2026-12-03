-- AlphaForge Creator Studio Schema Extension (CR-001 through CR-032)
-- Safe, idempotent migration extending creator_profiles and creator_strategies.

-- 1. Extend creator_profiles
ALTER TABLE creator_profiles ADD COLUMN IF NOT EXISTS handle TEXT;
ALTER TABLE creator_profiles ADD COLUMN IF NOT EXISTS bio TEXT;
ALTER TABLE creator_profiles ADD COLUMN IF NOT EXISTS tier TEXT DEFAULT 'Verified Creator';
ALTER TABLE creator_profiles ADD COLUMN IF NOT EXISTS timezone TEXT DEFAULT 'America/New_York';
ALTER TABLE creator_profiles ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'dark';

-- 2. Extend creator_strategies
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS strategy_type TEXT DEFAULT 'Cross-Sectional Momentum';
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS asset_class TEXT DEFAULT 'US Equities';
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS stage TEXT DEFAULT 'draft'
  CHECK (stage IN ('draft', 'paper_trading', 'verification', 'published'));
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS hypothesis TEXT;
ALTER TABLE creator_strategies ADD COLUMN IF NOT EXISTS current_version TEXT DEFAULT 'v0.1.0';

CREATE INDEX IF NOT EXISTS idx_creator_strategies_stage ON creator_strategies(stage);

-- 3. Strategy Versions (CR-008)
CREATE TABLE IF NOT EXISTS strategy_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID NOT NULL REFERENCES creator_strategies(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  status TEXT DEFAULT 'active',
  notes TEXT,
  sharpe NUMERIC(8,4) DEFAULT 0,
  max_drawdown NUMERIC(8,4) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE (strategy_id, version)
);

CREATE INDEX IF NOT EXISTS idx_strategy_versions_strategy_id ON strategy_versions(strategy_id);

-- 4. Creator Notifications (CR-002)
CREATE TABLE IF NOT EXISTS creator_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  detail TEXT,
  category TEXT DEFAULT 'system',
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creator_notifications_user_id ON creator_notifications(user_id);

-- 5. Verification Submissions (CR-017)
CREATE TABLE IF NOT EXISTS verification_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID NOT NULL REFERENCES creator_strategies(id) ON DELETE CASCADE,
  version TEXT NOT NULL,
  stage TEXT DEFAULT 'Automated Checks',
  status TEXT DEFAULT 'pending',
  notes TEXT,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Review Feedback & Appeals (CR-023)
CREATE TABLE IF NOT EXISTS review_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID NOT NULL REFERENCES creator_strategies(id) ON DELETE CASCADE,
  decision TEXT NOT NULL,
  reviewer TEXT DEFAULT 'IRB Panel',
  summary TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS creator_appeals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  strategy_id UUID NOT NULL REFERENCES creator_strategies(id) ON DELETE CASCADE,
  review_id UUID REFERENCES review_feedback(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'draft',
  rationale TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
