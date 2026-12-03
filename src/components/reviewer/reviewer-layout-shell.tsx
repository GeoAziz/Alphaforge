'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { useAuth } from '@/firebase';
import {
  LayoutDashboard,
  ListChecks,
  Scale,
  Activity,
  History,
  BookOpen,
  User,
  Settings,
  Bell,
  Menu,
  X,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useReviewer } from './reviewer-context';
import { reviewerApi } from '@/lib/reviewer-api';

const NAV_ITEMS = [
  { href: '/reviewer', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/reviewer/queue', label: 'Review Queue', icon: ListChecks },
  { href: '/reviewer/appeals', label: 'Appeals', icon: Scale },
  { href: '/reviewer/audits', label: 'Live Listing Audits', icon: Activity },
  { href: '/reviewer/history', label: 'Audit Log', icon: History },
  { href: '/reviewer/policies', label: 'Policies', icon: BookOpen },
  { href: '/reviewer/profile', label: 'Profile', icon: User },
  { href: '/reviewer/settings', label: 'Settings', icon: Settings },
];

export function ReviewerLayoutShell({ children }: { children: React.ReactNode }) {
  const auth = useAuth();
  const pathname = usePathname();
  const { overview, refresh } = useReviewer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const reviewer = overview?.reviewer;
  const unread = overview?.unread_notifications || 0;
  const notifs = overview?.notifications || [];

  const handleMarkRead = async () => {
    await reviewerApi.markNotificationsRead();
    await refresh();
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r border-slate-800 bg-[#0F1521]">
        <div className="h-14 px-4 flex items-center gap-2.5 border-b border-slate-800">
          <ShieldCheck className="w-5 h-5 text-cyan-400" />
          <div>
            <div className="text-sm font-semibold tracking-tight">AlphaForge IRB</div>
            <div className="text-[11px] text-slate-400">Reviewer Studio</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/reviewer' && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                  active ? 'bg-cyan-500/15 text-cyan-300 font-medium' : 'text-slate-300 hover:bg-slate-800/70'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
        {reviewer && (
          <div className="p-3 border-t border-slate-800 text-xs text-slate-400">
            <div className="font-medium text-slate-200">{reviewer.name}</div>
            <div>{reviewer.id} · {reviewer.role}</div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 max-w-[85vw] bg-[#0F1521] border-r border-slate-800 flex flex-col z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-semibold text-sm">Reviewer Studio</span>
              <button onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="p-1 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                const active = pathname === href || (href !== '/reviewer' && pathname.startsWith(href));
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm ${
                      active ? 'bg-cyan-500/15 text-cyan-300 font-medium' : 'text-slate-300 hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800">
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
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-slate-800 bg-[#0F1521]/90 backdrop-blur px-4 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 rounded-md hover:bg-slate-800 text-slate-300"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded">
              IRB GOVERNANCE WORKSPACE
            </span>
          </div>
          <div className="relative flex items-center gap-2">
            <button
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="Notifications"
              className="relative p-2 rounded-lg hover:bg-slate-800 text-slate-300"
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-cyan-500 text-[#0B0F17] text-[10px] font-bold flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-11 w-80 max-w-[90vw] rounded-xl border border-slate-800 bg-[#111827] shadow-xl z-40">
                <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold">Notifications</span>
                  <button onClick={handleMarkRead} className="text-xs text-cyan-400 hover:underline">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-800">
                  {notifs.length === 0 ? (
                    <div className="p-4 text-xs text-slate-400">No active notifications.</div>
                  ) : (
                    notifs.map((n: any) => (
                      <Link
                        key={n.id}
                        href={n.route || '/reviewer'}
                        onClick={() => setNotifOpen(false)}
                        className="block px-3.5 py-2.5 hover:bg-slate-800/60"
                      >
                        <div className="text-xs font-medium text-slate-100">{n.title}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{n.desc}</div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
