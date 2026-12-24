'use client';

import React, { useState, useEffect } from 'react';
import { GitCompare, AlertCircle, Info, Zap, Plus, X } from 'lucide-react';

interface CompareResult {
  target: string; backlinks: number; referringDomains: number;
  domainRank: number | null; spamScore: number | null; error: string | null;
}

export default function SeoLinkComparisonPage() {
  const [targets, setTargets]     = useState<string[]>(['zimedcare.com', '']);
  const [results, setResults]     = useState<CompareResult[]>([]);
  const [running, setRunning]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [costInfo, setCostInfo]   = useState<{ balance: number; estimates: Record<string, { usd: number; label: string }> } | null>(null);

  useEffect(() => {
    fetch('/api/dataforseo/cost').then(r => r.json()).then(d => setCostInfo(d)).catch(() => {});
  }, []);

  const handleRun = async () => {
    if (!confirmed) { setError('Confirm cost acknowledgement first.'); return; }
    const valid = targets.map(t => t.trim()).filter(Boolean);
    if (valid.length < 2) { setError('Enter at least 2 domains to compare.'); return; }
    setRunning(true); setError(null);
    try {
      const r = await fetch('/api/dataforseo/link-comparison', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targets: valid, confirmed: true }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setResults(await r.json()); setConfirmed(false);
    } catch (e) { setError(String(e)); }
    finally { setRunning(false); }
  };

  const est = costInfo?.estimates?.['link-comparison'];
  const validCount = targets.filter(t => t.trim()).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <GitCompare className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Link Comparison</h1>
      </div>

      {costInfo && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Balance: <strong className="ml-1">${costInfo.balance?.toFixed(4)}</strong>
          {est && <> · ~<strong>${est.usd} {est.label}</strong> × {validCount} domains = ~${((est.usd || 0.003) * validCount).toFixed(3)}</>}
        </div>
      )}

      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-slate-300">Compare Domains (max 5)</div>
        <div className="space-y-2">
          {targets.map((t, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={t}
                onChange={e => setTargets(prev => prev.map((v, j) => j === i ? e.target.value : v))}
                placeholder={i === 0 ? 'Your domain' : `Competitor ${i}`}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
              />
              {targets.length > 2 && (
                <button onClick={() => setTargets(prev => prev.filter((_, j) => j !== i))} className="text-slate-500 hover:text-rose-400">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        {targets.length < 5 && (
          <button
            onClick={() => setTargets(prev => [...prev, ''])}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-teal-400"
          >
            <Plus className="w-3.5 h-3.5" /> Add Domain
          </button>
        )}
        <label className="flex items-start gap-2 text-xs text-amber-300 cursor-pointer">
          <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" />
          I understand this costs ~${est?.usd ?? '0.003'} per domain and will charge my DataForSEO account.
        </label>
        <button
          onClick={handleRun}
          disabled={running || !confirmed}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
        >
          <Zap className="w-3.5 h-3.5" />{running ? 'Comparing…' : 'Compare Backlink Profiles'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {results.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-4 py-3 font-bold">Domain</th>
                <th className="text-right px-4 py-3 font-bold">Backlinks</th>
                <th className="text-right px-4 py-3 font-bold">Ref Domains</th>
                <th className="text-right px-4 py-3 font-bold">Domain Rank</th>
                <th className="text-right px-4 py-3 font-bold">Spam Score</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r, i) => (
                <tr key={i} className={`border-b border-slate-700/30 hover:bg-slate-700/20 ${i === 0 ? 'bg-teal-500/5' : ''}`}>
                  <td className="px-4 py-2.5 font-mono text-[11px] font-bold">
                    <span className={r.error ? 'text-rose-400' : 'text-teal-300'}>{r.target}</span>
                    {r.error && <div className="text-[10px] text-rose-400/70 font-normal truncate max-w-xs">{r.error}</div>}
                  </td>
                  <td className="px-4 py-2.5 text-right text-white font-bold">{r.error ? '—' : Number(r.backlinks).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{r.error ? '—' : Number(r.referringDomains).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{r.domainRank ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={r.spamScore != null && r.spamScore > 50 ? 'text-rose-400' : 'text-slate-300'}>
                      {r.spamScore != null ? `${r.spamScore}%` : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
