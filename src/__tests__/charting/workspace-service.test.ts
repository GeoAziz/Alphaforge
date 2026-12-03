import { describe, expect, it, vi } from 'vitest';
import {
  loadChartWorkspace,
  readOfflineWorkspaceDraft,
  readWorkspaceMetadata,
  saveChartWorkspace,
} from '@/lib/charting/workspace-service';

describe('chart workspace save service', () => {
  it('keeps workspace metadata isolated per authenticated user', async () => {
    localStorage.clear();
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({
      id: 'layout-1',
      name: 'Saved',
      layout: {},
      version: 1,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }), { status: 201, headers: { 'Content-Type': 'application/json' } });

    await saveChartWorkspace({ name: 'Saved', layout: {} }, 'token', 'user-1', fetcher);

    expect(readWorkspaceMetadata('user-1')).toEqual({ id: 'layout-1', version: 1 });
    expect(readWorkspaceMetadata('user-2')).toBeNull();
  });

  it('retains offline drafts when a server workspace is loaded', async () => {
    localStorage.clear();
    const draft = { name: 'Offline', layout: { symbol: 'BTCUSDT' } };
    await expect(saveChartWorkspace(
      draft,
      'token',
      'user-1',
      async () => new Response('', { status: 503 }),
      async () => {},
    )).rejects.toThrow('Workspace save failed (503)');

    await loadChartWorkspace('layout-1', 'token', 'user-1', async () => new Response(JSON.stringify({
      id: 'layout-1',
      name: 'Server',
      layout: { symbol: 'AAPL' },
      version: 3,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }));

    expect(readOfflineWorkspaceDraft('user-1')).toEqual(draft);
    expect(readWorkspaceMetadata('user-1')).toEqual({ id: 'layout-1', version: 3 });
  });

  it('returns the latest server version on conflict without discarding the local draft', async () => {
    const fetcher: typeof fetch = async () => new Response(JSON.stringify({
      detail: {
        code: 'VERSION_CONFLICT',
        current: {
          id: 'layout-1',
          name: 'Server',
          layout: { panes: [] },
          version: 3,
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
        },
      },
    }), { status: 409, headers: { 'Content-Type': 'application/json' } });
    const wait = vi.fn(async () => {});

    const result = await saveChartWorkspace(
      { name: 'Mine', layout: { panes: [{ id: 'pane-1' }] } },
      'verified-token',
      'user-1',
      fetcher,
      wait,
    );

    expect(result.status).toBe('conflict');
    if (result.status === 'conflict') {
      expect(result.current.version).toBe(3);
      expect(result.draft.layout).toEqual({ panes: [{ id: 'pane-1' }] });
    }
    expect(wait).not.toHaveBeenCalled();
  });

  it('retries transient server failures at the documented delays', async () => {
    const delays: number[] = [];
    let attempts = 0;
    const fetcher: typeof fetch = async () => {
      attempts += 1;
      if (attempts < 3) return new Response('', { status: 503 });
      return new Response(JSON.stringify({
        id: 'layout-1',
        name: 'Saved',
        layout: {},
        version: 1,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      }), { status: 201, headers: { 'Content-Type': 'application/json' } });
    };

    const result = await saveChartWorkspace(
      { name: 'Saved', layout: {} },
      'verified-token',
      'user-1',
      fetcher,
      async (milliseconds) => { delays.push(milliseconds); },
    );

    expect(attempts).toBe(3);
    expect(delays).toEqual([2000, 4000]);
    expect(result.status).toBe('saved');
  });
});
