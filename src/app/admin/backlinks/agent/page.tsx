'use client';

import React, { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, RefreshCw, CheckCircle2, AlertTriangle, XCircle,
  Bot, Activity, Loader2,
} from 'lucide-react';

interface Check {
  id: string;
  label: string;
  status: 'ok' | 'warn' | 'error';
  detail: string;
}

interface Metrics {
  campaigns: { active: number; paused: number; total: number };
  prospects: Record<string, number>;
  emailsLast7Days: number;
  opensLast7Days: number;
  repliesLast7Days: number;
  articlesSentLast7Days: number;
  linksEarned: number;
}

interface CronLog {
  id: string;
  task: string;
  status: 'ok' | 'error';
  message: string;
  createdAt: string;
}

interface HealthReport {
  checkedAt: string;
  summary: string;
  checks: Check[];
  metrics: Metrics;
  recentLogs: CronLog[];
}

const STATUS_STAGE_ORDER = [
  'discovered', 'email_found', 'emailed', 'followed_up',
  'replied', 'article_sent', 'linked', 'rejected',
];

const STAGE_LABELS: Record<string, string> = {
  discovered: 'Discovered',
  email_found: 'Email Found',
  emailed: 'Emailed',
  followed_up: 'Followed Up',
  replied: 'Replied',
  article_sent: 'Article Sent',
  linked: 'Linked',
  rejected: 'Rejected',
};

function StatusIcon({ status }: { status: 'ok' | 'warn' | 'error' }) {
  if (status === 'ok') return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  if (status === 'warn') return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
  return <XCircle className="w-4 h-4 text-rose-400 shrink-0" />;
}

function CheckRow({ check }: { check: Check }) {
  const border = check.status === 'ok'
    ? 'border-emerald-500/20 bg-emerald-500/5'
    : check.status === 'warn'
      ? 'border-amber-500/20 bg-amber-500/5'
      : 'border-rose-500/20 bg-rose-500/5';

  return (
    <div className={`flex items-start gap-3 p-3 rounded-xl border ${border}`}>
      <StatusIcon status={check.status} />
      <div className="min-w-0">
        <div className="text-xs font-bold text-white">{check.label}</div>
        <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{check.detail}</div>
      </div>
    </div>
  );
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export default function AgentPage() {
  const [report, setReport] = useState<HealthReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runCheck = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/bl/agent');
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      setReport(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  const overall = report
    ? report.checks.some((c) => c.status === 'error')
      ? 'error'
      : report.checks.some((c) => c.status === 'warn')
        ? 'warn'
        : 'ok'
    : null;

  const overallColor = overall === 'ok'
    ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
    : overall === 'warn'
      ? 'text-amber-400 border-amber-500/30 bg-amber-500/5'
      : 'text-rose-400 border-rose-500/30 bg-rose-500/5';

  const overallLabel = overall === 'ok' ? 'All Systems Healthy'
    : overall === 'warn' ? 'Needs Attention'
      : 'Issues Detected';

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-violet-500/15 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Pipeline Monitor</h1>
            <p className="text-xs text-slate-400">AI agent watching your backlink flow</p>
          </div>
        </div>
        <button
          type="button"
          onClick={runCheck}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-60 text-white text-sm font-black transition-colors"
        >
          {loading
            ? <><Loader2 className="w-4 h-4 animate-spin" /> Checking…</>
            : <><RefreshCw className="w-4 h-4" /> Run Health Check</>}
        </button>
      </div>

      {/* Idle state */}
      {!report && !loading && !error && (
        <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-16 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
            <Activity className="w-7 h-7 text-slate-500" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white mb-1">Ready to check</h2>
            <p className="text-sm text-slate-400 max-w-sm">
              Click Run Health Check and the AI agent will scan every stage of your backlink pipeline and report any issues.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {report && (
        <>
          {/* Overall status */}
          <div className={`flex items-center gap-3 p-4 rounded-2xl border ${overallColor}`}>
            <StatusIcon status={overall!} />
            <div className="flex-1 min-w-0">
              <div className="font-black text-sm">{overallLabel}</div>
              <div className="text-[11px] opacity-70 mt-0.5">Checked {fmt(report.checkedAt)}</div>
            </div>
          </div>

          {/* AI summary */}
          <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Bot className="w-4 h-4 text-violet-400" />
              <span className="text-xs font-extrabold text-violet-400 uppercase tracking-wider">AI Analysis</span>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{report.summary}</p>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Sent (7d)', value: report.metrics.emailsLast7Days, color: 'text-teal-400' },
              { label: 'Opens (7d)', value: report.metrics.opensLast7Days, color: 'text-amber-400' },
              { label: 'Replies (7d)', value: report.metrics.repliesLast7Days, color: 'text-emerald-400' },
              { label: 'Links Earned', value: report.metrics.linksEarned, color: 'text-violet-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
                <div className={`text-2xl font-black ${color}`}>{value}</div>
                <div className="text-xs text-slate-400 mt-0.5">{label}</div>
              </div>
            ))}
          </div>

          {/* Checks */}
          <div>
            <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Pipeline Checks</h2>
            <div className="space-y-2">
              {report.checks.map((check) => (
                <CheckRow key={check.id} check={check} />
              ))}
            </div>
          </div>

          {/* Prospect funnel */}
          {Object.keys(report.metrics.prospects).length > 0 && (
            <div>
              <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Prospect Funnel</h2>
              <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">
                {STATUS_STAGE_ORDER.filter((s) => (report.metrics.prospects[s] ?? 0) > 0).map((stage) => {
                  const count = report.metrics.prospects[stage] ?? 0;
                  const total = Object.values(report.metrics.prospects).reduce((a, b) => a + b, 0);
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <div key={stage} className="flex items-center gap-3 px-4 py-2.5 border-b border-slate-700/50 last:border-0">
                      <div className="w-24 text-[11px] font-bold text-slate-400 shrink-0">{STAGE_LABELS[stage]}</div>
                      <div className="flex-1 bg-slate-700/40 rounded-full h-1.5 overflow-hidden">
                        <div
                          className="h-full bg-teal-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-8 text-right text-xs font-black text-white shrink-0">{count}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Cron logs */}
          {report.recentLogs && report.recentLogs.length > 0 && (
            <div>
              <h2 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider mb-3">Cron Run History</h2>
              <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">
                {report.recentLogs.map((log) => (
                  <div key={log.id} className="flex items-start gap-3 px-4 py-2.5 border-b border-slate-700/50 last:border-0">
                    <div className={`mt-1 w-2 h-2 rounded-full shrink-0 ${log.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] font-bold text-white">{log.task}</span>
                      <span className="text-[11px] text-slate-500 ml-2">{fmt(log.createdAt)}</span>
                      {log.status === 'error' && (
                        <div className="text-[11px] text-rose-400 mt-0.5 break-all leading-relaxed">{log.message}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
