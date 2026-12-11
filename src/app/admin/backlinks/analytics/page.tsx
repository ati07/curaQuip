'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, BarChart3, Loader2, RefreshCw } from 'lucide-react';

interface DayRow {
  date: string;
  searches: number;
  braveCalls: number;
  newOutreach: number;
  followup: number;
  article: number;
  opens: number;
  replies: number;
}

interface AnalyticsData {
  days: DayRow[];
  totals: {
    searches: number;
    braveCalls: number;
    braveUsed: number;
    braveRemaining: number;
    newOutreach: number;
    followup: number;
    article: number;
    opens: number;
    replies: number;
  };
}

function fmtDate(iso: string): string {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', weekday: 'short',
  });
}

function pct(num: number, den: number): string {
  if (!den) return '—';
  return `${Math.round((num / den) * 100)}%`;
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/bl/analytics');
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setData(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const t = data?.totals;
  const totalSent = t ? (t.newOutreach + t.followup + t.article) : 0;
  const openRate = t ? pct(t.opens, totalSent) : '—';
  const replyRate = t ? pct(t.replies, totalSent) : '—';
  // braveUsed = real DB counter (accurate); fall back to cron-log estimate if DB not seeded yet
  const creditsUsed = (t?.braveUsed ?? 0) > 0 ? t!.braveUsed : (t?.braveCalls ?? 0);
  const creditsPct = Math.min(Math.round((creditsUsed / 1000) * 100), 100);

  const activeDays = data?.days.filter((d) =>
    d.searches > 0 || d.newOutreach > 0 || d.followup > 0 || d.article > 0 || d.opens > 0 || d.replies > 0,
  ) ?? [];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4 text-indigo-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Analytics</h1>
            <p className="text-xs text-slate-400">Daily report — searches, emails, opens, replies</p>
          </div>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">{error}</div>
      )}

      {loading && !data && (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-16 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading analytics…
        </div>
      )}

      {data && (
        <>
          {/* This-month summary */}
          <div>
            <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3">This Month</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {[
                { label: 'Searches', value: t!.searches, color: 'text-sky-400', sub: `${creditsUsed} Brave calls` },
                {
                  label: 'Brave Credits',
                  value: `${creditsUsed}/1000`,
                  color: creditsPct > 80 ? 'text-rose-400' : creditsPct > 50 ? 'text-amber-400' : 'text-emerald-400',
                  sub: `${100 - creditsPct}% remaining`,
                },
                { label: 'New Outreach', value: t!.newOutreach, color: 'text-teal-400', sub: 'first contact' },
                { label: 'Follow-ups', value: t!.followup, color: 'text-cyan-400', sub: 'followup_1 sent' },
                { label: 'Article Sent', value: t!.article, color: 'text-violet-400', sub: 'followup_2 sent' },
                { label: 'Opens', value: t!.opens, color: 'text-amber-400', sub: `${openRate} open rate` },
                { label: 'Replies', value: t!.replies, color: 'text-emerald-400', sub: `${replyRate} reply rate` },
              ].map(({ label, value, color, sub }) => (
                <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
                  <div className={`text-2xl font-black ${color}`}>{value}</div>
                  <div className="text-xs font-bold text-white mt-0.5">{label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Daily table */}
          <div>
            <p className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-3">
              Daily Breakdown — Last 30 Days
              {activeDays.length < 30 && (
                <span className="ml-2 normal-case font-normal text-slate-600">
                  ({activeDays.length} active day{activeDays.length !== 1 ? 's' : ''})
                </span>
              )}
            </p>

            {activeDays.length === 0 ? (
              <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-12 text-center">
                <p className="text-sm text-slate-500">No pipeline activity in the last 30 days.</p>
              </div>
            ) : (
              <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden overflow-x-auto">
                {/* Table header */}
                <div className="grid grid-cols-8 gap-2 px-4 py-2.5 border-b border-slate-700 bg-slate-800/60 min-w-[640px]">
                  {['Date', 'Searches', '~Brave', 'New', 'Follow-up', 'Article', 'Opens', 'Replies'].map((h) => (
                    <div key={h} className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      {h}
                    </div>
                  ))}
                </div>

                {/* Rows */}
                {activeDays.map((day) => {
                  const daySent = day.newOutreach + day.followup + day.article;
                  return (
                    <div
                      key={day.date}
                      className="grid grid-cols-8 gap-2 px-4 py-2.5 border-b border-slate-700/40 last:border-0 hover:bg-slate-800/30 transition-colors min-w-[640px]"
                    >
                      <div className="text-xs text-slate-300 font-medium">{fmtDate(day.date)}</div>
                      <div className={`text-xs font-bold ${day.searches > 0 ? 'text-sky-400' : 'text-slate-600'}`}>
                        {day.searches > 0 ? day.searches : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.braveCalls > 0 ? 'text-sky-300' : 'text-slate-600'}`}>
                        {day.braveCalls > 0 ? day.braveCalls : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.newOutreach > 0 ? 'text-teal-400' : 'text-slate-600'}`}>
                        {day.newOutreach > 0 ? day.newOutreach : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.followup > 0 ? 'text-cyan-400' : 'text-slate-600'}`}>
                        {day.followup > 0 ? day.followup : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.article > 0 ? 'text-violet-400' : 'text-slate-600'}`}>
                        {day.article > 0 ? day.article : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.opens > 0 ? 'text-amber-400' : 'text-slate-600'}`}>
                        {day.opens > 0 ? `${day.opens} (${pct(day.opens, daySent)})` : '—'}
                      </div>
                      <div className={`text-xs font-bold ${day.replies > 0 ? 'text-emerald-400' : 'text-slate-600'}`}>
                        {day.replies > 0 ? day.replies : '—'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
