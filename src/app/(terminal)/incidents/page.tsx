'use client';

import { useState } from 'react';
import { AlertTriangle, Bell, CheckCircle2 } from 'lucide-react';
import { DemoDataNotice } from '@/components/subscriber/demo-data-notice';
import { useSubscriberContext } from '@/components/subscriber/subscriber-context';

export default function IncidentsPage() {
  const { incidents, isLiveBackend, acknowledgeIncident } = useSubscriberContext();
  const [tab, setTab] = useState<'incidents' | 'notifications'>('incidents');

  return (
    <div className="p-6 md:p-8 space-y-6 pb-20 text-slate-200">
      {!isLiveBackend && <DemoDataNotice />}
      <div>
        <h1 className="text-2xl font-black uppercase text-slate-100">Incidents & Notifications</h1>
        <p className="text-xs text-slate-400">
          Incident resolution, notification delivery, and acknowledgement are not connected in this preview.
        </p>
      </div>

      <div className="flex gap-2 border-b border-slate-800 pb-2" role="tablist" aria-label="Incident and notification views">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'incidents'}
          onClick={() => setTab('incidents')}
          className={`px-3 py-1.5 rounded text-xs font-bold uppercase ${tab === 'incidents' ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-400'}`}
        >
          Incidents
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'notifications'}
          onClick={() => setTab('notifications')}
          className={`px-3 py-1.5 rounded text-xs font-bold uppercase ${tab === 'notifications' ? 'bg-cyan-500/15 text-cyan-400' : 'text-slate-400'}`}
        >
          Notifications
        </button>
      </div>

      {tab === 'incidents' ? (
        <div className="space-y-4">
          {incidents.length === 0 ? (
            <p className="rounded-xl border border-slate-800 bg-[#111C2E] p-8 text-center text-sm text-slate-400">
              No active incidents reported for your account.
            </p>
          ) : incidents.map((inc) => (
            <div key={inc.id} className="bg-[#111C2E] border border-amber-500/40 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-xs font-bold uppercase text-amber-400">
                  <AlertTriangle className="w-4 h-4" /> {inc.id} · {inc.severity}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">{inc.status}</span>
                  {inc.status === 'OPEN' && isLiveBackend && (
                    <button
                      type="button"
                      onClick={() => void acknowledgeIncident(inc.id)}
                      className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/20"
                    >
                      <CheckCircle2 className="w-3 h-3" /> Acknowledge
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm font-bold text-slate-100">{inc.title}</p>
              <p className="text-xs text-slate-300">{inc.summary}</p>
              <p className="text-xs text-slate-400">{inc.recommendedAction}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-[#111C2E] border border-slate-800 rounded-xl p-5 flex items-center gap-3 text-sm text-slate-300" role="status">
          <Bell className="w-4 h-4 text-cyan-400" aria-hidden="true" />
          <span>Notification data is unavailable. Reading or acknowledging notifications is not supported in this preview.</span>
        </div>
      )}
    </div>
  );
}
