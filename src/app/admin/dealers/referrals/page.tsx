'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users, Loader2, Phone, Store, CheckCircle2, ChevronDown } from 'lucide-react';

interface Referral {
  id: string;
  customerName: string;
  phone: string | null;
  product: string;
  jobType: string;
  status: string;
  jobValue: number | null;
  dealerEarning: number | null;
  notes: string | null;
  createdAt: string;
  dealer: { businessName: string; city: string | null };
}

const STATUS_COLORS: Record<string, string> = {
  pending:     'bg-amber-500/10 text-amber-400 border-amber-500/20',
  contacted:   'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  in_progress: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  completed:   'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  cancelled:   'bg-slate-500/10 text-slate-500 border-slate-700',
};

const PRODUCT_LABELS: Record<string, string> = {
  oxygen_concentrator: 'Oxygen Concentrator',
  cpap: 'CPAP / BiPAP',
  nebulizer: 'Nebulizer',
  other: 'Other',
};

const JOB_LABELS: Record<string, string> = {
  repair: 'Repair', service: 'Service', rental: 'Rental', purchase: 'Purchase',
};

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function titleCase(s: string) {
  return s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editJobValue, setEditJobValue] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    fetch('/api/dealer/referrals')
      .then((r) => r.json())
      .then((data) => { setReferrals(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      if (editStatus) payload.status = editStatus;
      if (editJobValue) payload.jobValue = Number(editJobValue);
      await fetch(`/api/dealer/referrals/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setEditingId(null);
      load();
    } finally {
      setSaving(false);
    }
  };

  const filtered = referrals.filter((r) => statusFilter === 'all' || r.status === statusFilter);
  const totalValue = referrals.filter((r) => r.status === 'completed' && r.jobValue).reduce((s, r) => s + (r.jobValue ?? 0), 0);
  const totalEarning = referrals.filter((r) => r.status === 'completed' && r.dealerEarning).reduce((s, r) => s + (r.dealerEarning ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/dealers"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 flex items-center justify-center">
            <Users className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">Referral Tracking</h1>
            <p className="text-xs text-slate-400">Customers referred by dealer partners</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Referrals', value: referrals.length },
          { label: 'Completed', value: referrals.filter((r) => r.status === 'completed').length },
          { label: 'Job Value', value: totalValue ? `₹${totalValue.toLocaleString('en-IN')}` : '—' },
          { label: 'Dealer Earnings', value: totalEarning ? `₹${totalEarning.toLocaleString('en-IN')}` : '—' },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
            <div className="text-2xl font-black text-white">{value}</div>
            <div className="text-xs text-slate-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 flex-wrap">
        {['all', 'pending', 'contacted', 'in_progress', 'completed', 'cancelled'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              statusFilter === s
                ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                : 'border-slate-700 text-slate-400 hover:border-slate-500'
            }`}
          >
            {s === 'all' ? 'All' : titleCase(s)}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-12 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading referrals…
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-12 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
            <Users className="w-7 h-7 text-slate-500" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white mb-1">No referrals yet</h2>
            <p className="text-sm text-slate-400 max-w-md">
              Referrals appear here when a dealer partner sends a customer your way.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <div key={r.id} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-white">{r.customerName}</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[r.status] ?? 'bg-slate-500/10 text-slate-400 border-slate-700'}`}>
                      {titleCase(r.status)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1"><Store className="w-3 h-3" />{r.dealer.businessName}{r.dealer.city ? ` · ${r.dealer.city}` : ''}</span>
                    {r.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{r.phone}</span>}
                    <span>{PRODUCT_LABELS[r.product] ?? r.product} · {JOB_LABELS[r.jobType] ?? r.jobType}</span>
                    <span>{fmt(r.createdAt)}</span>
                  </div>
                  {r.jobValue && (
                    <div className="flex gap-4 text-xs mt-0.5">
                      <span className="text-slate-300">Job: <span className="text-white font-black">₹{r.jobValue.toLocaleString('en-IN')}</span></span>
                      {r.dealerEarning && <span className="text-teal-400 font-black">Dealer: ₹{r.dealerEarning.toLocaleString('en-IN')}</span>}
                    </div>
                  )}
                  {r.notes && <p className="text-[11px] text-slate-500 italic">{r.notes}</p>}
                </div>
                <button
                  onClick={() => {
                    setEditingId(editingId === r.id ? null : r.id);
                    setEditStatus(r.status);
                    setEditJobValue(r.jobValue ? String(r.jobValue) : '');
                  }}
                  className="text-xs text-slate-400 hover:text-white flex items-center gap-1 shrink-0 font-bold"
                >
                  Edit <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Inline Edit */}
              {editingId === r.id && (
                <div className="mt-4 pt-4 border-t border-slate-700 flex flex-wrap gap-4 items-end">
                  <div>
                    <label className="block text-xs text-slate-400 font-bold mb-1.5">Status</label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-teal-500"
                    >
                      {['pending', 'contacted', 'in_progress', 'completed', 'cancelled'].map((s) => (
                        <option key={s} value={s}>{titleCase(s)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 font-bold mb-1.5">Job Value (₹)</label>
                    <input
                      type="number"
                      value={editJobValue}
                      onChange={(e) => setEditJobValue(e.target.value)}
                      placeholder="e.g. 2500"
                      className="w-32 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <button
                    onClick={() => saveEdit(r.id)}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-xs font-black transition-colors"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                    Save
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
