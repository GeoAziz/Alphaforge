'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { AccountContextSelector } from '@/components/subscriber/account-context-selector';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';
import {
  ParticipationModelBadge,
  ProtectionBadge,
  RestrictionBadge,
} from '@/components/subscriber/status-badges';
import { MOCK_SUBSCRIPTIONS } from '@/lib/subscriber/mock-data';

export default function StrategiesPage() {
  const { activeAccount } = useSubscriberContext();
  const subscriptions = MOCK_SUBSCRIPTIONS.filter(
    (subscription) => subscription.accountId === activeAccount.id
  );
  const formatMoney = (value: number) =>
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: activeAccount.currency,
    }).format(value);

  return (
    <div className="space-y-6 p-4 pb-24 text-slate-200 sm:p-6 md:p-8">
      <DemoDataNotice />

      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-tight text-slate-100">
            My Strategies
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Review the strategy subscriptions associated with the selected account. This preview
            does not submit subscription or trading requests.
          </p>
        </div>
        <AccountContextSelector />
      </header>

      <section aria-labelledby="subscriptions-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="subscriptions-heading" className="text-sm font-bold uppercase tracking-wider">
              Subscriptions
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {subscriptions.length} illustrative {subscriptions.length === 1 ? 'example' : 'examples'}
            </p>
          </div>
          <span className="rounded-md border border-slate-700 px-3 py-2 text-xs text-slate-400">
            Account selection is display context only
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-[#111C2E] px-5 py-12 text-center">
            <h3 className="text-sm font-semibold text-slate-200">
              No preview examples for this account
            </h3>
            <p className="mt-2 text-xs text-slate-400">
              This does not indicate whether a live account has subscriptions.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {subscriptions.map((subscription) => (
              <li key={subscription.id}>
                <Link
                  href={`/strategies/${subscription.id}`}
                  className="block rounded-xl border border-slate-800 bg-[#111C2E] p-5 transition-colors hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-slate-100">{subscription.strategyName}</h3>
                      <p className="mt-1 text-xs text-slate-400">{subscription.provider}</p>
                    </div>
                    <span className="rounded-full border border-slate-700 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-300">
                      {subscription.lifecycle.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <ParticipationModelBadge model={subscription.custodyModel} />
                    <RestrictionBadge restriction={subscription.restriction} />
                    <ProtectionBadge state={subscription.protectionState} />
                  </div>

                  <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-800 pt-4 text-xs">
                    <div>
                      <dt className="text-slate-400">Illustrative subscriber return</dt>
                      <dd className="mt-1 font-semibold text-slate-200">
                        {subscription.subscriberReturnPct >= 0 ? '+' : ''}
                        {subscription.subscriberReturnPct.toFixed(2)}%
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-400">Illustrative allocation</dt>
                      <dd className="mt-1 font-semibold text-slate-200">
                        {formatMoney(subscription.allocatedCapital)}
                      </dd>
                    </div>
                  </dl>

                  <span className="mt-5 inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
                    View preview details <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-slate-500">
        Pause, resume, allocation, subscription, and termination actions are unavailable in this
        non-operational preview.
      </p>
    </div>
  );
}
