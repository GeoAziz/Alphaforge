'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Command } from 'cmdk';
import { Search, Zap, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { SUBSCRIBER_ROUTES } from '@/lib/subscriber/route-metadata';

const paletteRoutes = SUBSCRIBER_ROUTES.filter((route) => route.paletteVisibility === 'visible');

/**
 * Command palette for approved Subscriber destinations.
 * Features ⌘K traversal, grouped nodes, and mobile bottom-sheet adaptation.
 */
export function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const onSelect = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={cn(
        "p-0 border-none bg-transparent shadow-none max-w-2xl overflow-hidden z-[100]",
        "fixed inset-x-0 bottom-0 sm:inset-auto sm:top-[20%] sm:left-[50%] sm:translate-x-[-50%] sm:translate-y-0",
        "flex flex-col sm:block h-[80vh] sm:h-auto rounded-t-3xl sm:rounded-none"
      )}>
        <Command className={cn(
          "glass flex-1 sm:flex-none sm:rounded-2xl overflow-hidden border border-white/10 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.8)]",
          "rounded-t-3xl sm:rounded-2xl",
          "animate-in fade-in slide-in-from-bottom-24 sm:slide-in-from-top-4 sm:zoom-in-95 duration-400 ease-out-custom"
        )}>
          <div className="flex items-center border-b border-border-subtle px-4 relative py-3 sm:py-0 gap-3">
            <Search className="w-5 h-5 text-text-muted shrink-0" />
            <Command.Input 
              placeholder="Search pages... (⌘K)" 
              className="flex h-16 w-full bg-transparent text-sm outline-none placeholder:text-text-muted font-black uppercase tracking-tighter text-text-primary"
            />
            <button onClick={() => setOpen(false)} className="sm:hidden p-2 text-text-muted">
              <X size={24} />
            </button>
          </div>
          
          <Command.List className="flex-1 overflow-y-auto p-4 scrollbar-hide max-h-[400px]">
            <Command.Empty className="py-20 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-elevated/50 mx-auto flex items-center justify-center text-text-muted opacity-20">
                <Search size={32} />
              </div>
              <div className="text-[10px] font-black text-text-muted uppercase tracking-widest">No matching pages.</div>
            </Command.Empty>
            
            <Command.Group heading="Pages" className="px-2 py-3 text-[10px] font-black uppercase text-text-muted tracking-widest">
              {paletteRoutes.map((item) => (
                <Command.Item
                  key={item.id}
                  value={`${item.title} ${item.keywords} ${item.navGroup}`}
                  onSelect={() => onSelect(item.canonicalPath)}
                  className="flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all aria-selected:bg-primary/10 aria-selected:text-primary group"
                >
                  <div className="w-8 h-8 rounded-lg bg-elevated flex items-center justify-center text-text-muted group-aria-selected:text-primary group-aria-selected:shadow-[0_0_15px_rgba(96,165,250,0.3)]">
                    <item.icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-black tracking-tight uppercase">{item.title}</span>
                    <span className="text-[10px] text-text-muted font-bold lowercase tracking-normal line-clamp-1">{item.navGroup} · {item.keywords}</span>
                  </div>
                </Command.Item>
              ))}
            </Command.Group>
          </Command.List>
          
          <div className="flex items-center justify-between px-6 py-4 bg-elevated/20 border-t border-border-subtle">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 rounded-lg bg-surface text-[10px] font-black text-text-muted border border-border-subtle shadow-inner">ESC</kbd>
                <span className="text-[9px] font-black text-text-muted uppercase">Close</span>
              </div>
              <div className="flex items-center gap-2">
                <kbd className="px-2 py-1 rounded-lg bg-surface text-[10px] font-black text-text-muted border border-border-subtle shadow-inner">↵</kbd>
                <span className="text-[9px] font-black text-text-muted uppercase">Open</span>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-[9px] font-black text-primary/50 uppercase tracking-widest">
              <Zap size={10} /> AlphaForge
            </div>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
