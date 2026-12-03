CREATE TABLE IF NOT EXISTS chart_workspaces (
    id UUID PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    name VARCHAR(120) NOT NULL,
    layout JSONB NOT NULL DEFAULT '{}'::jsonb,
    version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tenant_id, user_id, id)
);

CREATE INDEX IF NOT EXISTS idx_chart_workspaces_owner_updated
    ON chart_workspaces (tenant_id, user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS chart_workspace_drawings (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES chart_workspaces(id) ON DELETE CASCADE,
    pane_id TEXT NOT NULL,
    canonical_instrument_id TEXT NOT NULL,
    entity JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (workspace_id, pane_id, canonical_instrument_id, id)
);

CREATE INDEX IF NOT EXISTS idx_chart_workspace_drawings_workspace
    ON chart_workspace_drawings (workspace_id);

CREATE TABLE IF NOT EXISTS chart_workspace_alerts (
    id UUID PRIMARY KEY,
    workspace_id UUID NOT NULL REFERENCES chart_workspaces(id) ON DELETE CASCADE,
    alert JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chart_workspace_alerts_workspace
    ON chart_workspace_alerts (workspace_id);
