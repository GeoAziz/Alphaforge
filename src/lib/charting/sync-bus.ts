export type SyncEventPayload =
  | { kind: 'symbol'; symbol: string }
  | { kind: 'interval'; interval: string }
  | { kind: 'crosshair'; time_utc_ms: number; price: number };

export type SyncBusEvent = SyncEventPayload & {
  source_pane_id: string;
  origin_pane_id: string;
  sequence: number;
};

export interface SyncFlags {
  symbol: boolean;
  interval: boolean;
  crosshair: boolean;
}

type SyncListener = (event: SyncBusEvent) => void;

const EVENT_FLAG: Record<SyncEventPayload['kind'], keyof SyncFlags> = {
  symbol: 'symbol',
  interval: 'interval',
  crosshair: 'crosshair',
};

export class SyncBus {
  private listeners = new Map<string, { flags: SyncFlags; listener: SyncListener }>();
  private sequence = 0;

  public subscribe(paneId: string, flags: SyncFlags, listener: SyncListener): () => void {
    this.listeners.set(paneId, { flags, listener });
    return () => this.listeners.delete(paneId);
  }

  public publish(sourcePaneId: string, payload: SyncEventPayload, originPaneId = sourcePaneId): SyncBusEvent {
    const event: SyncBusEvent = {
      ...payload,
      source_pane_id: sourcePaneId,
      origin_pane_id: originPaneId,
      sequence: ++this.sequence,
    };
    for (const [paneId, subscription] of this.listeners) {
      if (
        paneId === sourcePaneId ||
        paneId === originPaneId ||
        !subscription.flags[EVENT_FLAG[payload.kind]]
      ) continue;
      subscription.listener(event);
    }
    return event;
  }

  public getSubscriberCount(): number {
    return this.listeners.size;
  }

  public clear(): void {
    this.listeners.clear();
  }
}
