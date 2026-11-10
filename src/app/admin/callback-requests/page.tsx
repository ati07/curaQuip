'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Search, Phone, PhoneCall } from 'lucide-react';
import type { CallbackRequest } from '@/types';
import { CallbackRequestService } from '@/services';
import { useToast } from '@/context/ToastContext';

const STATUSES: CallbackRequest['status'][] = ['New', 'Contacted', 'Resolved'];

const STATUS_STYLES: Record<CallbackRequest['status'], string> = {
  New: 'bg-teal-500/15 text-teal-400',
  Contacted: 'bg-sky-500/10 text-sky-400',
  Resolved: 'bg-emerald-500/10 text-emerald-400',
};

export default function AdminCallbackRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CallbackRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CallbackRequest['status']>('all');

  useEffect(() => {
    CallbackRequestService.getAll()
      .then(setRequests)
      .finally(() => setLoading(false));
  }, []);

  const changeStatus = async (id: string, status: CallbackRequest['status']) => {
    await CallbackRequestService.updateStatus(id, status);
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    showToast(`Marked as ${status}`, 'success');
  };

  const filtered = requests.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        r.name.toLowerCase().includes(q) ||
        r.mobile.includes(q) ||
        (r.productInterest ?? '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const newCount = requests.filter((r) => r.status === 'New').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Callback Requests ({requests.length})
          {newCount > 0 && (
            <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-500/20 text-teal-300 border border-teal-500/30">
              {newCount} New
            </span>
          )}
        </h1>
        <p className="text-xs text-slate-400 mt-1">Leads who requested a callback via the popup.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, mobile, or interest…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white placeholder:text-slate-500 text-xs focus:outline-none focus:border-teal-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {(['all', ...STATUSES] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === s ? 'bg-teal-500 text-slate-950' : 'text-slate-400 bg-slate-950 border border-slate-800 hover:text-white'
              }`}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
      </div>

      {/* Table / cards */}
      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-slate-500">
          <PhoneCall className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No callback requests found.</p>
        </div>
      ) : (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Mobile</th>
                <th className="px-4 py-3 text-left hidden sm:table-cell">Interest</th>
                <th className="px-4 py-3 text-left hidden md:table-cell">Date</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-slate-900/60 transition-colors">
                  <td className="px-4 py-3 font-semibold text-white">{r.name}</td>
                  <td className="px-4 py-3">
                    <a
                      href={`tel:${r.mobile}`}
                      className="inline-flex items-center gap-1 text-teal-400 hover:text-teal-300 font-mono"
                    >
                      <Phone className="w-3 h-3" />
                      {r.mobile}
                    </a>
                  </td>
                  <td className="px-4 py-3 text-slate-400 hidden sm:table-cell">
                    {r.productInterest || <span className="text-slate-600">—</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-500 hidden md:table-cell">
                    {new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_STYLES[r.status]}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => changeStatus(r.id, e.target.value as CallbackRequest['status'])}
                      className="bg-slate-900 border border-slate-700 text-slate-300 rounded-lg px-2 py-1 text-[10px] focus:outline-none focus:border-teal-500"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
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
