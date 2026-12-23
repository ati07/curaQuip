'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Map, AlertCircle } from 'lucide-react';

interface CountryRow { country: string; sessions: number; keyEvents: number }
interface EventRow   { eventName: string; eventCount: number }
interface OverviewData {
  topCountries: CountryRow[];
  topEvents: EventRow[];
  kpis: { sessions: number; keyEvents: number; clicks: number; impressions: number };
}

function fmt(n: number) { return n.toLocaleString('en-IN'); }
function pct(a: number, b: number) { return b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '—'; }

export default function SeoTrafficSourcesPage() {
  const [data, setData]   = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const r = await fetch('/api/seo/overview');
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setData(await r.json());
    } catch (e) { setError(String(e)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Map className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Traffic Sources</h1>
        <span className="text-xs text-slate-500">Organic only (Google Search)</span>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {loading && <div className="text-center py-16 text-slate-500 text-xs">Loading…</div>}

      {!loading && !data && !error && (
        <div className="text-center py-16 text-slate-500 text-xs">No snapshot available. Run a refresh from SEO Overview.</div>
      )}

      {data && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Countries */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
            <div className="text-xs font-bold text-slate-300">Top Countries by Organic Sessions</div>
            <div className="space-y-3">
              {data.topCountries.map(c => (
                <div key={c.country} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-bold">{c.country}</span>
                    <span className="text-white">{fmt(c.sessions)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-teal-500 rounded-full"
                      style={{ width: pct(c.sessions, data.kpis.sessions) }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-500">{pct(c.sessions, data.kpis.sessions)} of total · {fmt(c.keyEvents)} events</div>
                </div>
              ))}
            </div>
          </div>

          {/* Events */}
          <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
            <div className="text-xs font-bold text-slate-300">Top GA4 Events (Organic)</div>
            <div className="space-y-3">
              {data.topEvents.map(e => (
                <div key={e.eventName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[11px] text-slate-300">{e.eventName}</span>
                    <span className="text-white font-bold">{fmt(e.eventCount)}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full bg-violet-500 rounded-full"
                      style={{ width: pct(e.eventCount, data.topEvents[0]?.eventCount ?? 1) }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
