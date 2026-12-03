import React from 'react';
import { FinanceGatedView } from '@/components/creator/finance-gated-view';

export default function CreatorPayoutsPage() {
  return (
    <FinanceGatedView
      code="CR-028"
      title="Payouts"
      description="Payout destination eligibility and disbursement records."
      activeTab="payouts"
    />
  );
}
