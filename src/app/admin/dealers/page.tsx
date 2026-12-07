'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Store, Plus, Loader2, Users, Mail, CheckCircle2, PauseCircle,
  Archive, MapPin, ChevronRight,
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

  useEffect(() => {
    fetch('/api/dealer/campaigns')
      .then((r) => r.json())
      .then((data) => { setCampaigns(Array.isArray(data) ? data : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 px-4 py-8">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Store className="w-5 h-5 text-violet-400" />
              <h1 className="text-xl font-bold text-white">Dealer Campaign</h1>
            </div>
            <p className="text-sm text-slate-400">Outreach to local medical equipment dealers for repair referral partnerships</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/dealers/referrals"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition-colors"
            >
              <Users className="w-4 h-4" />
              Referrals
            </Link>
            <Link
              href="/admin/dealers/new"
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-violet-600 text-white hover:bg-violet-500 transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Campaign
            </Link>
          </div>
        </div>

        {/* Campaign List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
          </div>
        ) : campaigns.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <Store className="w-10 h-10 mx-auto mb-3 text-slate-700" />
            <p className="text-sm">No campaigns yet. Create one to start outreach.</p>
            <Link href="/admin/dealers/new" className="mt-4 inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 text-sm">
              <Plus className="w-4 h-4" /> New Campaign
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {campaigns.map((c) => (
              <Link
                key={c.id}
                href={`/admin/dealers/${c.id}`}
                className="flex items-center justify-between p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-violet-500/40 transition-all group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold text-white truncate">{c.name}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{CITY_LABELS[c.city] ?? c.city}</span>
                    <span>{CATEGORY_LABELS[c.productCategory] ?? c.productCategory}</span>
                    <span className="flex items-center gap-1"><Users className="w-3 h-3" />{c._count.prospects} dealers</span>
                    <span>Created {fmt(c.createdAt)}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-violet-400 transition-colors flex-shrink-0 ml-3" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
