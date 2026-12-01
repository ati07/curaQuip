'use client';

import React, { useEffect, useState } from 'react';
import { Activity, Globe, LayoutDashboard, Search, RefreshCw, Loader2, MapPin } from 'lucide-react';
import { ActivityLogService, type ActivityLogEntry } from '@/services';

const EVENT_LABELS: Record<string, string> = {
  CALLBACK_REQUEST: 'Callback Request',
  ORDER_PLACED: 'Order Placed',
  ORDER_STATUS_UPDATED: 'Order Status',
  REPAIR_BOOKED: 'Repair Booked',
  REPAIR_STATUS_UPDATED: 'Repair Status',
  RENTAL_STATUS_UPDATED: 'Rental Status',
  RENTAL_EXTENDED: 'Rental Extended',
  PAYMENT_LINK_GENERATED: 'Payment Link',
  WHATSAPP_CLICK: 'WhatsApp Click',
};

const EVENT_COLORS: Record<string, string> = {
  CALLBACK_REQUEST: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  ORDER_PLACED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  ORDER_STATUS_UPDATED: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  REPAIR_BOOKED: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  REPAIR_STATUS_UPDATED: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  RENTAL_STATUS_UPDATED: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  RENTAL_EXTENDED: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  PAYMENT_LINK_GENERATED: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  WHATSAPP_CLICK: 'bg-green-500/15 text-green-400 border-green-500/30',
};

const SOURCE_STYLES = {
  website: 'bg-purple-500/10 text-purple-400 border border-purple-500/20',
  dashboard: 'bg-slate-700/50 text-slate-300 border border-slate-600',
};

function fmt(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

export default function AdminLogsPage() {
  const [logs, setLogs] = useState<ActivityLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'website' | 'dashboard'>('all');
  const [eventFilter, setEventFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const data = await ActivityLogService.getAll({ limit: 500 });
      setLogs(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const eventTypes = ['all', ...Array.from(new Set(logs.map((l) => l.event)))];

  const filtered = logs.filter((l) => {
    if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
    if (eventFilter !== 'all' && l.event !== eventFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        l.message.toLowerCase().includes(q) ||
        (l.actorName ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const websiteCount = logs.filter((l) => l.source === 'website').length;
  const dashboardCount = logs.filter((l) => l.source === 'dashboard').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-2">
            <Activity className="w-6 h-6 text-teal-400" />
            Activity Logs
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            All significant events from the customer website and admin dashboard.
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs border border-slate-700 self-start sm:self-auto disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Refresh
        </button>
      </div>

      {/* Summary chips */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <Globe className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-slate-400">Website</span>
          <strong className="text-white">{websiteCount}</strong>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <LayoutDashboard className="w-3.5 h-3.5 text-teal-400" />
          <span className="text-slate-400">Dashboard</span>
          <strong className="text-white">{dashboardCount}</strong>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs">
          <Activity className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-400">Total</span>
          <strong className="text-white">{logs.length}</strong>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search message or actor…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder:text-slate-500 text-xs focus:outline-none focus:border-teal-500"
          />
        </div>

        <div className="flex gap-2">
          {(['all', 'website', 'dashboard'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setSourceFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors capitalize ${
                sourceFilter === s ? 'bg-teal-500 text-slate-950' : 'text-slate-400 bg-slate-950 border border-slate-800 hover:text-white'
              }`}
            >
              {s === 'all' ? 'All Sources' : s}
            </button>
          ))}
        </div>

        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs focus:outline-none focus:border-teal-500"
        >
          {eventTypes.map((e) => (
            <option key={e} value={e}>
              {e === 'all' ? 'All Events' : (EVENT_LABELS[e] ?? e)}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <Activity className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No activity logs yet.</p>
          <p className="text-xs mt-1 text-slate-600">Events will appear here as customers and admins take actions.</p>
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Source</th>
                <th className="px-4 py-3 text-left">Event</th>
                <th className="px-4 py-3 text-left">Message</th>
                <th className="px-4 py-3 text-left hidden lg:table-cell">Location</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((log) => (
                <tr key={log.id} className="hover:bg-slate-900/60 transition-colors">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap font-mono text-[10px]">
                    {fmt(log.createdAt)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${SOURCE_STYLES[log.source as keyof typeof SOURCE_STYLES] ?? SOURCE_STYLES.dashboard}`}>
                      {log.source === 'website'
                        ? <Globe className="w-2.5 h-2.5" />
                        : <LayoutDashboard className="w-2.5 h-2.5" />}
                      {log.source}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${EVENT_COLORS[log.event] ?? 'bg-slate-700/40 text-slate-400 border-slate-700'}`}>
                      {EVENT_LABELS[log.event] ?? log.event}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-300 max-w-xs truncate">{log.message}</td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    {(() => {
                      const m = log.metadata as Record<string, string> | null;
                      const city = m?.city;
                      const country = m?.country;
                      if (!city && !country) return <span className="text-slate-700">—</span>;
                      return (
                        <span className="inline-flex items-center gap-1 text-slate-400 text-[11px]">
                          <MapPin className="w-3 h-3 text-slate-600 shrink-0" />
                          {[city, country].filter(Boolean).join(', ')}
                        </span>
                      );
                    })()}
                  </td>
                  <td className="px-4 py-3 text-slate-500 hidden md:table-cell">
                    {log.actorName ?? <span className="text-slate-700">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="px-4 py-3 border-t border-slate-800 text-[10px] text-slate-600">
            Showing {filtered.length} of {logs.length} entries (latest 500)
          </div>
        </div>
      )}
    </div>
  );
}
