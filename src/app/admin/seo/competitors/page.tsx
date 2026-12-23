'use client';

import React, { useState, useEffect } from 'react';
import { Swords, Plus, Trash2, AlertCircle } from 'lucide-react';

interface Competitor { id: string; domain: string; label: string | null; addedAt: string }

export default function SeoCompetitorsPage() {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [domain, setDomain]           = useState('');
  const [label, setLabel]             = useState('');
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/seo/competitors');
      if (r.ok) setCompetitors(await r.json());
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!domain.trim()) return;
    setError(null);
    try {
      const r = await fetch('/api/seo/competitors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain: domain.trim(), label: label.trim() || null }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setDomain(''); setLabel('');
      await load();
    } catch (e) { setError(String(e)); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this competitor?')) return;
    await fetch(`/api/seo/competitors/${id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Swords className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Competitors</h1>
      </div>

      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-slate-300">Add Competitor Domain</div>
        <div className="flex gap-3">
          <input
            value={domain}
            onChange={e => setDomain(e.target.value)}
            placeholder="competitor.com"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
          <input
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder="Label (optional)"
            className="w-40 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {loading && <div className="text-center py-8 text-slate-500 text-xs">Loading…</div>}

      {!loading && competitors.length === 0 && (
        <div className="text-center py-16 text-slate-500 text-xs">No competitors added yet.</div>
      )}

      {competitors.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-4 py-3 font-bold">Domain</th>
                <th className="text-left px-4 py-3 font-bold">Label</th>
                <th className="text-left px-4 py-3 font-bold">Added</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {competitors.map(c => (
                <tr key={c.id} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                  <td className="px-4 py-2.5 text-teal-300 font-mono text-[11px]">{c.domain}</td>
                  <td className="px-4 py-2.5 text-slate-300">{c.label ?? '—'}</td>
                  <td className="px-4 py-2.5 text-slate-500">{new Date(c.addedAt).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => handleDelete(c.id)} className="text-rose-400 hover:text-rose-300">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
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
