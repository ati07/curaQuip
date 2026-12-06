'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, ExternalLink, CheckCircle2, MessageSquare, XCircle, ChevronDown } from 'lucide-react';

interface Email {
  id: string;
  type: string;
  sentAt: string | null;
  openedAt: string | null;
}

interface Prospect {
  id: string;
  url: string;
  domain: string;
  title: string | null;
  contactEmail: string | null;
  status: string;
  createdAt: string;
  emails: Email[];
  campaign: { id: string; name: string; keyword: string; goal: string };
}

const STAGES = [
  { key: 'discovered', label: 'Discovered', headerCls: 'text-slate-400 border-slate-700', colCls: 'border-slate-700/50' },
  { key: 'email_found', label: 'Email Found', headerCls: 'text-indigo-400 border-indigo-500/30', colCls: 'border-indigo-500/20' },
  { key: 'emailed', label: 'Emailed', headerCls: 'text-teal-400 border-teal-500/30', colCls: 'border-teal-500/20' },
  { key: 'followed_up', label: 'Followed Up', headerCls: 'text-amber-400 border-amber-500/30', colCls: 'border-amber-500/20' },
  { key: 'replied', label: 'Replied', headerCls: 'text-emerald-400 border-emerald-500/30', colCls: 'border-emerald-500/20' },
  { key: 'article_sent', label: 'Article Sent', headerCls: 'text-violet-400 border-violet-500/30', colCls: 'border-violet-500/20' },
  { key: 'linked', label: 'Linked!', headerCls: 'text-emerald-300 border-emerald-400/40', colCls: 'border-emerald-400/30' },
  { key: 'rejected', label: 'Rejected', headerCls: 'text-rose-400 border-rose-500/30', colCls: 'border-rose-500/20' },
] as const;

const GOAL_LABELS: Record<string, string> = {
  guest_post: 'Guest Post',
  link_insert: 'Link Insert',
  resource_page: 'Resource Page',
  broken_link: 'Broken Link',
};

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function ProspectCard({
  prospect,
  onStatus,
  updating,
}: {
  prospect: Prospect;
  onStatus: (id: string, status: string) => void;
  updating: boolean;
}) {
  const sentCount = prospect.emails.filter((e) => e.sentAt).length;
  const opened = prospect.emails.some((e) => e.openedAt);
  const s = prospect.status;

  return (
    <div className="bg-slate-900/70 border border-slate-700/60 rounded-xl p-3 space-y-2 hover:border-slate-600 transition-colors">
      <div className="space-y-0.5">
        <div className="flex items-start justify-between gap-1">
          <span className="text-xs font-bold text-white truncate leading-tight">{prospect.domain}</span>
          <a
            href={prospect.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-slate-500 hover:text-teal-400 transition-colors mt-0.5"
          >
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <Link
          href={`/admin/backlinks/${prospect.campaign.id}`}
          className="text-[10px] text-slate-500 hover:text-teal-400 transition-colors truncate block"
        >
          {prospect.campaign.name}
        </Link>
        {prospect.contactEmail && (
          <div className="text-[10px] text-teal-400 truncate">{prospect.contactEmail}</div>
        )}
      </div>

      {sentCount > 0 && (
        <div className="flex items-center gap-2 text-[10px] text-slate-500">
          <span>{sentCount} sent</span>
          {opened && <span className="text-emerald-400">opened</span>}
        </div>
      )}

      <div className="flex items-center gap-1 flex-wrap">
        {(s === 'emailed' || s === 'followed_up') && (
          <button
            type="button"
            disabled={updating}
            onClick={() => onStatus(prospect.id, 'replied')}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[9px] font-bold border border-emerald-500/20 transition-colors disabled:opacity-40"
          >
            <MessageSquare className="w-2.5 h-2.5" /> Replied
          </button>
        )}
        {(s === 'emailed' || s === 'followed_up' || s === 'replied') && (
          <button
            type="button"
            disabled={updating}
            onClick={() => onStatus(prospect.id, 'linked')}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-[9px] font-bold border border-teal-500/20 transition-colors disabled:opacity-40"
          >
            <CheckCircle2 className="w-2.5 h-2.5" /> Linked
          </button>
        )}
        {s !== 'linked' && s !== 'rejected' && (
          <button
            type="button"
            disabled={updating}
            onClick={() => onStatus(prospect.id, 'rejected')}
            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[9px] font-bold border border-rose-500/20 transition-colors disabled:opacity-40"
          >
            <XCircle className="w-2.5 h-2.5" /> Reject
          </button>
        )}
      </div>
    </div>
  );
}

function CampaignFilter({
  campaigns,
  selected,
  onChange,
}: {
  campaigns: { id: string; name: string }[];
  selected: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-slate-800 border border-slate-700 text-slate-300 text-xs font-bold rounded-xl pl-3 pr-8 py-2 focus:outline-none focus:border-teal-500 cursor-pointer"
      >
        <option value="">All Campaigns</option>
        {campaigns.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
      <ChevronDown className="absolute right-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
    </div>
  );
}

export default function CRMPage() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [campaignFilter, setCampaignFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bl/crm');
      if (res.ok) setProspects(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStatus = async (id: string, status: string) => {
    setUpdating(id);
    try {
      const res = await fetch(`/api/bl/prospects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setProspects((prev) => prev.map((p) => p.id === id ? { ...p, status } : p));
      }
    } finally {
      setUpdating(null);
    }
  };

  const allCampaigns = Array.from(
    new Map(prospects.map((p) => [p.campaign.id, p.campaign])).values()
  );

  const filtered = campaignFilter
    ? prospects.filter((p) => p.campaign.id === campaignFilter)
    : prospects;

  const byStatus = (key: string) => filtered.filter((p) => p.status === key);

  const totalLinked = prospects.filter((p) => p.status === 'linked').length;
  const totalEmailed = prospects.filter((p) => ['emailed', 'followed_up', 'replied', 'linked', 'rejected'].includes(p.status)).length;
  const totalOpened = prospects.flatMap((p) => p.emails).filter((e) => e.openedAt).length;
  const totalSent = prospects.flatMap((p) => p.emails).filter((e) => e.sentAt).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-black text-white">CRM Pipeline</h1>
          <p className="text-xs text-slate-400">All prospects across every campaign</p>
        </div>
        {!loading && (
          <CampaignFilter campaigns={allCampaigns} selected={campaignFilter} onChange={setCampaignFilter} />
        )}
      </div>

      {/* Global stats */}
      {!loading && prospects.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Total Prospects', value: prospects.length, color: 'text-white' },
            { label: 'Emails Sent', value: totalEmailed, color: 'text-teal-400' },
            { label: 'Opens', value: totalSent > 0 ? `${Math.round((totalOpened / totalSent) * 100)}%` : '—', color: 'text-amber-400' },
            { label: 'Links Earned', value: totalLinked, color: 'text-emerald-400' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
              <div className={`text-2xl font-black ${color}`}>{value}</div>
              <div className="text-xs text-slate-400 mt-0.5">{label}</div>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-16 justify-center">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading pipeline…
        </div>
      ) : prospects.length === 0 ? (
        <div className="text-center py-16 text-slate-500 text-sm">
          No prospects yet. Run a campaign to populate the pipeline.
        </div>
      ) : (
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-3 min-w-max">
            {STAGES.map(({ key, label, headerCls, colCls }) => {
              const cards = byStatus(key);
              return (
                <div key={key} className={`w-64 flex flex-col gap-2 border-t-2 pt-3 ${colCls}`}>
                  <div className={`flex items-center justify-between px-1 ${headerCls}`}>
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">{label}</span>
                    <span className="text-[10px] font-bold bg-slate-800 px-1.5 py-0.5 rounded-full">{cards.length}</span>
                  </div>
                  <div className="space-y-2 max-h-[calc(100vh-280px)] overflow-y-auto pr-0.5">
                    {cards.length === 0 ? (
                      <div className="text-[10px] text-slate-600 text-center py-4">Empty</div>
                    ) : (
                      cards.map((p) => (
                        <ProspectCard
                          key={p.id}
                          prospect={p}
                          onStatus={handleStatus}
                          updating={updating === p.id}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
