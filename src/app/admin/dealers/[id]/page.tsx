'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Search, Loader2, Upload, Mail, Phone, MapPin, Globe,
  CheckCircle2, Clock, Send, MessageSquare, Users, RefreshCw,
  FileText, XCircle, ExternalLink, Store,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DealerProspect {
  id: string;
  businessName: string;
  city: string | null;
  domain: string | null;
  website: string | null;
  phone: string | null;
  address: string | null;
  whatsappLink: string | null;
  contactEmail: string | null;
  contactName: string | null;
  notes: string | null;
  source: string;
  status: string;
  isPartner: boolean;
  emails: Array<{ id: string; type: string; sentAt: string | null; subject: string }>;
  _count: { referrals: number };
}

interface Campaign {
  id: string;
  name: string;
  city: string;
  productCategory: string;
  status: string;
  createdAt: string;
  prospects: DealerProspect[];
  _count: { prospects: number };
}

const STATUS_COLORS: Record<string, string> = {
  discovered:   'bg-slate-500/10 text-slate-400 border-slate-700',
  contact_found:'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  emailed:      'bg-teal-500/10 text-teal-400 border-teal-500/20',
  followed_up:  'bg-amber-500/10 text-amber-400 border-amber-500/20',
  unresponsive: 'bg-slate-500/10 text-slate-500 border-slate-700',
  replied:      'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  partner:      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  declined:     'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

const STATUS_LABELS: Record<string, string> = {
  discovered: 'Discovered', contact_found: 'Contact Found', emailed: 'Emailed',
  followed_up: 'Followed Up', unresponsive: 'Unresponsive', replied: 'Replied',
  partner: 'Partner', declined: 'Declined',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${STATUS_COLORS[status] ?? 'bg-slate-500/10 text-slate-400 border-slate-700'}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

type ImportRow = Record<string, string>;

function mapRow(raw: ImportRow) {
  const lower = (k: string) => k.toLowerCase().replace(/\s+/g, '_');
  const get = (...keys: string[]) => {
    for (const k of keys) {
      const found = Object.entries(raw).find(([col]) => lower(col).includes(k));
      if (found?.[1]) return String(found[1]).trim();
    }
    return undefined;
  };
  return {
    businessName: get('business', 'name', 'company', 'shop', 'store'),
    city: get('city', 'location'),
    phone: get('phone', 'mobile', 'contact', 'tel'),
    address: get('address', 'addr'),
    email: get('email', 'mail'),
    website: get('website', 'url', 'web', 'site'),
    contactName: get('contact_name', 'owner', 'person'),
    notes: get('notes', 'remark', 'comment'),
  };
}

export default function DealerCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    fetch(`/api/dealer/campaigns/${id}`)
      .then((r) => r.json())
      .then((data) => { setCampaign(data as Campaign); setLoading(false); })
      .catch(() => setLoading(false));
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function runAction(action: string, label: string) {
    setActionLoading(action);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}/${action}`, { method: 'POST' });
      const data = await res.json() as Record<string, number>;
      const summary = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join(', ');
      alert(`${label} done — ${summary}`);
      load();
    } catch (err) {
      alert(`${label} failed: ${String(err)}`);
    } finally {
      setActionLoading(null);
    }
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMsg('Reading file…');
    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<ImportRow>(ws, { defval: '' });
      const rows = rawRows.map(mapRow).filter((r) => r.businessName);
      setImportMsg(`Importing ${rows.length} rows…`);
      const res = await fetch(`/api/dealer/campaigns/${id}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });
      const result = await res.json() as { imported: number; skipped: number };
      setImportMsg(`Done — ${result.imported} imported, ${result.skipped} skipped`);
      load();
    } catch (err) {
      setImportMsg(`Error: ${String(err)}`);
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  const filtered = campaign?.prospects.filter((p) =>
    statusFilter === 'all' || p.status === statusFilter
  ) ?? [];

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-400 text-sm py-12 justify-center">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading campaign…
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
        <XCircle className="w-8 h-8" />
        <p className="text-sm">Campaign not found</p>
        <Link href="/admin/dealers" className="text-teal-400 hover:text-teal-300 text-sm font-bold">Back to campaigns</Link>
      </div>
    );
  }

  const statuses = Object.keys(STATUS_LABELS);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dealers"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500/15 flex items-center justify-center">
              <Store className="w-4 h-4 text-teal-400" />
            </div>
            <div>
              <h1 className="text-lg font-black text-white">{campaign.name}</h1>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5 flex-wrap">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{campaign.city}</span>
                <span>{campaign.productCategory}</span>
                <span className="flex items-center gap-1"><Users className="w-3 h-3" />{campaign._count.prospects} dealers</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => runAction('search', 'Search')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors disabled:opacity-50"
          >
            {actionLoading === 'search' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
          <button
            onClick={() => runAction('scrape', 'Scrape')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors disabled:opacity-50"
          >
            {actionLoading === 'scrape' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            Scrape
          </button>
          <button
            onClick={() => runAction('draft', 'Draft')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors disabled:opacity-50"
          >
            {actionLoading === 'draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Draft
          </button>
          <button
            onClick={() => runAction('send', 'Send')}
            disabled={!!actionLoading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-black transition-colors disabled:opacity-50"
          >
            {actionLoading === 'send' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            Send
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            Import Excel
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileImport} />
          </label>
          <button
            onClick={load}
            className="p-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-400 border border-slate-600/60 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Import status */}
      {importMsg && (
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl px-5 py-3 text-sm text-slate-300">
          {importMsg}
        </div>
      )}

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Dealers', value: campaign._count.prospects },
          { label: 'With Contact', value: campaign.prospects.filter((p) => p.contactEmail || p.phone).length },
          { label: 'Emailed', value: campaign.prospects.filter((p) => ['emailed','followed_up','replied','partner'].includes(p.status)).length },
          { label: 'Partners', value: campaign.prospects.filter((p) => p.isPartner).length },
        ].map(({ label, value }) => (
          <div key={label} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
            <div className="text-2xl font-black text-white">{value}</div>
            <div className="text-xs text-slate-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Status Filter */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
            statusFilter === 'all'
              ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
              : 'border-slate-700 text-slate-400 hover:border-slate-500'
          }`}
        >
          All ({campaign._count.prospects})
        </button>
        {statuses.map((s) => {
          const count = campaign.prospects.filter((p) => p.status === s).length;
          if (count === 0) return null;
          return (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                statusFilter === s
                  ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                  : 'border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {STATUS_LABELS[s]} ({count})
            </button>
          );
        })}
      </div>

      {/* Dealer list */}
      {filtered.length === 0 ? (
        <div className="bg-slate-800/40 border border-slate-700/60 border-dashed rounded-2xl p-10 text-center text-slate-500 text-sm">
          No dealers in this view. Use Search to find prospects, or Import Excel to add manually.
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p) => (
            <div key={p.id} className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-4 hover:border-slate-600 transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-white">{p.businessName}</span>
                    <StatusBadge status={p.status} />
                    {p.isPartner && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Partner
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[11px] text-slate-500">
                    {p.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.city}</span>}
                    {p.contactEmail && <span className="flex items-center gap-1 text-teal-400"><Mail className="w-3 h-3" />{p.contactEmail}</span>}
                    {p.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>}
                    {p.website && (
                      <a href={p.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-teal-400 font-mono">
                        <Globe className="w-3 h-3" />{p.domain ?? p.website}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                  {p.address && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 flex-shrink-0" />{p.address}
                    </p>
                  )}
                  {p.emails.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {p.emails.map((em) => (
                        <span key={em.id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border ${em.sentAt ? 'text-teal-400 bg-teal-500/10 border-teal-500/20' : 'text-slate-500 bg-slate-800 border-slate-700'}`}>
                          {em.sentAt ? <Send className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                          {em.type}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1.5 text-[11px] text-slate-500 flex-shrink-0">
                  {p.whatsappLink && (
                    <a href={p.whatsappLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-bold">
                      <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                    </a>
                  )}
                  {p._count.referrals > 0 && (
                    <span className="text-teal-400 font-bold">{p._count.referrals} referral{p._count.referrals > 1 ? 's' : ''}</span>
                  )}
                  <span className="capitalize">{p.source.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
