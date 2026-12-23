'use client';

import React, { useState, useEffect } from 'react';
import { Eye, AlertCircle, Info, Zap } from 'lucide-react';

interface AiVisibilityRow {
  id: string; domain: string; platform: string;
  promptsTotal: number; mentionsCount: number;
  avgPosition: number | null; ranAt: string;
}

export default function SeoAiVisibilityPage() {
  const [rows, setRows] = useState<AiVisibilityRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [domain, setDomain] = useState('zimedcare.com');
  const [costInfo, setCostInfo] = useState<{ balance: number; estimates: Record<string, { usd: number; label: string }> } | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    fetch('/api/dataforseo/cost').then(r => r.json()).then(d => setCostInfo(d)).catch(() => {});
    fetch('/api/dataforseo/ai-visibility').then(r => r.json()).then(d => setRows(d)).catch(() => {});
  }, []);

  const handleRun = async () => {
    if (!confirmed) { setError('Check the confirmation box to acknowledge the API cost.'); return; }
    setRunning(true); setError(null);
    try {
      const r = await fetch('/api/dataforseo/ai-visibility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, confirmed: true }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      const updated = await fetch('/api/dataforseo/ai-visibility').then(r => r.json());
      setRows(updated);
      setConfirmed(false);
    } catch (e) { setError(String(e)); }
    finally { setRunning(false); }
  };

  const est = costInfo?.estimates?.['ai-visibility'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Eye className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">AI Visibility</h1>
      </div>

      {/* Cost info */}
      {costInfo && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Account balance: <strong>${costInfo.balance?.toFixed(4)}</strong>
            {est && <> · Estimated cost: <strong>~${est.usd} {est.label}</strong></>}
          </span>
        </div>
      )}

      {/* Run form */}
      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-slate-300">Check AI Visibility</div>
        <div className="flex gap-3">
          <input
            value={domain}
            onChange={e => setDomain(e.target.value)}
            placeholder="zimedcare.com"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
        </div>
        <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
          <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="rounded" />
          I understand this call costs approximately <strong>${est?.usd ?? '0.015'} per AI model</strong> and will be charged to my DataForSEO account.
        </label>
        <button
          onClick={handleRun}
          disabled={running || !confirmed}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
        >
          <Zap className="w-3.5 h-3.5" />
          {running ? 'Running…' : 'Run AI Visibility Check'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {rows.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-4 py-3 font-bold">Domain</th>
                <th className="text-left px-4 py-3 font-bold">Platform</th>
                <th className="text-right px-4 py-3 font-bold">Prompts</th>
                <th className="text-right px-4 py-3 font-bold">Mentions</th>
                <th className="text-right px-4 py-3 font-bold">Mention %</th>
                <th className="text-right px-4 py-3 font-bold">Avg Pos</th>
                <th className="text-right px-4 py-3 font-bold">Ran At</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                  <td className="px-4 py-2.5 text-teal-300 font-mono text-[11px]">{r.domain}</td>
                  <td className="px-4 py-2.5 text-slate-300">{r.platform}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{r.promptsTotal}</td>
                  <td className="px-4 py-2.5 text-right text-white">{r.mentionsCount}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={r.mentionsCount > 0 ? 'text-teal-400' : 'text-slate-500'}>
                      {r.promptsTotal > 0 ? `${((r.mentionsCount / r.promptsTotal) * 100).toFixed(0)}%` : '—'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{r.avgPosition?.toFixed(1) ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-slate-500">{new Date(r.ranAt).toLocaleDateString('en-IN')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows.length === 0 && !loading && (
        <div className="text-center py-16 text-slate-500 text-xs">No data yet. Run a check above.</div>
      )}
    </div>
  );
}
