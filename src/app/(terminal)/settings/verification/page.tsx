'use client';

import { AlertCircle, ShieldCheck } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { Button } from '@/components/ui/button';

export default function VerificationPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6 pb-24 text-slate-200 md:p-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-black uppercase text-slate-100">Account Verification</h1>
        <p className="text-sm text-slate-400">
          Verification requirements and status are not available from an authoritative service in this preview.
        </p>
      </header>

      <DemoDataNotice />

      <section className="space-y-4 rounded-xl border border-slate-800 bg-[#111C2E] p-5" aria-labelledby="verification-status-heading">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" aria-hidden="true" />
          <div className="space-y-1">
            <h2 id="verification-status-heading" className="text-sm font-bold uppercase text-slate-100">
              Status unavailable
            </h2>
            <p className="text-sm text-slate-400">
              No identity documents, review results, or personal verification records were loaded.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-100" role="status">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Verification submissions, appeals, and document uploads are disabled until identity, retention, and review contracts are implemented.
          </span>
        </div>

        <Button type="button" disabled variant="outline" className="font-bold uppercase">
          Verification unavailable in preview
        </Button>
      </section>
    </div>
  );
}
