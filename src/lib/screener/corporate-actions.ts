export interface CorporateActionEvent {
  eventId: string;
  instrumentId: string;
  eventType: 'ORIGINAL_ENTRY' | 'CORRECTION' | 'REVERSAL';
  referenceEventId?: string; // Points to prior event if correction or reversal
  actionType: 'STOCK_SPLIT' | 'REVERSE_SPLIT' | 'CASH_DIVIDEND' | 'SYMBOL_CHANGE';
  exDate: string; // ISO Date YYYY-MM-DD
  splitNumerator: number;
  splitDenominator: number;
  cashAmount: number;
  secAccessionNumber?: string;
  recordedAt: string;
}

export interface MaterializedCorporateActions {
  cumulativeSplitFactor: number;
  totalDividendsLast365Days: number;
  activeSymbol: string;
}

/**
 * Replays an append-only corporate action ledger in deterministic chronological order,
 * applying reversals and corrections safely without in-place database mutation.
 */
export function materializeCorporateActions(
  events: CorporateActionEvent[],
  baseSymbol: string
): MaterializedCorporateActions {
  // Sort strictly by recording timestamp
  const sorted = [...events].sort(
    (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
  );

  const activeEventsMap = new Map<string, CorporateActionEvent>();

  for (const event of sorted) {
    if (event.eventType === 'REVERSAL' && event.referenceEventId) {
      activeEventsMap.delete(event.referenceEventId);
    } else if (event.eventType === 'CORRECTION' && event.referenceEventId) {
      activeEventsMap.set(event.referenceEventId, event);
    } else {
      activeEventsMap.set(event.eventId, event);
    }
  }

  let cumulativeSplitFactor = 1.0;
  let totalDividendsLast365Days = 0.0;
  let activeSymbol = baseSymbol;

  for (const event of activeEventsMap.values()) {
    if (event.actionType === 'STOCK_SPLIT' || event.actionType === 'REVERSE_SPLIT') {
      if (event.splitDenominator > 0) {
        cumulativeSplitFactor *= event.splitNumerator / event.splitDenominator;
      }
    } else if (event.actionType === 'CASH_DIVIDEND') {
      totalDividendsLast365Days += event.cashAmount;
    }
  }

  return {
    cumulativeSplitFactor,
    totalDividendsLast365Days,
    activeSymbol,
  };
}
