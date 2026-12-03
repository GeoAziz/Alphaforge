import React from 'react';
import { ReviewerProvider } from '@/components/reviewer/reviewer-context';
import { ReviewerLayoutShell } from '@/components/reviewer/reviewer-layout-shell';

export default function ReviewerLayout({ children }: { children: React.ReactNode }) {
  return (
    <ReviewerProvider>
      <ReviewerLayoutShell>{children}</ReviewerLayoutShell>
    </ReviewerProvider>
  );
}
