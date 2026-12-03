'use client';

import { useEffect, useState } from 'react';
import { Search, Bell, User, Loader2, LogIn, ChevronDown, Activity } from "lucide-react";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { useUser } from "@/firebase";
import { useAuth } from "@/firebase";
import { signOut } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { usePathname, useRouter } from "next/navigation";
import { getSubscriberRouteMetadata } from "@/lib/subscriber/route-metadata";

export function Topbar() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const pageTitle = getSubscriberRouteMetadata(pathname)?.title ?? 'AlphaForge';

  // Handle logout
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      try {
        const response = await fetch('/api/auth/session', { method: 'DELETE' });
        if (!response.ok) {
          console.error('Failed to clear server session cookie');
        }
      } catch (error) {
        console.error('Failed to clear server session cookie:', error);
      }
      router.replace('/login');
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="h-14 border-b border-border-subtle bg-surface/80 backdrop-blur-xl flex items-center justify-between px-6 z-40 sticky top-0 shrink-0 select-none">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Activity size={14} className="text-primary animate-pulse" />
          <h2 className="text-xs font-black uppercase tracking-widest text-text-primary hidden sm:block whitespace-nowrap">
            {pageTitle}
          </h2>
        </div>
        <div className="h-4 w-px bg-border-subtle hidden sm:block" />
        <button 
          onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))}
          className="flex items-center gap-3 px-4 py-1.5 rounded-xl bg-elevated/40 border border-border-subtle text-text-muted hover:text-text-primary hover:border-primary/30 transition-all text-[10px] font-black uppercase tracking-widest group"
        >
          <Search size={14} className="group-hover:text-primary transition-colors" />
          <span className="hidden lg:inline">Search pages</span>
          <kbd className="hidden lg:inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-surface border border-border-subtle text-[9px] font-black shadow-inner">
            ⌘K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="relative p-2 text-text-secondary hover:text-text-primary transition-all rounded-xl hover:bg-elevated/50 group">
              <Bell size={18} className="group-hover:rotate-12 transition-transform" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 glass p-0 overflow-hidden shadow-2xl border-border-subtle mt-2">
            <DropdownMenuLabel className="p-4 text-[10px] font-black uppercase tracking-widest text-text-muted border-b border-border-subtle bg-elevated/20">
              Notifications
            </DropdownMenuLabel>
            <div className="max-h-80 overflow-y-auto scrollbar-hide">
                <div className="p-8 text-center space-y-2">
                  <Bell className="w-8 h-8 text-text-muted mx-auto" />
                  <div className="text-xs font-bold text-text-primary">Notifications are unavailable in this preview.</div>
                  <p className="text-[10px] text-text-muted">No account or operational events are being loaded.</p>
                </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="h-4 w-px bg-border-subtle" />

        {!user ? (
          // Mock mode: user is always connected, this block never renders
          <Button 
            disabled={isUserLoading}
            variant="outline" 
            size="sm" 
            className="h-9 border-primary/40 text-primary hover:bg-primary/10 px-5 font-black uppercase text-[10px] tracking-widest rounded-xl transition-all shadow-[0_0_15px_rgba(96,165,250,0.1)]"
          >
            {isUserLoading ? <Loader2 className="animate-spin" size={12} /> : <LogIn size={12} />}
            <span className="hidden sm:inline ml-2">Establish Sync</span>
          </Button>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-3 group px-2 py-1 rounded-xl hover:bg-elevated/50 transition-all border border-transparent hover:border-border-subtle">
                <Avatar className="w-8 h-8 border border-border-subtle shadow-inner">
                  <AvatarFallback className="bg-primary/20 text-primary text-[10px] font-black uppercase">
                    {user.email?.[0]?.toUpperCase() || 'AF'}
                  </AvatarFallback>
                </Avatar>
                <div className="hidden lg:flex flex-col items-start text-left">
                  <span className="text-[10px] font-black uppercase text-text-primary tracking-tight truncate w-24">{user.email?.split('@')[0]}</span>
                  <span className="text-[8px] font-bold uppercase text-text-muted">Account</span>
                </div>
                <ChevronDown size={14} className="text-text-muted group-hover:text-primary transition-colors" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 glass border-border-subtle mt-2 shadow-2xl p-1">
              <DropdownMenuLabel className="text-[10px] font-black uppercase text-text-muted px-3 py-2">Account</DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border-subtle" />
              <DropdownMenuItem asChild className="text-[11px] font-black uppercase cursor-pointer rounded-lg px-3 py-2.5 hover:bg-primary/10 focus:bg-primary/10 focus:text-primary group">
                <Link href="/account/profile">
                  <UserCircle size={14} className="mr-3 text-text-muted group-hover:text-primary" /> Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-[11px] font-black uppercase cursor-pointer rounded-lg px-3 py-2.5 hover:bg-primary/10 focus:bg-primary/10 focus:text-primary group">
                <Link href="/account/security">
                  <Shield size={14} className="mr-3 text-text-muted group-hover:text-primary" /> Security
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="text-[11px] font-black uppercase cursor-pointer rounded-lg px-3 py-2.5 hover:bg-primary/10 focus:bg-primary/10 focus:text-primary group">
                <Link href="/account/preferences">
                  <Settings size={14} className="mr-3 text-text-muted group-hover:text-primary" /> Preferences
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-border-subtle" />
              <DropdownMenuItem 
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="text-red focus:bg-red/10 focus:text-red text-[11px] font-black uppercase cursor-pointer rounded-lg px-3 py-2.5 disabled:opacity-50"
              >
                {isLoggingOut ? 'Signing out...' : 'Sign out'}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
