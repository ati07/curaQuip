'use client';

import React, { useState, useEffect } from 'react';
import { MessageSquare, AlertCircle, Info, Zap } from 'lucide-react';

interface AiPromptRow {
  id: string; domain: string; prompt: string; platform: string;
  aiSearchVolume: number | null; citedUrls: string[]; competitors: { title: string; category: string }[];
  ranAt: string;
}

export default function SeoAiPromptsPage() {
  const [rows, setRows]           = useState<AiPromptRow[]>([]);
  const [running, setRunning]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [domain, setDomain]       = useState('zimedcare.com');
  const [confirmed, setConfirmed] = useState(false);
  const [costInfo, setCostInfo]   = useState<{ balance: number; estimates: Record<string, { usd: number; label: string }> } | null>(null);

  const loadRows = async (d: string) => {
    try {
      const r = await fetch(`/api/dataforseo/ai-prompts?domain=${encodeURIComponent(d)}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      if (!Array.isArray(data)) throw new Error(data.error ?? 'Unexpected response');
      setRows(data);
    } catch (e) { setError(String(e)); }
  };

  useEffect(() => {
    fetch('/api/dataforseo/cost').then(r => r.json()).then(d => setCostInfo(d)).catch(() => {});
    loadRows(domain);
  }, []);

  const handleRun = async () => {
    if (!confirmed) { setError('Confirm cost acknowledgement first.'); return; }
    setRunning(true); setError(null);
    try {
      const r = await fetch('/api/dataforseo/ai-prompts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, confirmed: true }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      await loadRows(domain);
      setConfirmed(false);
    } catch (e) { setError(String(e)); }
    finally { setRunning(false); }
  };

  const est = costInfo?.estimates?.['ai-prompts'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <MessageSquare className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">AI Prompts</h1>
      </div>

      {costInfo && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Balance: <strong className="ml-1">${costInfo.balance?.toFixed(4)}</strong>
          {est && <> · ~<strong>${est.usd} {est.label}</strong></>}
        </div>
      )}

      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-slate-300">Discover AI Prompts Mentioning Your Domain</div>
        <input
          value={domain}
          onChange={e => setDomain(e.target.value)}
          onBlur={() => loadRows(domain)}
          placeholder="zimedcare.com"
          className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
        />
        <label className="flex items-center gap-2 text-xs text-amber-300 cursor-pointer">
          <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />
          I understand this costs ~${est?.usd ?? '0.0025'} per prompt and will charge my DataForSEO account.
        </label>
        <button
          onClick={handleRun}
          disabled={running || !confirmed}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
        >
          <Zap className="w-3.5 h-3.5" />{running ? 'Running…' : 'Fetch AI Prompts'}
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
                <th className="text-left px-4 py-3 font-bold">Prompt</th>
                <th className="text-left px-4 py-3 font-bold">Platform</th>
                <th className="text-right px-4 py-3 font-bold">AI Vol</th>
                <th className="text-left px-4 py-3 font-bold">Cited URLs</th>
                <th className="text-left px-4 py-3 font-bold">Competitors</th>
                <th className="text-right px-4 py-3 font-bold">Date</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b border-slate-700/30 hover:bg-slate-700/20 align-top">
                  <td className="px-4 py-2.5 text-slate-300 max-w-sm">{r.prompt}</td>
                  <td className="px-4 py-2.5 text-slate-400 whitespace-nowrap">{r.platform}</td>
                  <td className="px-4 py-2.5 text-right text-teal-300 font-bold whitespace-nowrap">
                    {r.aiSearchVolume != null ? r.aiSearchVolume.toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 max-w-xs">
                    {(r.citedUrls ?? []).slice(0, 3).map((u, i) => (
                      <div key={i} className="text-[10px] text-slate-400 truncate">{u}</div>
                    ))}
                    {(r.citedUrls ?? []).length > 3 && (
                      <div className="text-[10px] text-slate-600">+{r.citedUrls.length - 3} more</div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 max-w-[160px]">
                    {(r.competitors ?? []).slice(0, 3).map((c, i) => (
                      <div key={i} className="text-[10px] text-amber-400/80 truncate">{c.title}</div>
                    ))}
                    {(r.competitors ?? []).length > 3 && (
                      <div className="text-[10px] text-slate-600">+{r.competitors.length - 3} more</div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-500 whitespace-nowrap">
                    {new Date(r.ranAt).toLocaleDateString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && <div className="text-center py-16 text-slate-500 text-xs">No data yet. Run a check above.</div>}
    </div>
  );
}
