-- AF-SUBSCRIBER-EXP-003: Subscriber Experience, Hybrid Allocation, Double-Entry Ledger,
-- Exchange Safety, Consent Versioning & AF-STRATEGIES-ARCH-003 Completion

-- 1. Complete AF-STRATEGIES-ARCH-003 missing tables & immutability triggers
CREATE TABLE IF NOT EXISTS paper_trading_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_version_id UUID NOT NULL REFERENCES strategy_config_versions(id) ON DELETE RESTRICT,
    status TEXT NOT NULL DEFAULT 'RUNNING' CHECK (status IN ('RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED')),
    execution_context JSONB NOT NULL DEFAULT '{}'::jsonb,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS payout_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    creator_id TEXT NOT NULL,
    period_key TEXT NOT NULL,
    amount NUMERIC(18, 6) NOT NULL CHECK (amount >= 0),
    currency TEXT NOT NULL DEFAULT 'USD',
    status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'HELD_NEGATIVE_BALANCE', 'FAILED')),
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS processed_events (
    event_id UUID PRIMARY KEY,
    consumer_name TEXT NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION prevent_immutable_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Table % is append-only/immutable; % is not permitted', TG_TABLE_NAME, TG_OP
        USING ERRCODE = 'insufficient_privilege';
END;
$$;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'strategy_config_versions',
        'backtest_runs',
        'performance_snapshots',
        'strategy_audit_events',
        'role_audit_events',
        'revenue_ledger_entries',
        'outbox_events'
    ] LOOP
        IF NOT EXISTS (
            SELECT 1 FROM pg_trigger WHERE tgname = 'trg_immutable_' || tbl
        ) THEN
            EXECUTE format(
                'CREATE TRIGGER trg_immutable_%I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION prevent_immutable_mutation()',
                tbl, tbl
            );
        END IF;
    END LOOP;
END;
$$;

-- Cross-state invariant trigger between strategies and marketplace_listings
CREATE OR REPLACE FUNCTION check_strategy_listing_invariants()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_op_status TEXT;
    v_ver_status TEXT;
    v_list_status TEXT;
BEGIN
    SELECT s.operational_status, ml.verification_status, ml.listing_status
      INTO v_op_status, v_ver_status, v_list_status
      FROM strategies s
      JOIN marketplace_listings ml ON ml.strategy_id = s.id
     WHERE s.id = COALESCE(NEW.strategy_id, NEW.id)
     LIMIT 1;

    IF FOUND THEN
        IF v_list_status = 'LISTED' AND (v_ver_status <> 'VERIFIED' OR v_op_status NOT IN ('active', 'paused')) THEN
            RAISE EXCEPTION 'Invariant violation: LISTED requires VERIFIED and active/paused operational_status';
        END IF;
        IF v_op_status = 'archived' AND v_list_status NOT IN ('UNLISTED', 'DELISTED') THEN
            RAISE EXCEPTION 'Invariant violation: archived strategy requires UNLISTED or DELISTED listing_status';
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_strategy_listing_invariants_strategies') THEN
        CREATE CONSTRAINT TRIGGER trg_strategy_listing_invariants_strategies
        AFTER INSERT OR UPDATE ON strategies
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION check_strategy_listing_invariants();
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_strategy_listing_invariants_listings') THEN
        CREATE CONSTRAINT TRIGGER trg_strategy_listing_invariants_listings
        AFTER INSERT OR UPDATE ON marketplace_listings
        DEFERRABLE INITIALLY DEFERRED
        FOR EACH ROW EXECUTE FUNCTION check_strategy_listing_invariants();
    END IF;
END;
$$;

-- 2. Subscriber Accounts (Model A Self-Custody & Model B Pooled)
CREATE TABLE IF NOT EXISTS subscriber_accounts (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    label TEXT NOT NULL,
    custody_model TEXT NOT NULL CHECK (custody_model IN ('MODEL_A', 'MODEL_B')),
    exchange TEXT,
    masked_key_id TEXT,
    connection_status TEXT CHECK (connection_status IN ('CONNECTED', 'DISCONNECTED', 'KEY_REVOKED', 'PERMISSION_INSUFFICIENT')),
    pool_id TEXT,
    pool_nav NUMERIC(18, 6),
    pool_units NUMERIC(18, 6),
    currency TEXT NOT NULL DEFAULT 'USD' CHECK (currency IN ('USD', 'KES', 'EUR')),
    equity NUMERIC(18, 6) NOT NULL DEFAULT 0,
    available_capital NUMERIC(18, 6) NOT NULL DEFAULT 0,
    allocated_capital NUMERIC(18, 6) NOT NULL DEFAULT 0,
    reserved_capital NUMERIC(18, 6) NOT NULL DEFAULT 0,
    pending_withdrawals NUMERIC(18, 6) NOT NULL DEFAULT 0,
    freshness TEXT NOT NULL DEFAULT 'CURRENT' CHECK (freshness IN ('CURRENT', 'DELAYED', 'STALE', 'UNKNOWN')),
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriber_accounts_user ON subscriber_accounts(user_id);

-- 3. Exchange Connections (D-12 Trade-Only & KMS Envelope Reference)
CREATE TABLE IF NOT EXISTS exchange_connections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id TEXT NOT NULL REFERENCES subscriber_accounts(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    exchange TEXT NOT NULL,
    masked_key_id TEXT NOT NULL,
    encrypted_secret_ref TEXT NOT NULL,
    permissions_scope TEXT[] NOT NULL DEFAULT ARRAY['READ', 'TRADE'],
    status TEXT NOT NULL DEFAULT 'CONNECTED' CHECK (status IN ('CONNECTED', 'DISCONNECTED', 'KEY_REVOKED', 'PERMISSION_INSUFFICIENT')),
    ip_whitelisted BOOLEAN NOT NULL DEFAULT FALSE,
    last_heartbeat_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Subscriber Subscriptions (D-04, D-05, D-06, D-07, D-08)
CREATE TABLE IF NOT EXISTS subscriber_subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    strategy_id TEXT NOT NULL,
    strategy_name TEXT NOT NULL,
    provider TEXT NOT NULL,
    config_version_id UUID,
    custody_model TEXT NOT NULL CHECK (custody_model IN ('MODEL_A', 'MODEL_B')),
    account_id TEXT NOT NULL REFERENCES subscriber_accounts(id) ON DELETE RESTRICT,
    lifecycle TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (lifecycle IN ('DRAFT', 'PENDING_APPROVAL', 'PROVISIONING', 'ACTIVE', 'TERMINATING', 'TERMINATED', 'FAILED', 'TERMINATION_REQUESTED', 'CLOSED')),
    intent TEXT NOT NULL DEFAULT 'ENABLED' CHECK (intent IN ('ENABLED', 'PAUSED_BY_SUBSCRIBER', 'PAUSED_BY_SYSTEM', 'TERMINATE_REQUESTED')),
    restriction TEXT NOT NULL DEFAULT 'NONE' CHECK (restriction IN ('NONE', 'PAUSED_BY_PLATFORM', 'EXIT_ONLY', 'FROZEN', 'SUSPENDED')),
    entry_permission TEXT NOT NULL DEFAULT 'ALLOWED' CHECK (entry_permission IN ('ALLOWED', 'BLOCKED')),
    protection_state TEXT NOT NULL DEFAULT 'PROTECTION_CONFIRMED' CHECK (protection_state IN ('PROTECTION_CONFIRMED', 'PROTECTION_DEGRADED', 'PROTECTION_UNKNOWN', 'PROTECTION_UNAVAILABLE')),
    allocation_pct NUMERIC(6, 2) NOT NULL DEFAULT 10.00 CHECK (allocation_pct >= 1 AND allocation_pct <= 100),
    currency_cap NUMERIC(18, 6) NOT NULL,
    allocated_capital NUMERIC(18, 6) NOT NULL,
    high_water_mark NUMERIC(18, 6) NOT NULL DEFAULT 0,
    subscriber_pnl NUMERIC(18, 6) NOT NULL DEFAULT 0,
    subscriber_return_pct NUMERIC(10, 4) NOT NULL DEFAULT 0,
    strategy_return_pct NUMERIC(10, 4) NOT NULL DEFAULT 0,
    open_positions_count INT NOT NULL DEFAULT 0,
    close_mode TEXT CHECK (close_mode IN ('MARKET_NOW', 'GRACEFUL_EXIT')),
    idempotency_key TEXT UNIQUE,
    last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriber_subs_user ON subscriber_subscriptions(user_id);

-- 5. Capital Reservations (D-05 30-min TTL)
CREATE TABLE IF NOT EXISTS capital_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    account_id TEXT NOT NULL REFERENCES subscriber_accounts(id) ON DELETE CASCADE,
    subscription_id TEXT REFERENCES subscriber_subscriptions(id) ON DELETE SET NULL,
    amount NUMERIC(18, 6) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'KES', 'EUR')),
    status TEXT NOT NULL DEFAULT 'HELD' CHECK (status IN ('HELD', 'CAPTURED', 'RELEASED', 'EXPIRED')),
    idempotency_key TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Subscriber Positions & Executions (D-07, D-08, D-09)
CREATE TABLE IF NOT EXISTS subscriber_positions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES subscriber_subscriptions(id) ON DELETE CASCADE,
    strategy_name TEXT NOT NULL,
    custody_model TEXT NOT NULL CHECK (custody_model IN ('MODEL_A', 'MODEL_B')),
    account_id TEXT NOT NULL REFERENCES subscriber_accounts(id) ON DELETE RESTRICT,
    instrument TEXT NOT NULL,
    direction TEXT NOT NULL CHECK (direction IN ('LONG', 'SHORT')),
    quantity NUMERIC(18, 8) NOT NULL,
    filled_quantity NUMERIC(18, 8) NOT NULL DEFAULT 0,
    entry_price NUMERIC(18, 8) NOT NULL,
    current_price NUMERIC(18, 8) NOT NULL,
    unrealized_pnl NUMERIC(18, 6) NOT NULL DEFAULT 0,
    realized_pnl NUMERIC(18, 6) NOT NULL DEFAULT 0,
    fees_and_funding NUMERIC(18, 6) NOT NULL DEFAULT 0,
    stop_loss NUMERIC(18, 8),
    take_profit NUMERIC(18, 8),
    protection_state TEXT NOT NULL DEFAULT 'PROTECTION_CONFIRMED',
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'PARTIALLY_FILLED', 'EXIT_ONLY', 'CLOSING', 'CLOSED', 'CLOSE_FAILED_INTERVENTION_REQUIRED', 'RECONCILIATION_REQUIRED')),
    close_retry_count INT NOT NULL DEFAULT 0,
    last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriber_executions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    correlation_id TEXT NOT NULL,
    signal_id TEXT NOT NULL,
    subscription_id TEXT NOT NULL REFERENCES subscriber_subscriptions(id) ON DELETE CASCADE,
    strategy_name TEXT NOT NULL,
    instrument TEXT NOT NULL,
    side TEXT NOT NULL CHECK (side IN ('BUY', 'SELL')),
    order_type TEXT NOT NULL,
    requested_qty NUMERIC(18, 8) NOT NULL,
    filled_qty NUMERIC(18, 8) NOT NULL DEFAULT 0,
    avg_fill_price NUMERIC(18, 8),
    fees NUMERIC(18, 6) NOT NULL DEFAULT 0,
    status TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Incidents & Append-Only Double-Entry Ledger (D-10)
CREATE TABLE IF NOT EXISTS subscriber_incidents (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    severity TEXT NOT NULL CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
    title TEXT NOT NULL,
    affected_entity TEXT NOT NULL,
    summary TEXT NOT NULL,
    recommended_action TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ACKNOWLEDGED', 'RESOLVED')),
    opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS subscriber_ledger_entries (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    account_id TEXT NOT NULL REFERENCES subscriber_accounts(id) ON DELETE RESTRICT,
    subscription_id TEXT,
    entry_type TEXT NOT NULL,
    amount NUMERIC(18, 6) NOT NULL,
    currency TEXT NOT NULL CHECK (currency IN ('USD', 'KES', 'EUR')),
    custody_model TEXT NOT NULL CHECK (custody_model IN ('MODEL_A', 'MODEL_B')),
    related_entity TEXT NOT NULL,
    idempotency_key TEXT UNIQUE,
    status TEXT NOT NULL DEFAULT 'CONFIRMED',
    timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Consents, Preferences & Profiles (D-13, D-14)
CREATE TABLE IF NOT EXISTS subscriber_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    doc_type TEXT NOT NULL CHECK (doc_type IN ('TERMS_OF_SERVICE', 'RISK_DISCLOSURE', 'STRATEGY_MANDATE', 'MODEL_B_POOL_AGREEMENT')),
    version TEXT NOT NULL,
    accepted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip_hash TEXT NOT NULL,
    UNIQUE (user_id, doc_type, version)
);

CREATE TABLE IF NOT EXISTS subscriber_preferences (
    user_id TEXT PRIMARY KEY,
    display_currency TEXT NOT NULL DEFAULT 'USD' CHECK (display_currency IN ('USD', 'KES', 'EUR')),
    timezone TEXT NOT NULL DEFAULT 'UTC',
    reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
    email_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS subscriber_profiles (
    user_id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Subscriber',
    model_a_eligibility TEXT NOT NULL DEFAULT 'VERIFIED',
    model_b_eligibility TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
    kyc_tier TEXT NOT NULL DEFAULT 'TIER_1',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
