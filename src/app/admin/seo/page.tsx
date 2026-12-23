'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { TrendingUp, RefreshCw, Globe, MousePointer, Hash, AlertCircle, Calendar } from 'lucide-react';

interface Kpis {
  sessions: number; keyEvents: number; clicks: number;
  impressions: number; avgCtr: number; avgPosition: number | null;
  totalPages: number; gscPages: number;
}
interface Overview {
  snapshotId: string; periodStart: string; periodEnd: string; pulledAt: string;
  kpis: Kpis;
  brandVsNonBrand: { brandClicks: number; nonBrandClicks: number };
  topCountries: Array<{ country: string; sessions: number; keyEvents: number }>;
  topEvents: Array<{ eventName: string; eventCount: number }>;
}

function KpiCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5">
      <div className="text-xs text-slate-400 mb-1">{label}</div>
      <div className="text-2xl font-black text-white">{value}</div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

function fmt(n: number) { return n.toLocaleString('en-IN'); }

export default function SeoOverviewPage() {
  const [data, setData]           = useState<Overview | null>(null);
  const [loading, setLoading]     = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]         = useState<string | null>(null);

  // Date range — loaded from /api/seo/settings, editable inline
  const [reportStart, setReportStart] = useState('');
  const [reportEnd,   setReportEnd]   = useState('');
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Load saved settings on mount
  useEffect(() => {
    fetch('/api/seo/settings')
      .then(r => r.json())
      .then(d => {
        setReportStart(d.reportStart ?? '');
        setReportEnd(d.reportEnd ?? '');
        setSettingsLoaded(true);
      })
      .catch(() => setSettingsLoaded(true));
  }, []);

  const loadOverview = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const r = await fetch('/api/seo/overview');
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setData(await r.json());
    } catch (e) { setError(String(e)); }
    finally { setLoading(false); }
  }, []);

  // Load existing snapshot on mount (don't auto-refresh)
  useEffect(() => { loadOverview(); }, [loadOverview]);

  const handleRefresh = async () => {
    if (!reportStart || !reportEnd) {
      setError('Set a date range first.'); return;
    }
    setRefreshing(true); setError(null);
    try {
      // 1. Save the selected dates
      const saveRes = await fetch('/api/seo/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportStart, reportEnd }),
      });
      if (!saveRes.ok) { const e = await saveRes.json(); throw new Error(e.error ?? saveRes.statusText); }

      // 2. Pull fresh GA4 + GSC data
      const refreshRes = await fetch('/api/seo/refresh', { method: 'POST' });
      if (!refreshRes.ok) { const e = await refreshRes.json(); throw new Error(e.error ?? refreshRes.statusText); }

      // 3. Load the new overview
      await loadOverview();
    } catch (e) { setError(String(e)); }
    finally { setRefreshing(false); }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <TrendingUp className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">SEO Overview</h1>
      </div>

      {/* Date range bar — the primary control */}
      <div className="flex flex-wrap items-end gap-3 p-4 rounded-2xl bg-slate-800/60 border border-slate-700/60">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-teal-400 shrink-0" />
          <span className="text-xs font-bold text-slate-300">Report Period</span>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={reportStart}
            onChange={e => setReportStart(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
          <span className="text-slate-500 text-xs">→</span>
          <input
            type="date"
            value={reportEnd}
            onChange={e => setReportEnd(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing || !settingsLoaded || !reportStart || !reportEnd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Pulling Data…' : 'Pull Data'}
        </button>
        {data && (
          <span className="text-xs text-slate-500 ml-auto">
            Last pulled: {new Date(data.pulledAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {loading && (
        <div className="text-center py-16 text-slate-500 text-xs">Loading snapshot…</div>
      )}

      {!loading && !data && !error && (
        <div className="text-center py-16 text-slate-500 text-xs">
          No data yet. Pick a date range above and click <strong className="text-teal-400">Pull Data</strong>.
        </div>
      )}

      {data && !loading && (
        <>
          {/* KPI grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KpiCard label="Organic Sessions"  value={fmt(data.kpis.sessions)} />
            <KpiCard label="GSC Clicks"        value={fmt(data.kpis.clicks)} />
            <KpiCard label="Impressions"       value={fmt(data.kpis.impressions)} />
            <KpiCard label="Avg Position"      value={data.kpis.avgPosition != null ? String(data.kpis.avgPosition) : '—'} />
            <KpiCard label="Avg CTR"           value={`${(data.kpis.avgCtr * 100).toFixed(1)}%`} />
            <KpiCard label="Key Events"        value={fmt(data.kpis.keyEvents)} />
            <KpiCard label="GA4 Pages"         value={fmt(data.kpis.totalPages)} />
            <KpiCard label="GSC Pages"         value={fmt(data.kpis.gscPages)} />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            {/* Brand vs Non-Brand */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Hash className="w-4 h-4 text-teal-400" /> Brand vs Non-Brand Clicks
              </div>
              <div className="flex items-end gap-6">
                <div>
                  <div className="text-xl font-black text-teal-400">{fmt(data.brandVsNonBrand.brandClicks)}</div>
                  <div className="text-xs text-slate-500">Brand</div>
                </div>
                <div>
                  <div className="text-xl font-black text-white">{fmt(data.brandVsNonBrand.nonBrandClicks)}</div>
                  <div className="text-xs text-slate-500">Non-Brand</div>
                </div>
              </div>
            </div>

            {/* Top Countries */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Globe className="w-4 h-4 text-teal-400" /> Top Countries
              </div>
              <div className="space-y-2">
                {data.topCountries.map(c => (
                  <div key={c.country} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{c.country}</span>
                    <span className="text-slate-400">{fmt(c.sessions)} sessions</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Events */}
            <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <MousePointer className="w-4 h-4 text-teal-400" /> Top Events
              </div>
              <div className="space-y-2">
                {data.topEvents.slice(0, 6).map(e => (
                  <div key={e.eventName} className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-mono text-[11px] truncate">{e.eventName}</span>
                    <span className="text-slate-400">{fmt(e.eventCount)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
