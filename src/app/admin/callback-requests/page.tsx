'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Search, Phone, PhoneCall, Pencil, Trash2, X, Bell } from 'lucide-react';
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

  const [editRequest, setEditRequest] = useState<CallbackRequest | null>(null);
  const [editForm, setEditForm] = useState({ name: '', mobile: '', productInterest: '', status: 'New' as CallbackRequest['status'] });
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [notifyingId, setNotifyingId] = useState<string | null>(null);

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

  const openEdit = (r: CallbackRequest) => {
    setEditRequest(r);
    setEditForm({ name: r.name, mobile: r.mobile, productInterest: r.productInterest ?? '', status: r.status });
  };

  const handleSaveEdit = async () => {
    if (!editRequest) return;
    setSavingEdit(true);
    try {
      const updated = await CallbackRequestService.update(editRequest.id, {
        name: editForm.name.trim(),
        mobile: editForm.mobile.trim(),
        productInterest: editForm.productInterest.trim() || undefined,
        status: editForm.status,
      });
      if (updated) setRequests((prev) => prev.map((r) => (r.id === editRequest.id ? updated : r)));
      showToast('Request updated.', 'success');
      setEditRequest(null);
    } catch {
      showToast('Failed to update request.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await CallbackRequestService.delete(id);
      setRequests((prev) => prev.filter((r) => r.id !== id));
      showToast('Request deleted.', 'success');
    } catch {
      showToast('Failed to delete request.', 'error');
    } finally {
      setDeleting(false);
      setConfirmDeleteId(null);
    }
  };

  const handleResendNotify = async (id: string) => {
    setNotifyingId(id);
    try {
      await CallbackRequestService.resendNotification(id);
      showToast('Notification re-sent to admin.', 'success');
    } catch {
      showToast('Failed to send notification.', 'error');
    } finally {
      setNotifyingId(null);
    }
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
                <th className="px-4 py-3 text-left">Change Status</th>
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
                  <td className="px-4 py-3 text-slate-500 hidden md:table-cell whitespace-nowrap">
                    <div>{new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</div>
                    <div className="text-[10px] text-slate-600">{new Date(r.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })} IST</div>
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
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleResendNotify(r.id)}
                        disabled={notifyingId === r.id}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-amber-500/15 text-slate-500 hover:text-amber-400 border border-slate-800 hover:border-amber-500/30 disabled:opacity-40"
                        title="Re-send admin notification"
                      >
                        {notifyingId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bell className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(r)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400 border border-slate-800"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {confirmDeleteId === r.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={deleting}
                            onClick={() => handleDelete(r.id)}
                            className="py-1 px-2 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-[10px] border border-rose-500/30 disabled:opacity-40"
                          >
                            {deleting ? '…' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="py-1 px-2 rounded-lg bg-slate-800 text-slate-400 font-bold text-[10px] border border-slate-700"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(r.id)}
                          className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-500/15 text-slate-500 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full text-white space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h2 className="text-base font-bold">Edit Callback Request</h2>
              <button type="button" onClick={() => setEditRequest(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Mobile</label>
                <input
                  type="tel"
                  value={editForm.mobile}
                  onChange={(e) => setEditForm((f) => ({ ...f, mobile: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Product Interest</label>
                <input
                  type="text"
                  value={editForm.productInterest}
                  onChange={(e) => setEditForm((f) => ({ ...f, productInterest: e.target.value }))}
                  placeholder="optional"
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">Status</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value as CallbackRequest['status'] }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-none"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button type="button" onClick={() => setEditRequest(null)} className="px-4 py-2 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs">Cancel</button>
              <button
                type="button"
                disabled={savingEdit}
                onClick={handleSaveEdit}
                className="px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
              >
                {savingEdit ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
