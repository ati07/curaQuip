'use client';

import React, { useState, useEffect } from 'react';
import { Search, AlertCircle, Info, Zap } from 'lucide-react';

interface KeywordRow {
  id: string; keyword: string; searchVolume: number | null;
  aiVolume: number | null; cpc: number | null;
  competition: number | null; intent: string | null;
}
interface ResearchSession {
  id: string; seed: string; language: string; location: string; ranAt: string;
  _count: { keywords: number };
}

function fmt(n: number | null) { return n != null ? n.toLocaleString('en-IN') : '—'; }

export default function SeoPromptResearchPage() {
  const [sessions, setSessions]   = useState<ResearchSession[]>([]);
  const [keywords, setKeywords]   = useState<KeywordRow[]>([]);
  const [seed, setSeed]           = useState('');
  const [extra, setExtra]         = useState('');
  const [running, setRunning]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [costInfo, setCostInfo]   = useState<{ balance: number; estimates: Record<string, { usd: number; label: string }> } | null>(null);

  useEffect(() => {
    fetch('/api/dataforseo/cost').then(r => r.json()).then(d => setCostInfo(d)).catch(() => {});
    fetch('/api/dataforseo/prompt-research').then(r => r.json()).then(d => setSessions(d)).catch(() => {});
  }, []);

  const loadSession = async (id: string) => {
    try {
      const r = await fetch(`/api/dataforseo/prompt-research?researchId=${id}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      if (!Array.isArray(data)) throw new Error(data.error ?? 'Unexpected response');
      setKeywords(data);
    } catch (e) { setError(String(e)); }
  };

  const handleRun = async () => {
    if (!seed.trim()) { setError('Enter a seed keyword.'); return; }
    if (!confirmed) { setError('Confirm cost acknowledgement first.'); return; }
    const extraKws = extra.split('\n').map(k => k.trim()).filter(Boolean);
    const keywords = [seed.trim(), ...extraKws];
    setRunning(true); setError(null);
    try {
      const r = await fetch('/api/dataforseo/prompt-research', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ seed: seed.trim(), keywords, confirmed: true }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      const result = await r.json();
      setKeywords(result.keywords ?? []);
      const updated = await fetch('/api/dataforseo/prompt-research').then(r => r.json());
      setSessions(updated); setConfirmed(false);
    } catch (e) { setError(String(e)); }
    finally { setRunning(false); }
  };

  const est = costInfo?.estimates?.['prompt-research'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Search className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Prompt Research</h1>
      </div>

      {costInfo && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Balance: <strong className="ml-1">${costInfo.balance?.toFixed(4)}</strong>
          {est && <> · ~<strong>${est.usd} {est.label}</strong></>}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
          <div className="text-xs font-bold text-slate-300">New Research</div>
          <input
            value={seed}
            onChange={e => setSeed(e.target.value)}
            placeholder="Seed keyword e.g. oxygen concentrator rental"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
          <textarea
            value={extra}
            onChange={e => setExtra(e.target.value)}
            placeholder="Additional keywords (one per line)"
            rows={4}
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 resize-none"
          />
          <label className="flex items-start gap-2 text-xs text-amber-300 cursor-pointer">
            <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" />
            I understand this costs ~${est?.usd ?? '0.002'} per keyword and will charge my DataForSEO account.
          </label>
          <button
            onClick={handleRun}
            disabled={running || !confirmed}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
          >
            <Zap className="w-3.5 h-3.5" />{running ? 'Running…' : 'Get Keyword Data'}
          </button>
        </div>

        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold text-slate-300">Past Research Sessions</div>
          {sessions.length === 0 && <div className="text-xs text-slate-500">No sessions yet.</div>}
          {sessions.map(s => (
            <button
              key={s.id}
              onClick={() => loadSession(s.id)}
              className="w-full text-left p-3 rounded-xl bg-slate-900 hover:bg-slate-700/50 border border-slate-700/60 text-xs transition-colors"
            >
              <div className="font-bold text-white">{s.seed}</div>
              <div className="text-slate-500 mt-0.5">{s._count.keywords} keywords · {new Date(s.ranAt).toLocaleDateString('en-IN')}</div>
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {keywords.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-4 py-3 font-bold">Keyword</th>
                <th className="text-right px-4 py-3 font-bold">Volume</th>
                <th className="text-right px-4 py-3 font-bold">AI Vol</th>
                <th className="text-right px-4 py-3 font-bold">CPC</th>
                <th className="text-right px-4 py-3 font-bold">Competition</th>
                <th className="text-left px-4 py-3 font-bold">Intent</th>
              </tr>
            </thead>
            <tbody>
              {keywords.sort((a,b) => (b.searchVolume ?? 0) - (a.searchVolume ?? 0)).map(k => (
                <tr key={k.id} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                  <td className="px-4 py-2.5 text-slate-300">{k.keyword}</td>
                  <td className="px-4 py-2.5 text-right text-white font-bold">{fmt(k.searchVolume)}</td>
                  <td className="px-4 py-2.5 text-right text-teal-300 font-bold">{fmt(k.aiVolume)}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{k.cpc != null ? `$${k.cpc.toFixed(2)}` : '—'}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{k.competition != null ? `${(k.competition * 100).toFixed(0)}%` : '—'}</td>
                  <td className="px-4 py-2.5 text-slate-400">{k.intent ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
