'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Users, Loader2, Plus, ChevronDown, Phone, Store, CheckCircle2 } from 'lucide-react';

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
  dealer: { businessName: string; city: string | null; contactEmail: string | null; phone: string | null };
}

const STATUS_COLORS: Record<string, string> = {
  pending:     'text-amber-400 bg-amber-500/10 border-amber-500/30',
  contacted:   'text-blue-400 bg-blue-500/10 border-blue-500/30',
  in_progress: 'text-violet-400 bg-violet-500/10 border-violet-500/30',
  completed:   'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  cancelled:   'text-slate-500 bg-slate-800 border-slate-700',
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

export default function ReferralsPage() {
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editJobValue, setEditJobValue] = useState('');
  const [saving, setSaving] = useState(false);

  function load() {
    setLoading(true);
    fetch('/api/dealer/referrals')
      .then((r) => r.json())
      .then((data) => { setReferrals(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function saveEdit(id: string) {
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
  }

  const filtered = referrals.filter((r) => statusFilter === 'all' || r.status === statusFilter);

  const totalValue = referrals.filter((r) => r.status === 'completed' && r.jobValue).reduce((s, r) => s + (r.jobValue ?? 0), 0);
  const totalEarning = referrals.filter((r) => r.status === 'completed' && r.dealerEarning).reduce((s, r) => s + (r.dealerEarning ?? 0), 0);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 px-4 py-8">
      <div className="max-w-5xl mx-auto">

        <Link href="/admin/dealers" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 mb-6">
          <ArrowLeft className="w-3.5 h-3.5" /> All Campaigns
        </Link>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-violet-400" />
            <h1 className="text-xl font-bold text-white">Referral Tracking</h1>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          {[
            { label: 'Total Referrals', value: referrals.length },
            { label: 'Completed', value: referrals.filter((r) => r.status === 'completed').length },
            { label: 'Total Job Value', value: totalValue ? `₹${totalValue.toLocaleString('en-IN')}` : '—' },
            { label: 'Dealer Earnings', value: totalEarning ? `₹${totalEarning.toLocaleString('en-IN')}` : '—' },
          ].map((card) => (
            <div key={card.label} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
              <p className="text-xs text-slate-500 mb-1">{card.label}</p>
              <p className="text-xl font-bold text-white">{card.value}</p>
            </div>
          ))}
        </div>

        {/* Status Filter */}
        <div className="flex gap-2 flex-wrap mb-4">
          {['all', 'pending', 'contacted', 'in_progress', 'completed', 'cancelled'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                statusFilter === s
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {s === 'all' ? 'All' : s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            <Users className="w-8 h-8 mx-auto mb-3 text-slate-700" />
            No referrals yet. They appear here when a dealer sends a customer your way.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <div key={r.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white">{r.customerName}</span>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[r.status] ?? 'text-slate-400 bg-slate-800 border-slate-700'}`}>
                        {r.status.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1"><Store className="w-3 h-3" />{r.dealer.businessName}{r.dealer.city ? ` · ${r.dealer.city}` : ''}</span>
                      {r.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{r.phone}</span>}
                      <span>{PRODUCT_LABELS[r.product] ?? r.product} · {JOB_LABELS[r.jobType] ?? r.jobType}</span>
                      <span>{fmt(r.createdAt)}</span>
                    </div>
                    {r.jobValue && (
                      <div className="mt-1.5 flex gap-4 text-xs">
                        <span className="text-slate-300">Job: <span className="text-white font-medium">₹{r.jobValue.toLocaleString('en-IN')}</span></span>
                        {r.dealerEarning && <span className="text-emerald-400">Dealer: ₹{r.dealerEarning.toLocaleString('en-IN')}</span>}
                      </div>
                    )}
                    {r.notes && <p className="mt-1 text-xs text-slate-500 italic">{r.notes}</p>}
                  </div>

                  <button
                    onClick={() => {
                      setEditingId(editingId === r.id ? null : r.id);
                      setEditStatus(r.status);
                      setEditJobValue(r.jobValue ? String(r.jobValue) : '');
                    }}
                    className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1 flex-shrink-0"
                  >
                    Edit <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Inline Edit */}
                {editingId === r.id && (
                  <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-3 items-end">
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Status</label>
                      <select
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value)}
                        className="px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none"
                      >
                        {['pending', 'contacted', 'in_progress', 'completed', 'cancelled'].map((s) => (
                          <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-500 mb-1">Job Value (₹)</label>
                      <input
                        type="number"
                        value={editJobValue}
                        onChange={(e) => setEditJobValue(e.target.value)}
                        placeholder="e.g. 2500"
                        className="w-32 px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none"
                      />
                    </div>
                    <button
                      onClick={() => saveEdit(r.id)}
                      disabled={saving}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs transition-colors disabled:opacity-50"
                    >
                      {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                      Save
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
