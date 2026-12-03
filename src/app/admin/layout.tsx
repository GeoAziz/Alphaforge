'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { useAuth } from '@/firebase';

const ADMIN_NAV = [
  { href: '/admin', label: 'Command Center' },
  { href: '/admin/users', label: 'Users & Access' },
  { href: '/admin/reviewers', label: 'Reviewer Governance' },
  { href: '/admin/marketplace', label: 'Marketplace Governance' },
  { href: '/admin/finance', label: 'Financial Oversight' },
  { href: '/admin/compliance', label: 'Risk & Compliance' },
  { href: '/admin/operations', label: 'Incidents & Operations' },
  { href: '/admin/audit', label: 'Audit & Accountability' },
  { href: '/admin/approvals', label: 'Class C Approvals' },
  { href: '/admin/search', label: 'Global Search' },
  { href: '/admin/settings', label: 'Settings' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const auth = useAuth();

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F8FAFC] flex">
      <aside className="w-64 bg-[#111C2E] border-r border-[#334155] hidden md:flex flex-col">
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#334155]">
          <span className="font-bold text-sm tracking-tight text-[#F8FAFC]">AlphaForge Admin</span>
          <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full bg-cyan-500/15 text-[#06B6D4] border border-cyan-500/30">
            V1
          </span>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {ADMIN_NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`block px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-cyan-500/15 text-[#06B6D4] border border-cyan-500/30'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/5'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-[#334155]">
          <button
            type="button"
            onClick={async () => {
              try {
                await signOut(auth);
              } catch (e) {
                console.error('Logout failed:', e);
              } finally {
                try {
                  await fetch('/api/auth/session', { method: 'DELETE' });
                } catch (e) {
                  console.error('Failed to clear server session cookie:', e);
                }
                window.location.href = '/login';
              }
            }}
            className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-[#94A3B8] hover:text-red-300 hover:bg-red-500/10 transition-colors"
          >
            Sign Out
          </button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-[#111C2E]/90 border-b border-[#334155] px-6 flex items-center justify-between">
          <div className="text-sm text-[#94A3B8]">
            Admin <span className="mx-1">/</span>
            <strong className="text-[#F8FAFC]">{pathname}</strong>
          </div>
          <Link
            href="/admin/approvals"
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#1E293B] border border-[#334155] hover:border-[#06B6D4]"
          >
            Class C Queue
          </Link>
        </header>
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
