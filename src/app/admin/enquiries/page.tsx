'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Search, Mail, Phone, Inbox, MapPin, Package, Tag } from 'lucide-react';
import type { Enquiry } from '@/types';
import { CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';

const STATUSES: Enquiry['status'][] = ['New', 'Contacted', 'In Progress', 'Resolved'];

const STATUS_STYLES: Record<Enquiry['status'], string> = {
  New: 'bg-teal-500/15 text-teal-400',
  Contacted: 'bg-sky-500/10 text-sky-400',
  'In Progress': 'bg-amber-500/10 text-amber-400',
  Resolved: 'bg-emerald-500/10 text-emerald-400',
};

const TYPE_LABELS: Record<Enquiry['type'], string> = {
  product: 'Product',
  callback: 'Callback',
  bulk: 'Bulk / Institutional',
  general: 'General',
};

export default function AdminEnquiriesPage() {
  const { showToast } = useToast();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Enquiry['status']>('all');

  useEffect(() => {
    CMSService.getEnquiries()
      .then(setEnquiries)
      .finally(() => setLoading(false));
  }, []);

  const changeStatus = async (id: string, status: Enquiry['status']) => {
    await CMSService.updateEnquiryStatus(id, status);
    setEnquiries((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    showToast(`Marked as ${status}`, 'success');
  };

  const filtered = enquiries.filter((e) => {
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q) || e.message.toLowerCase().includes(q);
    }
    return true;
  });

  const newCount = enquiries.filter((e) => e.status === 'New').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Enquiries ({enquiries.length})
          {newCount > 0 && (
            <span className="ml-2 align-middle px-2 py-0.5 rounded-full bg-teal-500 text-slate-950 text-xs font-bold">
              {newCount} new
            </span>
          )}
        </h1>
        <p className="text-xs text-slate-400 mt-1">Leads and support requests submitted from the contact page.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1">
          <input
            type="search"
            placeholder="Search by name, email, message…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 focus:outline-hidden focus:border-teal-500"
          />
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
        >
          <option value="all">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center py-20 text-slate-500">
          <Inbox className="w-8 h-8 mb-2" />
          No enquiries found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((e) => (
            <div key={e.id} className="bg-slate-950 border border-slate-800 rounded-3xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-white">{e.name}</span>
                    {e.serviceType && (
                      <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-bold">
                        {e.serviceType === 'rental' ? 'Rental' : 'Service & Repair'}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 text-[10px] font-bold">
                      {TYPE_LABELS[e.type]}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${STATUS_STYLES[e.status]}`}>
                      {e.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-4 mt-1.5 text-[11px] text-slate-400">
                    <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1 hover:text-teal-400">
                      <Mail className="w-3 h-3" /> {e.email}
                    </a>
                    <a href={`tel:${e.phone}`} className="inline-flex items-center gap-1 hover:text-teal-400">
                      <Phone className="w-3 h-3" /> {e.phone}
                    </a>
                    {e.productName && <span className="text-slate-500">Re: {e.productName}</span>}
                  </div>
                  {(e.city || e.equipmentCategory || e.brandModel) && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {e.city && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-slate-300 text-[10px]">
                          <MapPin className="w-3 h-3 text-slate-500" /> {e.city}
                        </span>
                      )}
                      {e.equipmentCategory && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-slate-300 text-[10px]">
                          <Package className="w-3 h-3 text-slate-500" /> {e.equipmentCategory}
                        </span>
                      )}
                      {e.brandModel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 text-slate-300 text-[10px]">
                          <Tag className="w-3 h-3 text-slate-500" /> {e.brandModel}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">{e.message}</p>
                  <p className="text-[10px] text-slate-600 mt-2">{new Date(e.createdAt).toLocaleString('en-IN')}</p>
                </div>
                <select
                  value={e.status}
                  onChange={(ev) => changeStatus(e.id, ev.target.value as Enquiry['status'])}
                  className="shrink-0 px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-slate-200 font-semibold focus:outline-hidden"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
