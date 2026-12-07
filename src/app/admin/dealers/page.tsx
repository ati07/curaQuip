'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Store, Plus, Loader2, Users, CheckCircle2, PauseCircle,
  Archive, MapPin, ExternalLink, Trash2, Target, Bot,
} from 'lucide-react';

interface Campaign {
  id: string;
  name: string;
  city: string;
  productCategory: string;
  status: string;
  createdAt: string;
  _count: { prospects: number };
}

const CITY_LABELS: Record<string, string> = {
  mumbai: 'Mumbai', pune: 'Pune', lucknow: 'Lucknow',
};

const CATEGORY_LABELS: Record<string, string> = {
  oxygen_concentrator: 'Oxygen Concentrator',
  cpap_bipap: 'CPAP / BiPAP',
  nebulizer: 'Nebulizer',
  all: 'All Medical Equipment',
};

function StatusBadge({ status }: { status: string }) {
  if (status === 'active')
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <CheckCircle2 className="w-3 h-3" /> Active
      </span>
    );
  if (status === 'paused')
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
        <PauseCircle className="w-3 h-3" /> Paused
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-700">
      <Archive className="w-3 h-3" /> Done
    </span>
  );
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function DealersPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/dealer/campaigns');
      setCampaigns(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const deleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Delete campaign "${name}"? This will also delete all prospects and emails.`)) return;
    setDeleting(id);
    try {
      await fetch(`/api/dealer/campaigns/${id}`, { method: 'DELETE' });
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center">
            <Store className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Dealer Campaign</h1>
            <p className="text-xs text-slate-400">Outreach to local dealers for repair referral partnerships</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/dealers/agent"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <Bot className="w-4 h-4" /> Monitor
          </Link>
          <Link
            href="/admin/dealers/referrals"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <Users className="w-4 h-4" /> Referrals
          </Link>
          <Link
            href="/admin/dealers/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-black transition-colors"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </Link>
        </div>
      </div>

      {/* Stats */}
      {!loading && campaigns.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Campaigns', value: campaigns.length },
            { label: 'Active', value: campaigns.filter((c) => c.status === 'active').length },
            { label: 'Total Dealers', value: campaigns.reduce((s, c) => s + c._count.prospects, 0) },
            { label: 'Cities', value: new Set(campaigns.map((c) => c.city)).size },
          ].map(({ label, value }) => (
            <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
              <div className="text-2xl font-black text-white">{value}</div>
              <div className="text-xs text-slate-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Campaign list */}
      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-12 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading campaigns…
        </div>
      ) : campaigns.length === 0 ? (
        <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-12 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center">
            <Target className="w-7 h-7 text-slate-500" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white mb-1">No campaigns yet</h2>
            <p className="text-sm text-slate-400 max-w-md">
              Create a campaign for a city and product category. The AI will find dealers, scrape contact info, and draft partnership pitch emails.
            </p>
          </div>
          <Link
            href="/admin/dealers/new"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-black transition-colors"
          >
            <Plus className="w-4 h-4" /> Create First Campaign
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {campaigns.map((c) => (
            <div
              key={c.id}
              className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 flex items-center gap-4 flex-wrap hover:border-slate-600 transition-colors"
            >
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-white truncate">{c.name}</span>
                  <StatusBadge status={c.status} />
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-400 border border-teal-500/20">
                    {CATEGORY_LABELS[c.productCategory] ?? c.productCategory}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{CITY_LABELS[c.city] ?? c.city}</span>
                  <span>{c._count.prospects} dealer{c._count.prospects !== 1 ? 's' : ''}</span>
                  <span>Created {fmt(c.createdAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/admin/dealers/${c.id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs font-bold border border-teal-500/20 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </Link>
                <button
                  type="button"
                  onClick={() => deleteCampaign(c.id, c.name)}
                  disabled={deleting === c.id}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                >
                  {deleting === c.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
