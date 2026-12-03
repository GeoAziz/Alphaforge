-- AF-STRATEGIES-ARCH-003: Canonical Strategies, Versioning, Marketplace & Audit Schema

CREATE TABLE IF NOT EXISTS user_roles (
    user_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('creator', 'subscriber', 'marketplace_reviewer', 'administrator', 'monitoring_worker')),
    granted_by TEXT NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, role)
);

CREATE TABLE IF NOT EXISTS role_audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_user_id TEXT NOT NULL,
    role TEXT NOT NULL,
    action TEXT NOT NULL CHECK (action IN ('ROLE_GRANTED', 'ROLE_REVOKED')),
    actor_id TEXT NOT NULL,
    reason TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    strategy_type TEXT NOT NULL,
    operational_status TEXT NOT NULL DEFAULT 'draft' CHECK (operational_status IN ('draft', 'backtest_required', 'active', 'paused', 'archived')),
    active_config_version_id UUID,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS strategy_config_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strategy_id UUID NOT NULL REFERENCES strategies(id) ON DELETE RESTRICT,
    version_number INT NOT NULL,
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    risk_controls JSONB NOT NULL DEFAULT '{}'::jsonb,
    config_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (strategy_id, version_number)
);

CREATE TABLE IF NOT EXISTS backtest_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_version_id UUID NOT NULL REFERENCES strategy_config_versions(id) ON DELETE RESTRICT,
    metrics JSONB NOT NULL,
    execution_context JSONB NOT NULL,
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS performance_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_version_id UUID NOT NULL REFERENCES strategy_config_versions(id) ON DELETE RESTRICT,
    evaluation_window_end DATE NOT NULL,
    source_type TEXT NOT NULL,
    sample_size INT NOT NULL,
    metrics JSONB NOT NULL,
    health_status TEXT NOT NULL CHECK (health_status IN ('HEALTHY', 'WARNING', 'SUSPENDED', 'INSUFFICIENT_DATA')),
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (config_version_id, evaluation_window_end)
);

CREATE TABLE IF NOT EXISTS marketplace_listings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strategy_id UUID NOT NULL REFERENCES strategies(id) ON DELETE RESTRICT,
    approved_config_version_id UUID REFERENCES strategy_config_versions(id) ON DELETE RESTRICT,
    verification_status TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED', 'EXPIRED')),
    listing_status TEXT NOT NULL DEFAULT 'UNLISTED' CHECK (listing_status IN ('UNLISTED', 'PAPER_GATE', 'LISTED', 'SUSPENDED', 'DELISTED')),
    commission_pct NUMERIC(5, 4) NOT NULL DEFAULT 0.3000,
    consecutive_breach_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS revenue_ledger_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    listing_id UUID NOT NULL REFERENCES marketplace_listings(id) ON DELETE RESTRICT,
    config_version_id UUID REFERENCES strategy_config_versions(id) ON DELETE RESTRICT,
    source_payment_id TEXT NOT NULL,
    period_key TEXT NOT NULL,
    entry_type TEXT NOT NULL CHECK (entry_type IN ('SUBSCRIPTION', 'REFUND', 'CHARGEBACK')),
    gross_amount NUMERIC(18, 6) NOT NULL,
    fee_amount NUMERIC(18, 6) NOT NULL DEFAULT 0,
    net_amount NUMERIC(18, 6) NOT NULL,
    platform_share NUMERIC(18, 6) NOT NULL,
    creator_share NUMERIC(18, 6) NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_payment_id, entry_type)
);

CREATE TABLE IF NOT EXISTS strategy_audit_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    strategy_id UUID NOT NULL REFERENCES strategies(id) ON DELETE RESTRICT,
    actor_id TEXT NOT NULL,
    actor_role TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outbox_events (
    event_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    aggregate_id UUID NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS outbox_delivery_state (
    event_id UUID PRIMARY KEY REFERENCES outbox_events(event_id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'DELIVERED', 'DEAD_LETTER')),
    retry_count INT NOT NULL DEFAULT 0,
    next_retry_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_error TEXT,
    delivered_at TIMESTAMPTZ
);
