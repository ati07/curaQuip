'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Search, Loader2, Upload, Mail, Phone, MapPin, Globe,
  CheckCircle2, Clock, XCircle, Send, MessageSquare, Users, RefreshCw,
  FileText, Trash2, ExternalLink,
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

const STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  discovered:    { label: 'Discovered',    color: 'text-slate-400 bg-slate-800 border-slate-700' },
  contact_found: { label: 'Contact Found', color: 'text-blue-400 bg-blue-500/10 border-blue-500/30' },
  emailed:       { label: 'Emailed',       color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  followed_up:   { label: 'Followed Up',   color: 'text-orange-400 bg-orange-500/10 border-orange-500/30' },
  unresponsive:  { label: 'Unresponsive',  color: 'text-slate-500 bg-slate-800 border-slate-700' },
  replied:       { label: 'Replied',       color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30' },
  partner:       { label: 'Partner',       color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  declined:      { label: 'Declined',      color: 'text-red-400 bg-red-500/10 border-red-500/30' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: 'text-slate-400 bg-slate-800 border-slate-700' };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${cfg.color}`}>
      {cfg.label}
    </span>
  );
}

type ImportRow = Record<string, string>;

// Flexible column mapping from arbitrary Excel headers
function mapRow(raw: ImportRow): {
  businessName?: string; city?: string; phone?: string;
  address?: string; email?: string; website?: string;
  contactName?: string; notes?: string;
} {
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
  const [importStatus, setImportStatus] = useState('');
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
    setImportStatus('Reading file...');

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<ImportRow>(ws, { defval: '' });
      const rows = rawRows.map(mapRow).filter((r) => r.businessName);

      setImportStatus(`Importing ${rows.length} rows...`);
      const res = await fetch(`/api/dealer/campaigns/${id}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });
      const result = await res.json() as { imported: number; skipped: number; errors?: string[] };
      setImportStatus(`Done — ${result.imported} imported, ${result.skipped} skipped`);
      load();
    } catch (err) {
      setImportStatus(`Error: ${String(err)}`);
    }
    if (fileRef.current) fileRef.current.value = '';
  }

  const filtered = campaign?.prospects.filter((p) =>
    statusFilter === 'all' || p.status === statusFilter
  ) ?? [];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin text-violet-400" />
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] text-slate-400 flex flex-col items-center justify-center gap-3">
        <XCircle className="w-8 h-8" />
        <p>Campaign not found</p>
        <Link href="/admin/dealers" className="text-violet-400 hover:text-violet-300 text-sm">Back to campaigns</Link>
      </div>
    );
  }

  const statuses = ['all', ...Object.keys(STATUS_CONFIG)];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 px-4 py-8">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="flex items-start justify-between mb-6 gap-4">
          <div>
            <Link href="/admin/dealers" className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 mb-2">
              <ArrowLeft className="w-3.5 h-3.5" /> All Campaigns
            </Link>
            <h1 className="text-xl font-bold text-white">{campaign.name}</h1>
            <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{campaign.city}</span>
              <span>{campaign.productCategory}</span>
              <span className="flex items-center gap-1"><Users className="w-3 h-3" />{campaign._count.prospects} dealers</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2 justify-end">
            <button
              onClick={() => runAction('search', 'Search')}
              disabled={!!actionLoading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'search' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Search
            </button>
            <button
              onClick={() => runAction('scrape', 'Scrape')}
              disabled={!!actionLoading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-amber-600/20 text-amber-400 border border-amber-500/30 hover:bg-amber-600/30 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'scrape' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
              Scrape
            </button>
            <button
              onClick={() => runAction('draft', 'Draft')}
              disabled={!!actionLoading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-violet-600/20 text-violet-400 border border-violet-500/30 hover:bg-violet-600/30 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'draft' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
              Draft
            </button>
            <button
              onClick={() => runAction('send', 'Send')}
              disabled={!!actionLoading}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-600/30 transition-colors disabled:opacity-50"
            >
              {actionLoading === 'send' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Send
            </button>

            {/* Excel Import */}
            <label className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-slate-700 text-slate-300 border border-slate-600 hover:bg-slate-600 cursor-pointer transition-colors">
              <Upload className="w-3.5 h-3.5" />
              Import Excel
              <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleFileImport} />
            </label>

            <button
              onClick={load}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm bg-slate-800 text-slate-400 border border-slate-700 hover:bg-slate-700 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Import Status */}
        {importStatus && (
          <div className="mb-4 px-4 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-sm text-slate-300">
            {importStatus}
          </div>
        )}

        {/* Status Filter */}
        <div className="flex gap-2 flex-wrap mb-5">
          {statuses.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                statusFilter === s
                  ? 'bg-violet-600 border-violet-500 text-white'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
              }`}
            >
              {s === 'all' ? 'All' : (STATUS_CONFIG[s]?.label ?? s)}
              {s === 'all' && ` (${campaign._count.prospects})`}
            </button>
          ))}
        </div>

        {/* Dealer Table */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-500 text-sm">
            No dealers in this view.
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((p) => (
              <div key={p.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="font-semibold text-white">{p.businessName}</span>
                      <StatusBadge status={p.status} />
                      {p.isPartner && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          <CheckCircle2 className="w-3 h-3" /> Partner
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400 mt-1">
                      {p.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{p.city}</span>}
                      {p.contactEmail && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{p.contactEmail}</span>}
                      {p.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</span>}
                      {p.website && (
                        <a href={p.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-violet-400">
                          <Globe className="w-3 h-3" />{p.domain ?? p.website}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                      {p.address && <span className="flex items-center gap-1 max-w-xs truncate"><MapPin className="w-3 h-3 flex-shrink-0" />{p.address}</span>}
                    </div>
                    {p.emails.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {p.emails.map((em) => (
                          <span key={em.id} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border ${em.sentAt ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' : 'text-slate-400 bg-slate-800 border-slate-700'}`}>
                            {em.sentAt ? <CheckCircle2 className="w-2.5 h-2.5" /> : <Clock className="w-2.5 h-2.5" />}
                            {em.type}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1.5 text-xs text-slate-500 flex-shrink-0">
                    {p.whatsappLink && (
                      <a
                        href={p.whatsappLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-green-400 hover:text-green-300"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    )}
                    {p._count.referrals > 0 && (
                      <span className="text-emerald-400">{p._count.referrals} referral{p._count.referrals > 1 ? 's' : ''}</span>
                    )}
                    <span className="capitalize">{p.source.replace('_', ' ')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
