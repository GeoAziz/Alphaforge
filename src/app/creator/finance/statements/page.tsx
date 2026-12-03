import React from 'react';
import { FinanceGatedView } from '@/components/creator/finance-gated-view';

export default function CreatorStatementsPage() {
  return (
    <FinanceGatedView
      code="CR-029"
      title="Statements & Tax Information"
      description="Jurisdiction-aware tax documents and monthly statements."
      activeTab="statements"
    />
  );
}
