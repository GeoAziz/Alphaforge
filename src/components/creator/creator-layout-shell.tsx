'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Command,
  CreditCard,
  DollarSign,
  FileText,
  GitBranch,
  HeartPulse,
  HelpCircle,
  Home,
  Info,
  Layers,
  ListChecks,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  PlayCircle,
  Plus,
  Scale,
  Search,
  Shield,
  ShieldCheck,
  Sliders,
  Upload,
  User,
  X,
} from 'lucide-react';
import { useCreatorContext } from './creator-context';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  screenTag: string;
  gated?: boolean;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Overview', href: '/creator', icon: Home, screenTag: 'CR-001' },
      { id: 'notifications', label: 'Notifications', href: '/creator/notifications', icon: Bell, screenTag: 'CR-002' },
    ],
  },
  {
    title: 'Strategy Studio',
    items: [
      { id: 'strategies', label: 'My Strategies', href: '/creator/strategies', icon: Layers, screenTag: 'CR-003' },
      { id: 'strategies/new', label: 'Create Strategy', href: '/creator/strategies/new', icon: Plus, screenTag: 'CR-004' },
      { id: 'versions', label: 'Strategy Versions', href: '/creator/versions', icon: GitBranch, screenTag: 'CR-008' },
      { id: 'backtesting', label: 'Backtesting', href: '/creator/backtesting', icon: Activity, screenTag: 'CR-010' },
      { id: 'compare', label: 'Backtest Comparison', href: '/creator/compare', icon: Columns2, screenTag: 'CR-012' },
    ],
  },
  {
    title: 'Validation',
    items: [
      { id: 'paper-trading', label: 'Paper Trading', href: '/creator/paper-trading', icon: PlayCircle, screenTag: 'CR-013' },
      { id: 'analytics', label: 'Performance Analytics', href: '/creator/analytics', icon: BarChart3, screenTag: 'CR-015' },
      { id: 'validation', label: 'Validation Requirements', href: '/creator/validation', icon: CheckSquare, screenTag: 'CR-016' },
    ],
  },
  {
    title: 'Marketplace',
    items: [
      { id: 'verification', label: 'Verification Pipeline', href: '/creator/verification', icon: ShieldCheck, screenTag: 'CR-017' },
      { id: 'publishing', label: 'Publishing Checklist', href: '/creator/publishing', icon: Upload, screenTag: 'CR-018' },
      { id: 'listings', label: 'My Listings', href: '/creator/listings', icon: ListChecks, screenTag: 'CR-020' },
      { id: 'health', label: 'Listing Health', href: '/creator/health', icon: HeartPulse, screenTag: 'CR-022' },
      { id: 'reviews', label: 'Review Feedback', href: '/creator/reviews', icon: MessageSquare, screenTag: 'CR-023' },
      { id: 'appeals', label: 'Appeals', href: '/creator/appeals', icon: Scale, screenTag: 'CR-025' },
    ],
  },
  {
    title: 'Finance',
    items: [
      { id: 'finance', label: 'Earnings Overview', href: '/creator/finance', icon: DollarSign, screenTag: 'CR-026', gated: true },
      { id: 'ledger', label: 'Revenue Ledger', href: '/creator/finance/ledger', icon: BookOpen, screenTag: 'CR-027', gated: true },
      { id: 'payouts', label: 'Payouts', href: '/creator/finance/payouts', icon: CreditCard, screenTag: 'CR-028', gated: true },
      { id: 'statements', label: 'Statements & Tax', href: '/creator/finance/statements', icon: FileText, screenTag: 'CR-029', gated: true },
    ],
  },
  {
    title: 'Account',
    items: [
      { id: 'profile', label: 'Creator Profile', href: '/creator/profile', icon: User, screenTag: 'CR-030' },
      { id: 'security', label: 'Security', href: '/creator/security', icon: Lock, screenTag: 'CR-031' },
      { id: 'preferences', label: 'Preferences', href: '/creator/settings', icon: Sliders, screenTag: 'CR-032' },
    ],
  },
];

const MOBILE_TABS = [
  { key: 'dashboard', label: 'Home', href: '/creator', icon: Home },
  { key: 'strategies', label: 'Strategies', href: '/creator/strategies', icon: Layers },
  { key: 'research', label: 'Research', href: '/creator/backtesting', icon: Activity },
  { key: 'market', label: 'Market', href: '/creator/listings', icon: ListChecks },
  { key: 'profile', label: 'Profile', href: '/creator/profile', icon: User },
];

const ROUTE_LABELS: Record<string, string> = {
  creator: 'Creator Studio',
  notifications: 'Notifications',
  strategies: 'My Strategies',
  new: 'Create Strategy',
  versions: 'Strategy Versions',
  backtesting: 'Backtesting',
  compare: 'Backtest Comparison',
  'paper-trading': 'Paper Trading',
  analytics: 'Performance Analytics',
  validation: 'Validation Requirements',
  verification: 'Verification Pipeline',
  publishing: 'Publishing Checklist',
  submissions: 'Verification',
  listings: 'My Listings',
  health: 'Listing Health',
  reviews: 'Review Feedback',
  appeals: 'Appeals',
  finance: 'Finance',
  ledger: 'Revenue Ledger',
  payouts: 'Payouts',
  statements: 'Statements & Tax',
  profile: 'Creator Profile',
  security: 'Security',
  settings: 'Preferences',
};

export function CreatorLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    profile,
    strategies,
    notifications,
    unreadCount,
    error,
    screenCodes,
    theme,
    toasts,
    dismissToast,
    showToast,
    markAllNotificationsRead,
  } = useCreatorContext();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [headerPanel, setHeaderPanel] = useState<'notifications' | 'profile' | null>(null);
  const [query, setQuery] = useState('');
  const [paletteIdx, setPaletteIdx] = useState(0);

  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        setHeaderPanel(null);
      } else if (e.key === 'Escape') {
        setPaletteOpen(false);
        setHelpOpen(false);
        setHeaderPanel(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setHeaderPanel(null);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const isActive = (href: string) => {
    if (href === '/creator') return pathname === '/creator';
    if (href === '/creator/strategies') {
      return pathname === '/creator/strategies' || (pathname.startsWith('/creator/strategies/') && pathname !== '/creator/strategies/new');
    }
    if (href === '/creator/finance') return pathname === '/creator/finance';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const breadcrumbs = useMemo(() => {
    if (pathname === '/creator') {
      return [{ label: 'Overview', href: '/creator' }];
    }
    const parts = pathname.replace(/^\/creator\/?/, '').split('/').filter(Boolean);
    const crumbs: { label: string; href: string }[] = [{ label: 'Creator Studio', href: '/creator' }];
    let acc = '/creator';
    parts.forEach((part) => {
      acc += `/${part}`;
      const matchedStrategy = strategies.find((s) => s.id === part);
      const label = matchedStrategy ? matchedStrategy.name : (ROUTE_LABELS[part] ?? part);
      crumbs.push({ label, href: acc });
    });
    return crumbs;
  }, [pathname, strategies]);

  const paletteResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navItems = NAV_GROUPS.flatMap((g) =>
      g.items.map((item) => ({
        id: item.href,
        group: g.title,
        title: item.label,
        subtitle: item.screenTag,
        href: item.href,
        icon: item.icon,
      }))
    );
    const stratItems = strategies.map((s) => ({
      id: s.id,
      group: 'Strategies',
      title: s.name,
      subtitle: `${s.type} · ${s.current_version} · Sharpe ${s.sharpe.toFixed(2)}`,
      href: `/creator/strategies/${s.id}`,
      icon: Layers,
    }));
    const all = [...stratItems, ...navItems];
    if (!q) return all.slice(0, 10);
    return all
      .filter((x) => x.title.toLowerCase().includes(q) || x.subtitle.toLowerCase().includes(q) || x.group.toLowerCase().includes(q))
      .slice(0, 12);
  }, [query, strategies]);

  useEffect(() => {
    setPaletteIdx(0);
  }, [query, paletteOpen]);

  const handlePaletteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPaletteIdx((prev) => Math.min(paletteResults.length - 1, prev + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPaletteIdx((prev) => Math.max(0, prev - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = paletteResults[paletteIdx];
      if (chosen) {
        setPaletteOpen(false);
        setQuery('');
        router.push(chosen.href);
      }
    }
  };

  const handleSignOut = async () => {
    await fetch('/api/auth/session', { method: 'DELETE' }).catch(() => null);
    router.push('/login');
  };

  const mobileActiveTab = useMemo(() => {
    if (
      pathname.startsWith('/creator/backtesting') ||
      pathname.startsWith('/creator/compare') ||
      pathname.startsWith('/creator/paper-trading') ||
      pathname.startsWith('/creator/analytics') ||
      pathname.startsWith('/creator/validation') ||
      pathname.startsWith('/creator/verification')
    ) {
      return 'research';
    }
    if (
      pathname.startsWith('/creator/listings') ||
      pathname.startsWith('/creator/health') ||
      pathname.startsWith('/creator/publishing') ||
      pathname.startsWith('/creator/appeals') ||
      pathname.startsWith('/creator/reviews')
    ) {
      return 'market';
    }
    if (
      pathname.startsWith('/creator/profile') ||
      pathname.startsWith('/creator/security') ||
      pathname.startsWith('/creator/settings')
    ) {
      return 'profile';
    }
    if (pathname.startsWith('/creator/strategies') || pathname.startsWith('/creator/versions')) {
      return 'strategies';
    }
    return 'dashboard';
  }, [pathname]);

  const initials = profile?.short_name?.slice(0, 2).toUpperCase() ?? 'CR';

  const renderSidebarInner = (isMobileDrawer = false) => (
    <div className="flex h-full flex-col bg-[#0E1626] text-slate-200 border-r border-slate-400/15">
      {/* Brand */}
      <div className={`flex h-[68px] shrink-0 items-center ${collapsed && !isMobileDrawer ? 'justify-center px-0' : 'gap-2.5 px-4'} border-b border-slate-400/10`}>
        <Link href="/creator" className="flex items-center gap-2.5 min-w-0" onClick={() => setMobileOpen(false)}>
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-gradient-to-br from-cyan-400 to-cyan-600 text-[#04141a] shadow-[0_0_20px_rgba(6,182,212,0.35)]">
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 4 20h4l4-9 4 9h4z" />
            </svg>
          </div>
          {(!collapsed || isMobileDrawer) && (
            <div className="flex flex-col leading-tight truncate">
              <span className="text-[15px] font-bold tracking-tight text-slate-50">AlphaForge</span>
              <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                Creator Studio
              </span>
            </div>
          )}
        </Link>
        {!isMobileDrawer && !collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-400/10 hover:text-slate-100"
            aria-label="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
        {!isMobileDrawer && collapsed && (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="absolute -right-3 top-6 z-30 hidden lg:flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 bg-[#0E1626] text-slate-400 hover:text-cyan-400 shadow"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
        {isMobileDrawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-400/10 hover:text-slate-100"
            aria-label="Close navigation drawer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Mobile Drawer Utilities (shown on < sm instead of section nav, matching creator-experience.html @media(max-width:640px)) */}
      {isMobileDrawer && (
        <nav className="sm:hidden flex-1 overflow-y-auto px-2.5 py-2.5 space-y-0.5" aria-label="Account and utility navigation">
          <button
            type="button"
            onClick={() => { setMobileOpen(false); router.push('/creator/profile'); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <User className="h-4 w-4 text-slate-400" />
            <span className="truncate">{profile?.name ?? 'Creator'} — Profile</span>
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); router.push('/creator/notifications'); }}
            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <span className="flex items-center gap-2.5">
              <Bell className="h-4 w-4 text-slate-400" />
              <span>Notifications</span>
            </span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); setPaletteOpen(true); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <Search className="h-4 w-4 text-slate-400" />
            <span>Search &amp; Command Palette</span>
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); setHelpOpen(true); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <HelpCircle className="h-4 w-4 text-slate-400" />
            <span>Help &amp; Documentation</span>
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); router.push('/creator/security'); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <Lock className="h-4 w-4 text-slate-400" />
            <span>Security</span>
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); router.push('/creator/settings'); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-300 hover:bg-slate-400/10"
          >
            <Sliders className="h-4 w-4 text-slate-400" />
            <span>Preferences</span>
          </button>
          <button
            type="button"
            onClick={() => { setMobileOpen(false); void handleSignOut(); }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-rose-300 hover:bg-slate-400/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </nav>
      )}

      {/* Main 6-Group Navigation */}
      <nav className={`${isMobileDrawer ? 'hidden sm:block' : ''} flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3 space-y-3.5`} aria-label="Sections">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            {(!collapsed || isMobileDrawer) && (
              <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-slate-500">
                {group.title}
              </div>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                const isCollapsedDesktop = collapsed && !isMobileDrawer;
                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={isCollapsedDesktop ? `${item.label} (${item.screenTag})` : undefined}
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex items-center ${
                        isCollapsedDesktop ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2'
                      } rounded-[9px] text-[13.5px] font-medium transition-colors ${
                        active
                          ? 'bg-cyan-500/12 text-cyan-400 before:absolute before:left-[-10px] before:top-1/2 before:-translate-y-1/2 before:h-[18px] before:w-[3px] before:rounded-r before:bg-cyan-400 before:shadow-[0_0_10px_#06B6D4]'
                          : 'text-slate-400 hover:bg-slate-400/[0.07] hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-[17px] w-[17px] shrink-0" />
                      {!isCollapsedDesktop && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {item.id === 'notifications' && unreadCount > 0 && (
                            <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10.5px] font-bold leading-none text-white">
                              {unreadCount}
                            </span>
                          )}
                          {item.gated && (
                            <span title="Policy pending" aria-label="Policy pending" className="text-slate-500">
                              <Lock className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer: Creator Chip */}
      <div className="shrink-0 border-t border-slate-400/15 p-3">
        <Link
          href="/creator/profile"
          onClick={() => setMobileOpen(false)}
          className={`flex items-center ${collapsed && !isMobileDrawer ? 'justify-center p-1.5' : 'gap-2.5 p-2'} rounded-[10px] transition hover:bg-slate-400/[0.07]`}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-400/25 bg-gradient-to-br from-slate-700 to-slate-800 text-xs font-bold text-slate-200">
            {initials}
          </div>
          {(!collapsed || isMobileDrawer) && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="truncate text-[12.5px] font-semibold text-slate-100">
                {profile?.name ?? 'Creator'}
              </div>
              <div className="flex items-center gap-1 text-[10.5px] font-medium text-cyan-400">
                <span>✓ {profile?.tier ?? 'Verified Creator'}</span>
              </div>
            </div>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <div
      data-theme={theme}
      data-screencodes={screenCodes ? 'on' : 'off'}
      className="min-h-screen bg-[#0B1220] text-slate-50 flex bg-[radial-gradient(1200px_600px_at_80%_-10%,rgba(6,182,212,0.08),transparent_60%),radial-gradient(900px_500px_at_0%_110%,rgba(6,182,212,0.05),transparent_60%)]"
    >
      {/* Desktop Sidebar */}
      <aside className={`hidden lg:block ${collapsed ? 'w-[68px]' : 'w-[248px]'} shrink-0 sticky top-0 h-screen transition-all duration-150 relative z-20`}>
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-[264px] h-full">{renderSidebarInner(true)}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Header */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-3 border-b border-slate-400/15 bg-[#0B1220]/82 px-5 backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden rounded-[9px] p-2 text-slate-400 hover:bg-slate-400/10 hover:text-slate-100"
            aria-label="Open menu"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          {/* Breadcrumbs */}
          <nav className="flex items-center gap-1.5 text-[13px] text-slate-400 min-w-0 overflow-hidden" aria-label="Breadcrumb">
            {breadcrumbs.map((c, idx) => {
              const last = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={c.href}>
                  {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-500 shrink-0" />}
                  {last ? (
                    <span className="truncate font-semibold text-slate-50">{c.label}</span>
                  ) : (
                    <Link href={c.href} className="truncate hover:text-slate-100 transition-colors">
                      {c.label}
                    </Link>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          <div className="flex-1" />

          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => { setPaletteOpen(true); setHeaderPanel(null); }}
            className="hidden sm:flex items-center gap-2.5 rounded-[9px] border border-slate-400/15 bg-[#1E293B]/50 px-3 py-2 text-[13px] text-slate-400 min-w-[240px] hover:border-slate-400/30 hover:bg-[#1E293B]/80 hover:text-slate-300 transition"
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 text-left">Search or jump to…</span>
            <kbd className="rounded-[5px] border border-slate-400/15 bg-slate-400/12 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-400">
              ⌘K
            </kbd>
          </button>

          {/* Command Icon Button */}
          <button
            type="button"
            onClick={() => { setPaletteOpen(true); setHeaderPanel(null); }}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-slate-400 hover:bg-slate-400/10 hover:text-slate-100 transition"
            aria-label="Command palette"
          >
            <Command className="h-[18px] w-[18px]" />
          </button>

          {/* Notifications Bell + Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setHeaderPanel((prev) => (prev === 'notifications' ? null : 'notifications'))}
              className={`relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] transition ${
                headerPanel === 'notifications'
                  ? 'bg-slate-400/15 text-slate-100'
                  : 'text-slate-400 hover:bg-slate-400/10 hover:text-slate-100'
              }`}
              aria-label="Notifications"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute right-[7px] top-[7px] h-[7px] w-[7px] rounded-full border-[1.5px] border-[#0B1220] bg-red-500 shadow-[0_0_8px_#EF4444]" />
              )}
            </button>

            {headerPanel === 'notifications' && (
              <div
                role="region"
                aria-label="Notifications panel"
                className="absolute right-0 mt-2 w-[340px] rounded-[14px] border border-slate-400/20 bg-[#1E293B] shadow-2xl overflow-hidden z-50"
              >
                <div className="flex items-center justify-between border-b border-slate-400/15 px-4 py-3">
                  <div className="flex items-center gap-2 text-[13px] font-semibold text-slate-100">
                    <span>Notifications</span>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 text-[10.5px] font-semibold text-cyan-400">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllNotificationsRead()}
                      className="text-[11.5px] font-medium text-cyan-400 hover:text-cyan-300"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-400/10">
                  {notifications.slice(0, 5).length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">No notifications</div>
                  ) : (
                    notifications.slice(0, 5).map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setHeaderPanel(null);
                          router.push('/creator/notifications');
                        }}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-400/[0.07] ${
                          !n.read ? 'bg-cyan-500/[0.04]' : ''
                        }`}
                      >
                        <Bell className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-medium text-slate-100 leading-snug">{n.title}</div>
                          <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">{n.detail}</div>
                        </div>
                        {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />}
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-slate-400/15 p-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHeaderPanel(null);
                      router.push('/creator/notifications');
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-400/10"
                  >
                    <span>View all notifications</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Help Button */}
          <button
            type="button"
            onClick={() => { setHelpOpen(true); setHeaderPanel(null); }}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-slate-400 hover:bg-slate-400/10 hover:text-slate-100 transition"
            aria-label="Help"
          >
            <HelpCircle className="h-[18px] w-[18px]" />
          </button>

          {/* Profile Menu + Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setHeaderPanel((prev) => (prev === 'profile' ? null : 'profile'))}
              className={`flex items-center gap-1.5 rounded-[9px] p-1 pr-1.5 transition ${
                headerPanel === 'profile' ? 'bg-slate-400/15' : 'hover:bg-slate-400/10'
              }`}
              aria-label="Profile menu"
            >
              <div className="flex h-[30px] w-[30px] items-center justify-center rounded-full border border-slate-400/25 bg-gradient-to-br from-slate-700 to-slate-800 text-[11px] font-bold text-slate-200">
                {initials}
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {headerPanel === 'profile' && (
              <div
                role="menu"
                aria-label="Profile options"
                className="absolute right-0 mt-2 w-[250px] rounded-[14px] border border-slate-400/20 bg-[#1E293B] shadow-2xl overflow-hidden z-50"
              >
                <div className="flex items-center gap-2.5 border-b border-slate-400/15 px-4 py-3.5">
                  <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-slate-400/25 bg-slate-800 text-[11px] font-bold text-slate-200">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-slate-100">{profile?.name ?? 'Creator'}</div>
                    <div className="text-[11.5px] text-cyan-400">✓ {profile?.tier ?? 'Verified Creator'}</div>
                  </div>
                </div>
                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); router.push('/creator/profile'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-slate-200 hover:bg-slate-400/10"
                  >
                    <User className="h-4 w-4 text-cyan-400" />
                    <span>Creator Profile (CR-030)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); router.push('/creator/security'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-slate-200 hover:bg-slate-400/10"
                  >
                    <Shield className="h-4 w-4 text-cyan-400" />
                    <span>Security &amp; 2FA (CR-031)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); router.push('/creator/settings'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-slate-200 hover:bg-slate-400/10"
                  >
                    <Sliders className="h-4 w-4 text-cyan-400" />
                    <span>Preferences (CR-032)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); router.push('/creator/finance'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-slate-200 hover:bg-slate-400/10"
                  >
                    <DollarSign className="h-4 w-4 text-amber-400" />
                    <span>Earnings &amp; Ledger</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); router.push('/overview'); }}
                    className="flex w-full items-center gap-2.5 px-4 py-2 text-left text-[13px] text-slate-200 hover:bg-slate-400/10"
                  >
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <span>Subscriber Terminal</span>
                  </button>
                </div>
                <div className="border-t border-slate-400/15 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => { setHeaderPanel(null); void handleSignOut(); }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        {error && (
          <div className="mx-5 mt-4 rounded-[10px] border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            Backend connection notice: {error}
          </div>
        )}

        <main className="flex-1 px-5 py-6 sm:px-8 sm:py-7 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden grid grid-cols-5 border-t border-slate-400/15 bg-[#0E1626]/95 backdrop-blur"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = mobileActiveTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={`flex flex-col items-center justify-center py-2 text-[10.5px] font-medium transition ${
                active ? 'text-cyan-400 bg-cyan-500/10' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Command Palette Modal */}
      {paletteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-[540px] rounded-[14px] border border-slate-400/25 bg-[#1E293B] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 border-b border-slate-400/15 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handlePaletteKeyDown}
                placeholder="Search strategies, backtests, sessions, listings…"
                className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              <kbd className="rounded border border-slate-400/20 bg-slate-800 px-1.5 py-0.5 font-mono text-[10.5px] text-slate-400">
                esc
              </kbd>
            </div>
            <div className="max-h-80 overflow-y-auto p-1.5">
              {paletteResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No results. Try a different search.</div>
              ) : (
                paletteResults.map((item, idx) => {
                  const Icon = item.icon;
                  const selected = idx === paletteIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setPaletteIdx(idx)}
                      onClick={() => {
                        setPaletteOpen(false);
                        setQuery('');
                        router.push(item.href);
                      }}
                      className={`flex w-full items-center gap-3 rounded-[9px] px-3 py-2 text-left transition ${
                        selected ? 'bg-cyan-500/15 text-slate-100' : 'text-slate-300 hover:bg-slate-400/10'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          selected ? 'bg-cyan-500/20 text-cyan-400' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium">{item.title}</div>
                        <div className="truncate text-[11px] text-slate-400">
                          {item.group} · {item.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
            <div className="flex items-center gap-4 border-t border-slate-400/15 bg-[#0E1626]/60 px-4 py-2 text-[11px] text-slate-400">
              <span><kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px]">↑↓</kbd> navigate</span>
              <span><kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px]">↵</kbd> open</span>
              <span><kbd className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px]">esc</kbd> close</span>
            </div>
          </div>
        </div>
      )}

      {/* Help & Documentation Modal */}
      {helpOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[14px] border border-slate-400/25 bg-[#1E293B] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-50">Creator Studio Guide</h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-400/10 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Build quantitative strategies in <strong>My Strategies</strong>, run out-of-sample tests in{' '}
              <strong>Backtesting</strong>, validate live signals in <strong>Paper Trading</strong>, and submit
              to the Independent Review Board in <strong>Verification Pipeline</strong> before publishing to the Marketplace.
            </p>
            <div className="rounded-lg border border-slate-400/15 bg-[#0E1626] p-3.5 text-xs space-y-1.5">
              <div className="font-semibold text-cyan-400">Keyboard Shortcuts</div>
              <div className="flex justify-between text-slate-300">
                <span>Command Palette</span>
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10.5px]">⌘K / Ctrl+K</kbd>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Close Modals / Menus</span>
                <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10.5px]">Esc</kbd>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setHelpOpen(false);
                  showToast('Creator Studio documentation ready', 'info');
                }}
                className="rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-[#04141a] hover:bg-cyan-400"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none" aria-live="polite">
        {toasts.map((t) => {
          const icon =
            t.kind === 'error' ? <X className="h-4 w-4 text-rose-400" /> :
            t.kind === 'warn' ? <AlertTriangle className="h-4 w-4 text-amber-400" /> :
            t.kind === 'info' ? <Info className="h-4 w-4 text-cyan-400" /> :
            <Check className="h-4 w-4 text-emerald-400" />;
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex items-center gap-2.5 rounded-[10px] border border-slate-400/20 bg-[#1E293B] px-3.5 py-2.5 text-xs font-medium text-slate-100 shadow-xl"
            >
              {icon}
              <span>{t.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="ml-2 text-slate-400 hover:text-slate-200"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
