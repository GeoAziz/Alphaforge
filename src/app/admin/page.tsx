import React from 'react';
import Link from 'next/link';

export default function AdminCommandCenterPage() {
  const cards = [
    { title: 'Users & Access', href: '/admin/users', desc: 'AD-003–AD-006 · Directory, roles, and session revocation' },
    { title: 'Reviewer Governance', href: '/admin/reviewers', desc: 'AD-007–AD-010 · Roster, assignments, and escalations' },
    { title: 'Marketplace Governance', href: '/admin/marketplace', desc: 'AD-011–AD-014 · Listings and Class C enforcement' },
    { title: 'Financial Oversight', href: '/admin/finance', desc: 'AD-015–AD-018 · Ledger, payouts, and reconciliation' },
    { title: 'Risk & Compliance', href: '/admin/compliance', desc: 'AD-019–AD-022 · KYC queue and risk controls' },
    { title: 'Incidents & Operations', href: '/admin/operations', desc: 'AD-023–AD-026 · Incidents and integration health' },
    { title: 'Audit & Accountability', href: '/admin/audit', desc: 'AD-027–AD-029 · Immutable audit log & integrity' },
    { title: 'Class C Approvals', href: '/admin/approvals', desc: 'Two-person approval queue (ADM-DEC-003)' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AD-001 · Admin Command Overview</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Unified platform governance, canonical RBAC, and Class C two-person approval workspace.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="p-4 rounded-xl bg-[#111C2E] border border-[#334155] hover:border-[#06B6D4] transition-colors"
          >
            <div className="font-semibold text-[#F8FAFC]">{c.title}</div>
            <div className="text-xs text-[#94A3B8] mt-1">{c.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
