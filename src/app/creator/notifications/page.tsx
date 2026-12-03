'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { useCreatorContext } from '@/components/creator/creator-context';
import { ScreenHeader } from '@/components/creator/screen-header';

export default function CreatorNotificationsPage() {
  const { notifications, markNotificationRead } = useCreatorContext();

  return (
    <div>
      <ScreenHeader
        code="CR-002"
        label="Notifications"
        title="Notifications"
        subtitle="Activity across your strategy development lifecycle."
      />
      <div className="rounded-xl border border-slate-800 bg-[#0F172A] divide-y divide-slate-800">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No notifications yet.</div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className="p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-100">{n.title}</span>
                  {!n.read && (
                    <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                      Unread
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">{n.detail}</p>
                <p className="mt-1 text-[11px] text-slate-500">{n.created_at}</p>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => void markNotificationRead(n.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
                >
                  <Check className="h-3.5 w-3.5" /> Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
