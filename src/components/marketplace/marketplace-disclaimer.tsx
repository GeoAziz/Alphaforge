import { AlertTriangle, CircleDollarSign, ShieldAlert } from 'lucide-react';

const notices = [
  {
    icon: ShieldAlert,
    title: 'Risk and evidence',
    detail: 'Strategy performance and verification evidence are illustrative and have not been independently confirmed.',
  },
  {
    icon: CircleDollarSign,
    title: 'Fees and capital',
    detail: 'Authoritative pricing, payment, reservation, and settlement terms are not available in this preview.',
  },
  {
    icon: AlertTriangle,
    title: 'No authorization',
    detail: 'Viewing this information does not accept terms, authorize payment, reserve capital, or create a subscription.',
  },
];

export function MarketplaceDisclaimer() {
  return (
    <section className="space-y-5 p-6 lg:p-8" aria-labelledby="marketplace-preview-title">
      <header className="space-y-2">
        <h2 id="marketplace-preview-title" className="text-xl font-black uppercase tracking-tight">
          Subscription preview
        </h2>
        <p className="text-sm text-text-secondary">
          The following items require approved product and financial contracts before subscription can be offered.
        </p>
      </header>

      <ul className="space-y-3">
        {notices.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="flex items-start gap-3 rounded-xl border border-border-subtle bg-elevated/20 p-4">
            <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
            <div className="space-y-1">
              <h3 className="text-xs font-bold uppercase text-text-primary">{title}</h3>
              <p className="text-xs leading-relaxed text-text-secondary">{detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
