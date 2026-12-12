'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft, Search, Loader2, Upload, Mail, Phone, MapPin, Globe,
  CheckCircle2, Send, MessageSquare, Users, Download,
  FileText, XCircle, ExternalLink, Store, ChevronDown, ChevronUp,
  ChevronLeft, ChevronRight,
  Sparkles, X, Bot, Trash2,
} from 'lucide-react';
import * as XLSX from 'xlsx';

interface DealerEmail {
  id: string;
  subject: string;
  body: string;
  type: string;
  sentAt: string | null;
  createdAt: string;
}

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
  emails: DealerEmail[];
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
  _prospectTotal: number;
  _statusCounts: Record<string, number>;
  _sentEmailCount: number;
}

const PAGE_SIZE = 50;

const STATUS_COLORS: Record<string, string> = {
  discovered:    'bg-slate-500/10 text-slate-400 border-slate-700',
  contact_found: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  emailed:       'bg-teal-500/10 text-teal-400 border-teal-500/20',
  followed_up:   'bg-amber-500/10 text-amber-400 border-amber-500/20',
  unresponsive:  'bg-slate-500/10 text-slate-500 border-slate-700',
  replied:       'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  partner:       'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  declined:      'bg-rose-500/10 text-rose-400 border-rose-500/20',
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

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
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

// ── Prospect Row ──────────────────────────────────────────────────────────────

function ProspectRow({
  prospect,
  onPreview,
  onStatus,
  onDelete,
  updating,
}: {
  prospect: DealerProspect;
  onPreview: (p: DealerProspect, e: DealerEmail) => void;
  onStatus: (id: string, status: string) => void;
  onDelete: (id: string) => void;
  updating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const outreach = prospect.emails.find((e) => e.type === 'outreach');
  const s = prospect.status;

  return (
    <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 p-4 flex-wrap">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-white truncate">{prospect.businessName}</span>
            <StatusBadge status={prospect.status} />
            {prospect.isPartner && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="w-2.5 h-2.5" /> Partner
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
            {prospect.city && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{prospect.city}</span>}
            {prospect.contactEmail && <span className="text-teal-400">{prospect.contactEmail}</span>}
            {prospect.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{prospect.phone}</span>}
            {outreach?.sentAt && (
              <span className="inline-flex items-center gap-1 text-teal-400/80">
                <Send className="w-2.5 h-2.5" /> Sent {fmt(outreach.sentAt)}
              </span>
            )}
            {prospect._count.referrals > 0 && (
              <span className="text-teal-400 font-bold">{prospect._count.referrals} referral{prospect._count.referrals > 1 ? 's' : ''}</span>
            )}
          </div>
        </div>

        {/* Row actions */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {(s === 'emailed' || s === 'followed_up') && (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatus(prospect.id, 'replied')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/20 transition-colors disabled:opacity-40"
            >
              <MessageSquare className="w-3 h-3" /> Replied
            </button>
          )}
          {s === 'replied' && (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatus(prospect.id, 'partner')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-[10px] font-bold border border-teal-500/20 transition-colors disabled:opacity-40"
            >
              <CheckCircle2 className="w-3 h-3" /> Partner
            </button>
          )}
          {s !== 'partner' && s !== 'declined' && (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatus(prospect.id, 'declined')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[10px] font-bold border border-rose-500/20 transition-colors disabled:opacity-40"
            >
              <XCircle className="w-3 h-3" /> Decline
            </button>
          )}
          {outreach && (
            <button
              type="button"
              onClick={() => onPreview(prospect, outreach)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-[10px] font-bold border border-amber-500/20 transition-colors"
            >
              <Sparkles className="w-3 h-3" /> Preview
            </button>
          )}
          {prospect.website && (
            <a
              href={prospect.website}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-500 hover:text-teal-400 hover:bg-teal-500/10 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {prospect.whatsappLink && (
            <a
              href={prospect.whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
              title="WhatsApp"
            >
              <MessageSquare className="w-3.5 h-3.5" />
            </a>
          )}
          {prospect.emails.length > 0 && (
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-white transition-colors"
            >
              {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-rose-400 font-bold">Delete?</span>
              <button
                type="button"
                onClick={() => { setConfirmDelete(false); onDelete(prospect.id); }}
                className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-[10px] font-bold border border-rose-500/30 transition-colors"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-2 py-1 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-400 text-[10px] font-bold border border-slate-600/60 transition-colors"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="p-1.5 rounded-lg text-slate-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
              title="Delete prospect"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Expanded email list */}
      {open && prospect.emails.length > 0 && (
        <div className="border-t border-slate-700/60 p-4 space-y-3 bg-slate-800/30">
          {prospect.emails.map((email) => (
            <div key={email.id} className="space-y-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-bold text-slate-300">{email.subject}</span>
                <span className="px-1.5 py-0.5 rounded font-mono text-[10px] bg-slate-700 text-slate-400">
                  {email.type.replace(/_/g, ' ')}
                </span>
                {email.sentAt && <span className="text-slate-500">Sent {fmt(email.sentAt)}</span>}
              </div>
              <p className="text-[11px] text-slate-400 bg-slate-900/60 rounded-lg p-3 border border-slate-700/50 whitespace-pre-wrap leading-relaxed">
                {email.body}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function DealerCampaignPage() {
  const { id } = useParams<{ id: string }>();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter + pagination state (single object for atomic updates)
  const [filter, setFilter] = useState({ q: '', status: null as string | null, page: 1 });
  const [searchInput, setSearchInput] = useState('');

  // Debounce search input → filter.q
  useEffect(() => {
    const t = setTimeout(() => {
      setFilter((f) => ({ ...f, q: searchInput.trim(), page: 1 }));
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Per-action loading + result states
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<{ created: number; total: number; error?: string } | null>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResult, setScrapeResult] = useState<{ scraped: number; found: number; error?: string } | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [draftResult, setDraftResult] = useState<{ drafted: number; error?: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; error?: string } | null>(null);

  const [updatingProspect, setUpdatingProspect] = useState<string | null>(null);
  const [previewEmail, setPreviewEmail] = useState<{ prospect: DealerProspect; email: DealerEmail } | null>(null);

  // Import modal
  const [importModal, setImportModal] = useState(false);
  const [importTab, setImportTab] = useState<'paste' | 'file'>('paste');
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors?: string[] } | null>(null);

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ page: String(filter.page), pageSize: String(PAGE_SIZE) });
    if (filter.q) sp.set('q', filter.q);
    if (filter.status) sp.set('status', filter.status);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}?${sp}`);
      if (res.ok) setCampaign(await res.json());
    } finally {
      setLoading(false);
    }
  }, [id, filter]);

  useEffect(() => { load(); }, [load]);

  const runSearch = async () => {
    setSearching(true); setSearchResult(null);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}/search`, { method: 'POST' });
      const data = await res.json() as { created?: number; total?: number; error?: string };
      if (!res.ok) { setSearchResult({ created: 0, total: 0, error: data.error ?? 'Search failed' }); }
      else { setSearchResult({ created: data.created ?? 0, total: data.total ?? 0 }); await load(); }
    } catch { setSearchResult({ created: 0, total: 0, error: 'Network error — please try again' }); }
    finally { setSearching(false); }
  };

  const runScrape = async () => {
    setScraping(true); setScrapeResult(null);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}/scrape`, { method: 'POST' });
      const data = await res.json() as { scraped?: number; found?: number; error?: string };
      if (!res.ok) { setScrapeResult({ scraped: 0, found: 0, error: data.error ?? 'Scrape failed' }); }
      else { setScrapeResult({ scraped: data.scraped ?? 0, found: data.found ?? 0 }); await load(); }
    } catch { setScrapeResult({ scraped: 0, found: 0, error: 'Network error — please try again' }); }
    finally { setScraping(false); }
  };

  const runDraft = async () => {
    setDrafting(true); setDraftResult(null);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}/draft`, { method: 'POST' });
      const data = await res.json() as { drafted?: number; error?: string };
      if (!res.ok) { setDraftResult({ drafted: 0, error: data.error ?? 'Draft failed' }); }
      else { setDraftResult({ drafted: data.drafted ?? 0 }); await load(); }
    } catch { setDraftResult({ drafted: 0, error: 'Network error — please try again' }); }
    finally { setDrafting(false); }
  };

  const runSend = async () => {
    setSending(true); setSendResult(null);
    try {
      const res = await fetch(`/api/dealer/campaigns/${id}/send`, { method: 'POST' });
      const data = await res.json() as { sent?: number; failed?: number; error?: string };
      if (!res.ok) { setSendResult({ sent: 0, failed: 0, error: data.error ?? 'Send failed' }); }
      else { setSendResult({ sent: data.sent ?? 0, failed: data.failed ?? 0 }); await load(); }
    } catch { setSendResult({ sent: 0, failed: 0, error: 'Network error — please try again' }); }
    finally { setSending(false); }
  };

  const deleteProspect = async (prospectId: string) => {
    try {
      await fetch(`/api/dealer/prospects/${prospectId}`, { method: 'DELETE' });
      await load();
    } catch { /* silent — list refreshes on next load */ }
  };

  const updateProspectStatus = async (prospectId: string, status: string) => {
    setUpdatingProspect(prospectId);
    try {
      const res = await fetch(`/api/dealer/prospects/${prospectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) await load();
    } finally { setUpdatingProspect(null); }
  };

  const parseImportRows = async () => {
    if (importTab === 'paste') {
      return importText.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
        const [businessName, phone, email, city, website] = line.split(',').map((p) => p.trim());
        return { businessName, phone: phone || undefined, email: email || undefined, city: city || undefined, website: website || undefined };
      });
    }
    if (!importFile) return [];
    const buffer = await importFile.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json<ImportRow>(ws, { defval: '' });
    return rawRows.map(mapRow).filter((r) => r.businessName);
  };

  const runImport = async () => {
    setImporting(true); setImportResult(null);
    try {
      const rows = await parseImportRows();
      if (!rows.length) return;
      const res = await fetch(`/api/dealer/campaigns/${id}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });
      const data = await res.json() as { imported: number; skipped: number; errors?: string[] };
      setImportResult(data);
      if (res.ok && data.imported > 0) await load();
    } finally { setImporting(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-400 text-sm py-12 justify-center">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading campaign…
      </div>
    );
  }

  if (!campaign) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Campaign not found.</p>
        <Link href="/admin/dealers" className="text-teal-400 text-sm mt-2 inline-block">← Back to campaigns</Link>
      </div>
    );
  }

  const sc = campaign._statusCounts ?? {};
  const sentEmailCount = campaign._sentEmailCount ?? 0;
  const hasDiscovered    = (sc['discovered']    ?? 0) > 0;
  const hasContactFound  = (sc['contact_found'] ?? 0) > 0;
  const hasUnsent        = hasContactFound;
  const totalPages = Math.ceil(campaign._prospectTotal / PAGE_SIZE);
  const isFiltered = !!(filter.q || filter.status);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link href="/admin/dealers" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors mt-0.5">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-black text-white truncate">{campaign.name}</h1>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-400 flex-wrap">
            <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{campaign.city}</span>
            <span>{campaign.productCategory}</span>
            <span className="flex items-center gap-1"><Users className="w-3 h-3" />{campaign._count.prospects} dealers</span>
          </div>
        </div>
        <Link
          href="/admin/dealers/agent"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
        >
          <Bot className="w-3.5 h-3.5" /> Monitor
        </Link>
      </div>

      {/* Pipeline stats — clickable to filter */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Discovered',    key: 'discovered',    color: 'text-slate-300',   bg: 'bg-slate-800/40', border: 'border-slate-700',     ring: 'ring-slate-500' },
          { label: 'Contact Found', key: 'contact_found', color: 'text-indigo-400',  bg: 'bg-slate-800/40', border: 'border-slate-700',     ring: 'ring-indigo-500' },
          { label: 'Emailed',       key: 'emailed',       color: 'text-teal-400',    bg: 'bg-slate-800/40', border: 'border-slate-700',     ring: 'ring-teal-500' },
          { label: 'Partners',      key: 'partner',       color: 'text-emerald-400', bg: 'bg-slate-800/40', border: 'border-slate-700',     ring: 'ring-emerald-500' },
          { label: 'Declined',      key: 'declined',      color: 'text-rose-400',    bg: 'bg-rose-500/5',   border: 'border-rose-500/20',   ring: 'ring-rose-500' },
        ].map(({ label, key, color, bg, border, ring }) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter((f) => ({ ...f, status: f.status === key ? null : key, page: 1 }))}
            className={`border rounded-2xl p-4 text-left transition-all cursor-pointer hover:opacity-90 ${bg} ${border} ${filter.status === key ? `ring-2 ${ring}` : ''}`}
          >
            <div className={`text-2xl font-black ${color}`}>{sc[key] ?? 0}</div>
            <div className="text-xs text-slate-400 mt-0.5">{label}</div>
          </button>
        ))}
      </div>

      {/* Email analytics row */}
      {sentEmailCount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Sent',        value: sentEmailCount,          color: 'text-teal-400',    statusKey: null },
            { label: 'Followed Up', value: sc['followed_up'] ?? 0,  color: 'text-amber-400',   statusKey: 'followed_up' },
            { label: 'Replied',     value: sc['replied'] ?? 0,      color: 'text-emerald-400', statusKey: 'replied' },
            { label: 'Partners',    value: sc['partner'] ?? 0,      color: 'text-emerald-300', statusKey: 'partner' },
          ].map(({ label, value, color, statusKey }) => {
            const isActive = statusKey && filter.status === statusKey;
            const cls = `bg-slate-800/20 border border-slate-700/50 rounded-2xl p-4 text-left ${statusKey ? 'cursor-pointer hover:opacity-90 transition-all' : ''} ${isActive ? 'ring-2 ring-slate-400' : ''}`;
            return statusKey ? (
              <button key={label} type="button" className={cls} onClick={() => setFilter((f) => ({ ...f, status: f.status === statusKey ? null : statusKey, page: 1 }))}>
                <div className={`text-2xl font-black ${color}`}>{value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{label}</div>
              </button>
            ) : (
              <div key={label} className={cls}>
                <div className={`text-2xl font-black ${color}`}>{value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{label}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Campaign Actions card */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Campaign Actions</div>
          <div className="flex items-center gap-2">
            <a
              href={`/api/dealer/campaigns/${id}/export`}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
            <Link
              href="/admin/dealers/referrals"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
            >
              <Users className="w-3.5 h-3.5" /> Referrals
            </Link>
          </div>
        </div>

        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => { setImportModal(true); setImportResult(null); }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-600/60 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" /> Import List
          </button>
          <button
            type="button"
            onClick={runSearch}
            disabled={searching}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs font-bold border border-teal-500/20 transition-colors disabled:opacity-50"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            {searching ? 'Searching…' : 'Find Dealers'}
          </button>
          <button
            type="button"
            onClick={runScrape}
            disabled={scraping || !hasDiscovered}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold border border-indigo-500/20 transition-colors disabled:opacity-50"
          >
            {scraping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            {scraping ? 'Scraping…' : 'Scrape Contacts'}
          </button>
          <button
            type="button"
            onClick={runDraft}
            disabled={drafting || !hasContactFound}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/20 transition-colors disabled:opacity-50"
          >
            {drafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {drafting ? 'Drafting…' : 'Draft Emails (AI)'}
          </button>
          <button
            type="button"
            onClick={runSend}
            disabled={sending || !hasUnsent}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/20 transition-colors disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {sending ? 'Sending…' : 'Send All'}
          </button>
        </div>

        {/* Result bars */}
        {searchResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${searchResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {searchResult.error ?? `Found ${searchResult.created} new dealer${searchResult.created !== 1 ? 's' : ''} — ${searchResult.total} total in campaign.`}
          </p>
        )}
        {scrapeResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${scrapeResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {scrapeResult.error ?? `Scraped ${scrapeResult.scraped} site${scrapeResult.scraped !== 1 ? 's' : ''} — found ${scrapeResult.found} contact${scrapeResult.found !== 1 ? 's' : ''}.`}
          </p>
        )}
        {draftResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${draftResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {draftResult.error ?? `AI drafted ${draftResult.drafted} email${draftResult.drafted !== 1 ? 's' : ''}.`}
          </p>
        )}
        {sendResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${sendResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {sendResult.error ?? `Sent ${sendResult.sent} email${sendResult.sent !== 1 ? 's' : ''}${sendResult.failed > 0 ? ` (${sendResult.failed} failed)` : ''}.`}
          </p>
        )}
      </div>

      {/* Prospect list */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
        {/* List header + search */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-auto">
            Dealers ({isFiltered ? `${campaign._prospectTotal} of ${campaign._count.prospects}` : campaign._count.prospects})
          </div>
          {filter.status && (
            <button
              type="button"
              onClick={() => setFilter((f) => ({ ...f, status: null, page: 1 }))}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-400 text-[10px] font-bold border border-slate-600/60 transition-colors"
            >
              <X className="w-3 h-3" /> {STATUS_LABELS[filter.status] ?? filter.status}
            </button>
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search name, email, phone, city…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-900/60 border border-slate-700/60 rounded-xl text-xs text-white placeholder-slate-600 focus:outline-none focus:border-teal-500 transition-colors"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => { setSearchInput(''); setFilter((f) => ({ ...f, q: '', page: 1 })); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-500 hover:text-white transition-colors"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Rows */}
        {campaign.prospects.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            {isFiltered
              ? 'No results for this filter.'
              : 'No dealers yet. Run "Find Dealers" to populate this list, or use "Import List" to add manually.'}
          </p>
        ) : (
          <div className="space-y-2">
            {campaign.prospects.map((p) => (
              <ProspectRow
                key={p.id}
                prospect={p}
                onPreview={(pr, em) => setPreviewEmail({ prospect: pr, email: em })}
                onStatus={updateProspectStatus}
                onDelete={deleteProspect}
                updating={updatingProspect === p.id}
              />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-3 border-t border-slate-700/50">
            <span className="text-[11px] text-slate-500">
              {(filter.page - 1) * PAGE_SIZE + 1}–{Math.min(filter.page * PAGE_SIZE, campaign._prospectTotal)} of {campaign._prospectTotal}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={filter.page <= 1}
                onClick={() => setFilter((f) => ({ ...f, page: f.page - 1 }))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-700 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="w-3 h-3" /> Prev
              </button>
              <span className="text-[11px] text-slate-400 min-w-[72px] text-center">
                {filter.page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={filter.page >= totalPages}
                onClick={() => setFilter((f) => ({ ...f, page: f.page + 1 }))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-700 disabled:opacity-40 transition-colors"
              >
                Next <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Email preview modal */}
      {previewEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/60">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-0.5">AI Draft Preview</div>
                <div className="text-sm font-bold text-white">{previewEmail.prospect.businessName}</div>
                <div className="text-xs text-slate-400">To: {previewEmail.prospect.contactEmail}</div>
              </div>
              <button type="button" onClick={() => setPreviewEmail(null)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Subject</div>
                <div className="text-sm font-bold text-white bg-slate-800/60 rounded-xl px-4 py-3 border border-slate-700/50">
                  {previewEmail.email.subject}
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Body</div>
                <div className="text-sm text-slate-200 bg-slate-800/60 rounded-xl px-4 py-3 border border-slate-700/50 whitespace-pre-wrap leading-relaxed">
                  {previewEmail.email.body}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-700/60 flex justify-end">
              <button type="button" onClick={() => setPreviewEmail(null)} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import modal */}
      {importModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/60 shrink-0">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">Import Dealers</div>
                <div className="text-sm font-bold text-white">Add your own list to this campaign</div>
              </div>
              <button type="button" onClick={() => setImportModal(false)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex border-b border-slate-700/60 shrink-0">
              {(['paste', 'file'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setImportTab(tab); setImportResult(null); }}
                  className={`flex-1 py-2.5 text-xs font-bold transition-colors ${importTab === tab ? 'text-teal-400 border-b-2 border-teal-500' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {tab === 'paste' ? 'Paste Data' : 'Upload Excel / CSV'}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {importTab === 'paste' ? (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400">
                    One dealer per line. Format: <span className="font-mono text-teal-300">Business Name, Phone, Email, City, Website</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Example:<br />
                    <span className="font-mono">Sharma Medical, 9876543210, sharma@gmail.com, Mumbai</span>
                  </p>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={'Sharma Medical, 9876543210\nGupta Healthcare, 9876543211, gupta@gmail.com, Pune'}
                    rows={10}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 font-mono resize-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-400">
                    Columns auto-detected. Accepts: <span className="font-mono text-teal-300">Business Name, Phone, Email, City, Website, Address, Contact Name, Notes</span>
                  </p>
                  <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-700 hover:border-teal-500/50 rounded-xl p-8 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-slate-500" />
                    <span className="text-sm text-slate-400">{importFile ? importFile.name : 'Click to upload Excel or CSV'}</span>
                    <span className="text-[11px] text-slate-600">.xlsx / .xls / .csv — max 1,000 rows</span>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      className="hidden"
                      onChange={(e) => { setImportFile(e.target.files?.[0] ?? null); setImportResult(null); }}
                    />
                  </label>
                </div>
              )}

              {importResult && (
                <div className={`text-[11px] px-3 py-2.5 rounded-xl border ${(importResult.errors?.length ?? 0) > 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
                  <p className="font-bold">{importResult.imported} imported, {importResult.skipped} skipped (duplicates)</p>
                  {(importResult.errors?.length ?? 0) > 0 && (
                    <ul className="mt-1 space-y-0.5 text-rose-400">
                      {importResult.errors!.map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-700/60 flex items-center justify-end gap-3 shrink-0">
              <button type="button" onClick={() => setImportModal(false)} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors">
                {importResult ? 'Close' : 'Cancel'}
              </button>
              {!importResult && (
                <button
                  type="button"
                  onClick={runImport}
                  disabled={importing || (importTab === 'paste' ? !importText.trim() : !importFile)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-slate-950 text-xs font-black transition-colors"
                >
                  {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {importing ? 'Importing…' : 'Import'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
