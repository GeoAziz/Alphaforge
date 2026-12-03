import { Info } from 'lucide-react';

export function DemoDataNotice() {
  return (
    <aside
      aria-label="Demo data notice"
      className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-100"
    >
      <Info aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
      <div>
        <p className="text-xs font-bold uppercase tracking-wide">Preview only — data not verified</p>
        <p className="mt-1 text-xs text-amber-100/80">
          Figures and statuses are illustrative or unverified. They are not approved authoritative
          account, trading, or performance data.
        </p>
      </div>
    </aside>
  );
}
