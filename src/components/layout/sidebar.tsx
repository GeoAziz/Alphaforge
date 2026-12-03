"use client";

import { useEffect } from "react";
import {
  ChevronLeft, ChevronRight, MessageSquare, Settings
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  isSubscriberNavigationItemActive,
  SUBSCRIBER_ROUTES,
} from "@/lib/subscriber/route-metadata";
import { 
  Sidebar, 
  SidebarContent, 
  SidebarFooter, 
  SidebarGroup, 
  SidebarGroupContent, 
  SidebarGroupLabel, 
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Signals", href: "/signals", icon: Zap },
  { name: "External Signals", href: "/external-signals", icon: Share2 },
  { name: "Market Intel", href: "/market-intelligence", icon: BarChart3 },
  { name: "Portfolio", href: "/portfolio", icon: Wallet },
  { name: "Strategies", href: "/strategies", icon: Target },
  { name: "Backtesting", href: "/backtesting", icon: FlaskConical },
  { name: "Marketplace", href: "/marketplace", icon: Store },
  { name: "Analytics", href: "/analytics", icon: TrendingUp },
  { name: "Academy", href: "/academy", icon: GraduationCap },
  { name: "Tournaments", href: "/tournaments", icon: Trophy },
  { name: "Community", href: "/community", icon: Users },
];

const advancedItems = [
  { name: "Proof Center", href: "/proofs", icon: ShieldCheck },
  { name: "Creator Portal", href: "/creator/verification", icon: UserCircle },
];

interface AppSidebarProps {
  onOpenChat?: () => void;
}

export function AppSidebar({ onOpenChat }: AppSidebarProps) {
  const pathname = usePathname();
  const { toggleSidebar, state, setOpen } = useSidebar();
  const isCollapsed = state === "collapsed";

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && window.innerWidth < 1280) {
        setOpen(false);
      } else if (window.innerWidth >= 1280) {
        setOpen(true);
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize(); 
    return () => window.removeEventListener('resize', handleResize);
  }, [setOpen]);

  return (
    <Sidebar collapsible="icon" className="hidden lg:flex border-r border-border-subtle bg-surface z-50">
      <SidebarHeader className="p-4 flex flex-row items-center justify-between">
        <div className={cn("flex items-center gap-3", isCollapsed && "justify-center w-full")}>
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center font-bold text-primary-foreground shadow-[0_0_15px_rgba(96,165,250,0.4)] shrink-0">
            AF
          </div>
          {!isCollapsed && <span className="font-black text-lg tracking-tighter uppercase text-text-primary">AlphaForge</span>}
        </div>
      </SidebarHeader>

      <SidebarContent className="scrollbar-hide" role="navigation" aria-label="Main Navigation">
        {desktopGroups.map((group) => {
          const routes = visibleDesktopRoutes.filter((route) => route.navGroup === group);
          if (routes.length === 0) return null;

          return (
            <SidebarGroup key={group}>
              {!isCollapsed && (
                <SidebarGroupLabel className="text-[9px] font-black uppercase px-4 py-4 text-text-muted tracking-widest">
                  {group}
                </SidebarGroupLabel>
              )}
              <SidebarMenu>
                {routes.map((route) => {
                  const isActive = isSubscriberNavigationItemActive(route, pathname);
                  return (
                    <SidebarMenuItem key={route.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={route.title}
                        className={cn(
                          "transition-all duration-200 h-10 px-3",
                          isActive
                            ? "text-primary bg-primary/10 border-r-2 border-primary rounded-none"
                            : "text-text-secondary hover:bg-elevated"
                        )}
                      >
                        <Link href={route.canonicalPath}>
                          <route.icon className={cn("w-5 h-5", isActive && "text-primary")} />
                          <span className="font-bold uppercase text-[10px] tracking-widest">{route.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroup>
          );
        })}
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-4">
        {onOpenChat && (
          <Button 
            onClick={onOpenChat}
            variant="outline" 
            className={cn(
              "w-full h-10 border-primary/20 bg-primary/5 text-primary hover:bg-primary/10 transition-all rounded-xl gap-2 font-black uppercase text-[10px]",
              isCollapsed && "px-0 justify-center"
            )}
          >
            <MessageSquare size={16} />
            {!isCollapsed && <span>AlphaAI Chat</span>}
          </Button>
        )}

        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton 
              asChild 
              isActive={pathname === "/settings"}
              className="text-text-secondary h-10 px-3"
              tooltip="Settings"
            >
              <Link href="/settings">
                <Settings className="w-5 h-5" />
                <span className="font-bold uppercase text-[10px] tracking-widest">Settings</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <div className="space-y-1">
          {!isCollapsed && (
            <SidebarGroupLabel className="text-[9px] font-black uppercase px-4 py-2 text-text-muted tracking-widest">
              Account
            </SidebarGroupLabel>
          )}
          <SidebarMenu>
            {accountRoutes.filter((route) => route.id !== "settings").map((route) => {
              const isActive = isSubscriberNavigationItemActive(route, pathname);
              return (
                <SidebarMenuItem key={route.id}>
                  <SidebarMenuButton asChild isActive={isActive} tooltip={route.title}>
                    <Link href={route.canonicalPath}>
                      <route.icon className={cn("w-5 h-5", isActive && "text-primary")} />
                      <span className="font-bold uppercase text-[10px] tracking-widest">{route.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </div>
        
        <Button 
          variant="ghost" 
          size="icon" 
          onClick={toggleSidebar}
          className="w-full justify-center text-text-muted hover:text-text-primary hover:bg-elevated rounded-xl h-10"
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
