'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { reviewerApi, Submission } from '@/lib/reviewer-api';

export default function SubmissionDossierPage() {
  const params = useParams();
  const id = String(params?.id || '');
  const [sub, setSub] = useState<Submission | null>(null);
  const [tab, setTab] = useState<'evidence' | 'conflict' | 'decision'>('evidence');
  const [note, setNote] = useState('');
  const [attested, setAttested] = useState(false);
  const [activeGate, setActiveGate] = useState<string | null>(null);
  const [conflictRationale, setConflictRationale] = useState('');
  const [outcome, setOutcome] = useState<'approve' | 'changes' | 'reject' | null>(null);
  const [rationale, setRationale] = useState('');
  const [actionsText, setActionsText] = useState('');
  const [policyRef, setPolicyRef] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const data = await reviewerApi.getSubmission(id);
    setSub(data);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (!sub) return <div className="text-sm text-slate-400">Loading submission {id}…</div>;

  const blocking = sub.blocking_gates || [];
  const approveBlocked = blocking.length > 0;

  const handleVerifyGate = async (gateId: string) => {
    try {
      await reviewerApi.verifyGate(sub.id, gateId, attested, note);
      setFeedback(`Gate ${gateId} manually verified.`);
      setActiveGate(null);
      setNote('');
      setAttested(false);
      load();
    } catch (e: any) {
      setFeedback(e.message);
    }
  };

  const handleConflict = async (decision: 'clear' | 'confirm') => {
    try {
      await reviewerApi.resolveConflict(sub.id, decision, conflictRationale);
      setFeedback(`Independent conflict determination recorded: ${decision}.`);
      setConflictRationale('');
      load();
    } catch (e: any) {
      setFeedback(e.message);
    }
  };

  const handleDecision = async () => {
    if (!outcome) return;
    try {
      await reviewerApi.issueDecision(sub.id, {
        outcome,
        rationale,
        actions: actionsText.split('\n').map((s) => s.trim()).filter(Boolean),
        policy_ref: policyRef,
      });
      setFeedback(`Decision recorded: ${outcome}.`);
      load();
    } catch (e: any) {
      setFeedback(e.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/reviewer/queue" className="text-xs text-cyan-400 hover:underline">← Back to Queue</Link>
          <h1 className="text-xl font-semibold mt-1">{sub.id} — {sub.name}</h1>
          <p className="text-xs text-slate-400">{sub.creator} · {sub.asset_class} · {sub.version} · Status: <b>{sub.status}</b></p>
        </div>
        {feedback && <div className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 text-cyan-300">{feedback}</div>}
      </div>

      <div className="flex gap-2 border-b border-slate-800 pb-2 text-xs">
        {(['evidence', 'conflict', 'decision'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-lg capitalize ${tab === t ? 'bg-cyan-500/15 text-cyan-300 font-medium' : 'text-slate-400 hover:text-slate-200'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'evidence' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-800 bg-[#0F1521] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-800 text-slate-400">
                <tr>
                  <th className="p-3">Gate</th>
                  <th className="p-3">Required</th>
                  <th className="p-3">Observed</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Verification</th>
                  <th className="p-3">Outcome</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {sub.gates.map((g) => (
                  <tr key={g.id}>
                    <td className="p-3"><div className="font-medium">{g.name}</div><div className="text-slate-500 font-mono">{g.id}</div></td>
                    <td className="p-3 font-mono">{g.threshold}</td>
                    <td className="p-3 font-mono">{g.observed}</td>
                    <td className="p-3">{g.method}</td>
                    <td className="p-3">{g.verification_status}</td>
                    <td className="p-3">{g.outcome}</td>
                    <td className="p-3">
                      {g.method === 'manual' && g.verification_status !== 'verified' && g.outcome !== 'failed' && (
                        <button onClick={() => setActiveGate(g.id)} className="px-2 py-1 rounded bg-cyan-500 text-slate-950 font-medium">
                          Verify Manually
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activeGate && (
            <div className="rounded-xl border border-cyan-500/30 bg-[#0F1521] p-4 space-y-3 text-xs">
              <div className="font-semibold">Manual Verification Sign-Off — {activeGate}</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={attested} onChange={(e) => setAttested(e.target.checked)} />
                <span>I have independently inspected the evidence reference and confirmed the threshold is met.</span>
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Document verification findings (min 10 chars)…"
                className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
              />
              <div className="flex gap-2">
                <button onClick={() => handleVerifyGate(activeGate)} className="px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-medium">
                  Submit Verification
                </button>
                <button onClick={() => setActiveGate(null)} className="px-3 py-1.5 rounded border border-slate-700">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'conflict' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F1521] p-4 space-y-3 text-xs">
          <div>Conflict Status: <b className="uppercase">{sub.conflict}</b></div>
          {sub.conflict === 'potential' && (
            <>
              <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-200">
                Self-certification is prohibited. An independent Governance Officer must record the determination.
              </div>
              <textarea
                value={conflictRationale}
                onChange={(e) => setConflictRationale(e.target.value)}
                placeholder="Independent Governance Officer rationale (min 10 chars)…"
                className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
              />
              <div className="flex flex-wrap gap-2">
                <button onClick={() => handleConflict('clear')} className="px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-medium">
                  Independent Clearance (E. Vance)
                </button>
                <button onClick={() => handleConflict('confirm')} className="px-3 py-1.5 rounded bg-red-500 text-white font-medium">
                  Confirm Conflict &amp; Mandate Reassignment
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {tab === 'decision' && (
        <div className="rounded-xl border border-slate-800 bg-[#0F1521] p-4 space-y-4 text-xs">
          {approveBlocked && (
            <div className="p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-200">
              Approval is blocked until all mandatory gates pass and are verified: {blocking.map((g) => g.id).join(', ')}.
            </div>
          )}
          <div className="grid sm:grid-cols-3 gap-3">
            <button
              disabled={approveBlocked}
              onClick={() => setOutcome('approve')}
              className={`p-3 rounded-lg border text-left ${approveBlocked ? 'opacity-40 cursor-not-allowed border-slate-800' : outcome === 'approve' ? 'border-emerald-500 bg-emerald-500/10' : 'border-slate-800'}`}
            >
              <div className="font-semibold">Approve</div>
              <div className="text-slate-400 mt-1">{approveBlocked ? 'Blocked by gates' : 'Release to publishing checklist'}</div>
            </button>
            <button
              onClick={() => setOutcome('changes')}
              className={`p-3 rounded-lg border text-left ${outcome === 'changes' ? 'border-amber-500 bg-amber-500/10' : 'border-slate-800'}`}
            >
              <div className="font-semibold">Changes Requested</div>
              <div className="text-slate-400 mt-1">Return with corrective actions</div>
            </button>
            <button
              onClick={() => setOutcome('reject')}
              className={`p-3 rounded-lg border text-left ${outcome === 'reject' ? 'border-red-500 bg-red-500/10' : 'border-slate-800'}`}
            >
              <div className="font-semibold">Reject</div>
              <div className="text-slate-400 mt-1">Reject with policy citation</div>
            </button>
          </div>
          {outcome && (
            <div className="space-y-3">
              <textarea
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                placeholder="Structured rationale (min 20 chars)…"
                className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
              />
              {outcome === 'changes' && (
                <textarea
                  value={actionsText}
                  onChange={(e) => setActionsText(e.target.value)}
                  placeholder="Corrective actions (one per line)…"
                  className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
                />
              )}
              {outcome === 'reject' && (
                <input
                  value={policyRef}
                  onChange={(e) => setPolicyRef(e.target.value)}
                  placeholder="Policy citation (e.g. PERF-001 v2.3)"
                  className="w-full p-2.5 rounded-lg bg-[#0B0F17] border border-slate-800"
                />
              )}
              <button onClick={handleDecision} className="px-4 py-2 rounded-lg bg-cyan-500 text-slate-950 font-medium">
                Confirm Decision
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
