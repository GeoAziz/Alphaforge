import React from 'react';
import { FinanceGatedView } from '@/components/creator/finance-gated-view';

export default function CreatorFinancePage() {
  return (
    <FinanceGatedView
      code="CR-026"
      title="Earnings Overview"
      description="Financial features remain gated until the commercial model is approved."
      activeTab="earnings"
    />
  );
}
