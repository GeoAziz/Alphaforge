'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  isSubscriberNavigationItemActive,
  SUBSCRIBER_ROUTES,
} from '@/lib/subscriber/route-metadata';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

const mobileNavItems = SUBSCRIBER_ROUTES.filter((route) => route.mobileVisibility === 'primary');
const overflowGroups = ['Workspace', 'Trading', 'Capital', 'Insights', 'Account', 'Other'] as const;

export function MobileNav() {
  const pathname = usePathname();
  const visibleOverflowRoutes = SUBSCRIBER_ROUTES.filter(
    (route) => route.mobileVisibility === 'more' && route.paletteVisibility !== 'hidden',
  );

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-surface/90 backdrop-blur-2xl border-t border-border-subtle px-6 flex items-center justify-between z-[60] pb-safe shadow-[0_-10px_40px_rgba(0,0,0,0.5)]">
      {mobileNavItems.map((item) => {
        const isActive = isSubscriberNavigationItemActive(item, pathname);
        return (
          <Link 
            key={item.id} 
            href={item.canonicalPath}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              "flex flex-col items-center gap-1.5 transition-all duration-300 relative px-2 touch-target",
              isActive ? "text-primary scale-110" : "text-text-muted hover:text-text-secondary"
            )}
          >
            {isActive && <div className="absolute -top-[18px] w-8 h-1 bg-primary rounded-full shadow-[0_0_15px_rgba(96,165,250,0.8)]" />}
            <item.icon size={20} className={cn(isActive && "drop-shadow-[0_0_8px_rgba(96,165,250,0.4)]")} />
            <span className="text-[9px] font-black uppercase tracking-tighter">{item.title === 'Overview' ? 'Home' : item.title}</span>
          </Link>
        );
      })}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex flex-col items-center gap-1.5 text-text-muted px-2 touch-target" aria-label="Open more pages">
            <Menu size={20} />
            <span className="text-[9px] font-black uppercase tracking-tighter">More</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" className="glass border-border-subtle mb-4 w-64 max-h-[70vh] overflow-y-auto p-1">
          {overflowGroups.map((group) => {
            const routes = visibleOverflowRoutes.filter((route) => route.navGroup === group);
            if (routes.length === 0) return null;
            return (
              <div key={group}>
                <DropdownMenuLabel className="px-3 py-2 text-[9px] font-black uppercase tracking-widest text-text-muted">
                  {group}
                </DropdownMenuLabel>
                {routes.map((route) => (
                  <DropdownMenuItem key={route.id} asChild className="rounded-lg p-3 focus:bg-primary/10 focus:text-primary min-h-[44px]">
                    <Link
                      href={route.canonicalPath}
                      className="flex items-center gap-3 w-full"
                      aria-current={isSubscriberNavigationItemActive(route, pathname) ? 'page' : undefined}
                    >
                      <route.icon size={16} aria-hidden="true" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{route.title}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator className="bg-border-subtle" />
              </div>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </nav>
  );
}
