'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Loader2, ScrollText, XCircle } from 'lucide-react';

interface CronLog {
  id: string;
  task: string;
  status: 'ok' | 'error';
  message: string;
  createdAt: string;
}

interface LogsResponse {
  logs: CronLog[];
  nextCursor: string | null;
  total: number;
}

type Filter = 'all' | 'bl-send' | 'bl-agent' | 'bl-followups' | 'errors';

const TASK_COLORS: Record<string, string> = {
  'bl-send':      'bg-teal-500/10 text-teal-400 border-teal-500/20',
  'bl-agent':     'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'bl-followups': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
};

function taskColor(task: string) {
  return TASK_COLORS[task] ?? 'bg-slate-700/50 text-slate-400 border-slate-600';
}

function parseMessage(raw: string): React.ReactNode {
  try {
    const obj = JSON.parse(raw) as Record<string, unknown>;
    const pairs = Object.entries(obj)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => (
        <span key={k} className="inline-flex items-center gap-1 mr-3">
          <span className="text-slate-500">{k}:</span>
          <span className={typeof v === 'number' && (v as number) > 0 ? 'text-white font-bold' : 'text-slate-400'}>
            {String(v)}
          </span>
        </span>
      ));
    return pairs.length > 0 ? <span>{pairs}</span> : <span className="text-slate-500 italic">no details</span>;
  } catch {
    return <span className="text-slate-300 leading-relaxed break-all">{raw}</span>;
  }
}

function fmtRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function fmtAbsolute(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function LogsPage() {
  const [filter, setFilter] = useState<Filter>('all');
  const [logs, setLogs] = useState<CronLog[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchLogs = useCallback(async (f: Filter, cursorParam: string | null, append: boolean) => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    append ? setLoadingMore(true) : setLoading(true);
    setError(null);

    const params = new URLSearchParams({ limit: '60' });
    if (f === 'errors') params.set('errors', '1');
    else if (f !== 'all') params.set('task', f);
    if (cursorParam) params.set('cursor', cursorParam);

    try {
      const res = await fetch(`/api/bl/logs?${params}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`Server returned ${res.status}`);
      const data: LogsResponse = await res.json();
      setLogs((prev) => append ? [...prev, ...data.logs] : data.logs);
      setCursor(data.nextCursor);
      setTotal(data.total);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError(e instanceof Error ? e.message : 'Failed to load logs');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    setLogs([]);
    setCursor(null);
    setTotal(null);
    fetchLogs(filter, null, false);
  }, [filter, fetchLogs]);

  const FILTERS: { label: string; value: Filter }[] = [
    { label: 'All', value: 'all' },
    { label: 'bl-send', value: 'bl-send' },
    { label: 'bl-agent', value: 'bl-agent' },
    { label: 'bl-followups', value: 'bl-followups' },
    { label: 'Errors only', value: 'errors' },
  ];

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-700/60 flex items-center justify-center shrink-0">
            <ScrollText className="w-4 h-4 text-slate-300" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Campaign Logs</h1>
            <p className="text-xs text-slate-400">
              {total !== null ? `${total} cron run${total !== 1 ? 's' : ''} recorded` : 'All cron activity'}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {FILTERS.map(({ label, value }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              filter === value
                ? value === 'errors'
                  ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                  : 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                : 'bg-slate-800/60 text-slate-400 border-slate-700 hover:border-slate-600 hover:text-white'
            }`}
          >
            {value === 'errors' && <XCircle className="w-3 h-3 inline mr-1 -mt-px" />}
            {label}
          </button>
        ))}
      </div>

      {/* Loading initial */}
      {loading && (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-12 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading logs…
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && logs.length === 0 && (
        <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-16 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center">
            <ScrollText className="w-5 h-5 text-slate-500" />
          </div>
          <div>
            <p className="text-sm font-bold text-white mb-1">No logs found</p>
            <p className="text-xs text-slate-500">
              {filter !== 'all' ? 'Try a different filter or wait for the next cron run.' : 'Cron logs will appear here after the pipeline runs.'}
            </p>
          </div>
        </div>
      )}

      {/* Log list */}
      {!loading && logs.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl overflow-hidden">
          {logs.map((log, i) => (
            <div
              key={log.id}
              className={`flex items-start gap-3 px-4 py-3 ${i < logs.length - 1 ? 'border-b border-slate-700/50' : ''}`}
            >
              {/* Status dot */}
              <div className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${log.status === 'ok' ? 'bg-emerald-400' : 'bg-rose-400'}`} />

              {/* Content */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${taskColor(log.task)}`}>
                    {log.task}
                  </span>
                  <span className="text-[11px] text-slate-500" title={fmtAbsolute(log.createdAt)}>
                    {fmtAbsolute(log.createdAt)}
                  </span>
                  <span className="text-[11px] text-slate-600">
                    ({fmtRelative(log.createdAt)})
                  </span>
                </div>
                <div className={`text-[11px] leading-relaxed ${log.status === 'error' ? 'text-rose-400' : 'text-slate-400'}`}>
                  {parseMessage(log.message)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Load more */}
      {cursor && !loading && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => fetchLogs(filter, cursor, true)}
            disabled={loadingMore}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600 transition-colors disabled:opacity-50"
          >
            {loadingMore
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Loading…</>
              : <><ChevronDown className="w-4 h-4" /> Load more</>}
          </button>
        </div>
      )}
    </div>
  );
}
