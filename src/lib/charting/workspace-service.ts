export interface ChartWorkspaceDocument {
  id: string;
  name: string;
  layout: Record<string, unknown>;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface ChartWorkspaceDraft {
  name: string;
  layout: Record<string, unknown>;
}

export interface WorkspaceConflict {
  status: 'conflict';
  current: ChartWorkspaceDocument;
  draft: ChartWorkspaceDraft;
}

export async function loadChartWorkspace(
  id: string,
  token: string,
  userId: string,
  fetcher: typeof fetch = fetch,
): Promise<ChartWorkspaceDocument> {
  const response = await fetcher(`/api/chart/workspaces/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error(`Workspace load failed (${response.status})`);
  const workspace = await response.json() as ChartWorkspaceDocument;
  persistMetadata(workspace, userId);
  return workspace;
}

export function readOfflineWorkspaceDraft(userId: string): ChartWorkspaceDraft | null {
  const raw = getStorage()?.getItem(userStorageKey(DRAFT_KEY, userId));
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as ChartWorkspaceDraft;
    return typeof draft.name === 'string' && draft.layout && typeof draft.layout === 'object'
      ? draft
      : null;
  } catch {
    return null;
  }
}

export type WorkspaceSaveResult =
  | { status: 'saved'; workspace: ChartWorkspaceDocument }
  | WorkspaceConflict;

interface WorkspaceMetadata {
  id: string;
  version: number;
}

const METADATA_KEY = 'af_chart_workspace_metadata_v1';
const DRAFT_KEY = 'af_chart_workspace_offline_draft_v1';

function getStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

function userStorageKey(base: string, userId: string): string {
  if (!userId.trim()) throw new Error('Verified user id is required for workspace storage');
  return `${base}:${encodeURIComponent(userId)}`;
}

export function readWorkspaceMetadata(userId: string): WorkspaceMetadata | null {
  const raw = getStorage()?.getItem(userStorageKey(METADATA_KEY, userId));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WorkspaceMetadata;
    return typeof parsed.id === 'string' && Number.isInteger(parsed.version) ? parsed : null;
  } catch {
    return null;
  }
}

function persistDraft(draft: ChartWorkspaceDraft, userId: string): void {
  getStorage()?.setItem(userStorageKey(DRAFT_KEY, userId), JSON.stringify(draft));
}

function persistMetadata(workspace: ChartWorkspaceDocument, userId: string, clearDraft = false): void {
  getStorage()?.setItem(userStorageKey(METADATA_KEY, userId), JSON.stringify({ id: workspace.id, version: workspace.version }));
  if (clearDraft) getStorage()?.removeItem(userStorageKey(DRAFT_KEY, userId));
}

async function requestWorkspace(
  path: string,
  method: 'POST' | 'PUT',
  body: object,
  token: string,
  fetcher: typeof fetch,
): Promise<Response> {
  return fetcher(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    cache: 'no-store',
  });
}

export async function saveChartWorkspace(
  draft: ChartWorkspaceDraft,
  token: string,
  userId: string,
  fetcher: typeof fetch = fetch,
  wait: (milliseconds: number) => Promise<void> = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds)),
): Promise<WorkspaceSaveResult> {
  persistDraft(draft, userId);
  const metadata = readWorkspaceMetadata(userId);
  const method = metadata ? 'PUT' : 'POST';
  const path = metadata ? `/api/chart/workspaces/${encodeURIComponent(metadata.id)}` : '/api/chart/workspaces';
  const body = metadata ? { ...draft, version: metadata.version } : draft;
  let response: Response | null = null;
  let lastError: Error | null = null;

  for (const delay of [0, 2000, 4000, 8000]) {
    if (delay > 0) await wait(delay);
    try {
      response = await requestWorkspace(path, method, body, token, fetcher);
      if (response.status < 500 && response.status !== 429) break;
      lastError = new Error(`Workspace save failed (${response.status})`);
    } catch (reason) {
      lastError = reason instanceof Error ? reason : new Error(String(reason));
    }
  }

  if (!response) throw lastError ?? new Error('Workspace save failed without a response');
  if (response.status === 409) {
    const payload = await response.json() as { detail?: { current?: ChartWorkspaceDocument } };
    if (!payload.detail?.current) throw new Error('Workspace conflict response omitted the current server version');
    persistDraft(draft, userId);
    return { status: 'conflict', current: payload.detail.current, draft };
  }
  if (!response.ok) throw new Error(`Workspace save failed (${response.status})`);

  const workspace = await response.json() as ChartWorkspaceDocument;
  persistMetadata(workspace, userId, true);
  return { status: 'saved', workspace };
}

export function resolveWorkspaceConflict(
  resolution: 'keep_mine' | 'load_server',
  conflict: WorkspaceConflict,
  userId: string,
): ChartWorkspaceDraft {
  if (resolution === 'load_server') {
    persistMetadata(conflict.current, userId, true);
    return { name: conflict.current.name, layout: conflict.current.layout };
  }
  getStorage()?.setItem(
    userStorageKey(METADATA_KEY, userId),
    JSON.stringify({ id: conflict.current.id, version: conflict.current.version }),
  );
  persistDraft(conflict.draft, userId);
  return conflict.draft;
}
