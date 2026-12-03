import React from 'react';
import { FinanceGatedView } from '@/components/creator/finance-gated-view';

export default function CreatorLedgerPage() {
  return (
    <FinanceGatedView
      code="CR-027"
      title="Revenue Ledger"
      description="Transaction-level ledger derived from approved financial records."
      activeTab="ledger"
    />
  );
}
