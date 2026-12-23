'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Globe, AlertCircle, ArrowUpDown } from 'lucide-react';

interface JoinedPage {
  path: string; section: string;
  sessions: number | null; keyEvents: number | null;
  clicks: number | null; impressions: number | null;
  ctr: number | null; position: number | null;
  source: string;
}
interface SectionSummary { section: string; gscClicks: number; ga4Sessions: number; avgPosition: number | null }
interface PagesData {
  snapshotId: string; total: number;
  sections: SectionSummary[];
  pages: JoinedPage[];
  topLeaky: JoinedPage[];
}

const SORTS = ['clicks','sessions','position','keyEvents'];

function fmt(n: number | null) { return n != null ? n.toLocaleString('en-IN') : '—'; }
function fmtPct(n: number | null) { return n != null ? `${(n*100).toFixed(1)}%` : '—'; }
function fmtPos(n: number | null) { return n != null ? n.toFixed(1) : '—'; }

export default function SeoPagesPage() {
  const [data, setData] = useState<PagesData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState('');
  const [sort, setSort] = useState('clicks');

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const qs = new URLSearchParams({ sort, limit: '200' });
      if (section) qs.set('section', section);
      const r = await fetch(`/api/seo/pages?${qs}`);
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setData(await r.json());
    } catch (e) { setError(String(e)); }
    finally { setLoading(false); }
  }, [section, sort]);

  useEffect(() => { load(); }, [load]);

  const sections = data?.sections ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Globe className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Pages</h1>
        {data && <span className="text-xs text-slate-500">{data.total} pages</span>}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={section}
          onChange={e => setSection(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
        >
          <option value="">All Sections</option>
          {sections.map(s => (
            <option key={s.section} value={s.section}>{s.section} ({fmt(s.gscClicks)} clicks)</option>
          ))}
        </select>
        <select
          value={sort}
          onChange={e => setSort(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
        >
          {SORTS.map(s => <option key={s} value={s}>Sort: {s}</option>)}
        </select>
      </div>

      {/* Section summary pills */}
      {sections.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {sections.map(s => (
            <button
              key={s.section}
              onClick={() => setSection(prev => prev === s.section ? '' : s.section)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                section === s.section
                  ? 'bg-teal-500/20 border-teal-500/40 text-teal-400'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
            >
              {s.section} · {fmt(s.gscClicks)}
            </button>
          ))}
        </div>
      )}

      {loading && <div className="text-center py-16 text-slate-500 text-xs">Loading…</div>}

      {!loading && data && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-700/60 text-slate-400">
                  <th className="text-left px-4 py-3 font-bold">Path</th>
                  <th className="text-left px-4 py-3 font-bold">Section</th>
                  <th className="text-right px-4 py-3 font-bold">Clicks</th>
                  <th className="text-right px-4 py-3 font-bold">Impr</th>
                  <th className="text-right px-4 py-3 font-bold">CTR</th>
                  <th className="text-right px-4 py-3 font-bold">Pos</th>
                  <th className="text-right px-4 py-3 font-bold">Sessions</th>
                  <th className="text-right px-4 py-3 font-bold">Events</th>
                  <th className="text-right px-4 py-3 font-bold">Src</th>
                </tr>
              </thead>
              <tbody>
                {data.pages.map((p, i) => (
                  <tr key={i} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                    <td className="px-4 py-2.5 font-mono text-[11px] text-teal-300 max-w-xs truncate">{p.path}</td>
                    <td className="px-4 py-2.5 text-slate-400">{p.section}</td>
                    <td className="px-4 py-2.5 text-right text-white">{fmt(p.clicks)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-300">{fmt(p.impressions)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-300">{fmtPct(p.ctr)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-300">{fmtPos(p.position)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-300">{fmt(p.sessions)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-300">{fmt(p.keyEvents)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        p.source === 'both' ? 'bg-teal-500/15 text-teal-400'
                        : p.source === 'ga4_only' ? 'bg-blue-500/15 text-blue-400'
                        : 'bg-orange-500/15 text-orange-400'
                      }`}>
                        {p.source === 'both' ? '✓' : p.source === 'ga4_only' ? 'GA4' : 'GSC'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
