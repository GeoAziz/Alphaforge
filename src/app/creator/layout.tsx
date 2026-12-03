import React from 'react';
import { CreatorProvider } from '@/components/creator/creator-context';
import { CreatorLayoutShell } from '@/components/creator/creator-layout-shell';

export default function CreatorLayout({ children }: { children: React.ReactNode }) {
  return (
    <CreatorProvider>
      <CreatorLayoutShell>{children}</CreatorLayoutShell>
    </CreatorProvider>
  );
}
