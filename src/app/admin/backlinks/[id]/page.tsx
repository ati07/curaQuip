'use client';

import React, { useCallback, useEffect, useState } from 'react';
import * as XLSX from 'xlsx';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Link2, ArrowLeft, Loader2, Search, Mail, Send,
  CheckCircle2, PauseCircle, Archive, ExternalLink,
  ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  Sparkles, X, Download,
  MessageSquare, XCircle, Kanban, Upload, Trash2,
} from 'lucide-react';

interface Email {
  id: string;
  subject: string;
  body: string;
  type: string;
  sentAt: string | null;
  openedAt: string | null;
  createdAt: string;
}

interface Prospect {
  id: string;
  url: string;
  domain: string;
  title: string | null;
  contactEmail: string | null;
  status: string;
  linkedUrl: string | null;
  linkedAnchor: string | null;
  verifiedAt: string | null;
  createdAt: string;
  emails: Email[];
}

interface Campaign {
  id: string;
  name: string;
  keyword: string;
  goal: string;
  status: string;
  template: string | null;
  createdAt: string;
  prospects: Prospect[];
  _prospectTotal: number;
  _statusCounts: Record<string, number>;
  _sentEmailCount: number;
  _openedEmailCount: number;
  _unscrapedCount: number;
}

const PAGE_SIZE = 50;

const GOAL_LABELS: Record<string, string> = {
  guest_post: 'Guest Post',
  link_insert: 'Link Insert',
  resource_page: 'Resource Page',
  broken_link: 'Broken Link',
};

const STATUS_COLORS: Record<string, string> = {
  discovered:   'bg-slate-500/10 text-slate-400 border-slate-700',
  email_found:  'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  emailed:      'bg-teal-500/10 text-teal-400 border-teal-500/20',
  followed_up:  'bg-amber-500/10 text-amber-400 border-amber-500/20',
  replied:      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  article_sent: 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  linked:       'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  rejected:     'bg-rose-500/10 text-rose-400 border-rose-500/20',
};

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${STATUS_COLORS[status] ?? 'bg-slate-500/10 text-slate-400 border-slate-700'}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

function CampaignStatusBadge({ status }: { status: string }) {
  if (status === 'active')
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"><CheckCircle2 className="w-3 h-3" /> Active</span>;
  if (status === 'paused')
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20"><PauseCircle className="w-3 h-3" /> Paused</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-500/10 text-slate-400 border border-slate-700"><Archive className="w-3 h-3" /> Completed</span>;
}

const IST = 'Asia/Kolkata';

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: IST });
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  const parts = new Intl.DateTimeFormat('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
    timeZone: IST,
  }).formatToParts(d);

  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const day   = get('day');
  const month = get('month');
  const year  = get('year');
  const hour  = get('hour');
  const min   = get('minute');
  const ampm  = get('dayPeriod').toLowerCase();

  return `${day} ${month} ${year} at ${hour}:${min} ${ampm}`;
}

function ProspectRow({
  prospect,
  onPreview,
  onStatus,
  onLinked,
  onDelete,
  onDraftComplete,
  updating,
}: {
  prospect: Prospect;
  onPreview: (p: Prospect, e: Email) => void;
  onStatus: (id: string, status: string) => void;
  onLinked: (p: Prospect) => void;
  onDelete: (id: string) => void;
  onDraftComplete: () => void;
  updating: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const outreach = prospect.emails.find((e) => e.type === 'outreach' && e.sentAt != null)
    ?? prospect.emails.find((e) => e.type === 'outreach');
  const wasSent = !!outreach?.sentAt;

  const handleDraft = async () => {
    setDrafting(true);
    setDraftError(null);
    try {
      const res = await fetch(`/api/bl/prospects/${prospect.id}/draft`, { method: 'POST' });
      const data = await res.json() as { error?: string };
      if (!res.ok) {
        setDraftError(data.error ?? 'Draft failed');
      } else {
        onDraftComplete();
      }
    } catch {
      setDraftError('Network error');
    } finally {
      setDrafting(false);
    }
  };
  const s = prospect.status;
  return (
    <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 p-4 flex-wrap">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-white truncate">{prospect.title ?? prospect.domain}</span>
            <StatusBadge status={prospect.status} />
          </div>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 flex-wrap">
            <span className="font-mono">{prospect.domain}</span>
            {prospect.contactEmail && (
              <span className="text-teal-400">{prospect.contactEmail}</span>
            )}
            {wasSent && outreach?.sentAt && (
              <span className="inline-flex items-center gap-1 text-teal-400/80">
                <Send className="w-2.5 h-2.5" /> Sent {fmtTime(outreach.sentAt)}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
          {s === 'email_found' && !outreach && (
            <button
              type="button"
              disabled={drafting}
              onClick={handleDraft}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 text-[10px] font-bold border border-violet-500/20 transition-colors disabled:opacity-40"
            >
              {drafting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              {drafting ? 'Drafting…' : 'Draft AI'}
            </button>
          )}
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
          {(s === 'emailed' || s === 'followed_up' || s === 'replied') && (
            <button
              type="button"
              disabled={updating}
              onClick={() => onLinked(prospect)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-[10px] font-bold border border-teal-500/20 transition-colors disabled:opacity-40"
            >
              <CheckCircle2 className="w-3 h-3" /> Linked
            </button>
          )}
          {s !== 'linked' && s !== 'rejected' && (
            <button
              type="button"
              disabled={updating}
              onClick={() => onStatus(prospect.id, 'rejected')}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-[10px] font-bold border border-rose-500/20 transition-colors disabled:opacity-40"
            >
              <XCircle className="w-3 h-3" /> Reject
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
          <a
            href={prospect.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-teal-400 hover:bg-teal-500/10 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          {confirmDelete ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-rose-400 font-bold">Delete?</span>
              <button
                type="button"
                onClick={() => { setConfirmDelete(false); onDelete(prospect.id); }}
                className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 transition-colors"
              >Yes</button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
              >No</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              title="Delete prospect"
              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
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
        </div>
      </div>
      {draftError && (
        <div className="px-4 pb-3">
          <p className="text-[10px] text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2 py-1">{draftError}</p>
        </div>
      )}
      {open && prospect.emails.length > 0 && (
        <div className="border-t border-slate-700/60 p-4 space-y-3 bg-slate-800/30">
          {prospect.emails.map((email) => (
            <div key={email.id} className="space-y-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-bold text-slate-300">{email.subject}</span>
                <span className={`px-1.5 py-0.5 rounded font-mono text-[10px] ${
                  email.type === 'reply' ? 'bg-emerald-500/20 text-emerald-300' :
                  email.type === 'reply_sent' ? 'bg-teal-500/20 text-teal-300' :
                  email.type === 'article_sent' ? 'bg-violet-500/20 text-violet-300' :
                  email.type === 'check_failed' ? 'bg-rose-500/20 text-rose-300' :
                  'bg-slate-700 text-slate-400'
                }`}>{
                  email.type === 'reply' ? 'their reply' :
                  email.type === 'reply_sent' ? 'our AI reply' :
                  email.type === 'article_sent' ? 'article sent' :
                  email.type === 'check_failed' ? 'eligibility failed' :
                  email.type.replace(/_/g, ' ')
                }</span>
                {email.sentAt && <span className="text-slate-500">Sent {fmtTime(email.sentAt)}</span>}
                {email.openedAt && <span className="text-emerald-400">Opened {fmtTime(email.openedAt)}</span>}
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

export default function CampaignDetailPage() {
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

  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<{ created: number; total: number; error?: string } | null>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResult, setScrapeResult] = useState<{ scraped: number; found: number; remaining: number; error?: string } | null>(null);
  const [drafting, setDrafting] = useState(false);
  const [draftResult, setDraftResult] = useState<{ drafted: number; failed: number; total: number; error?: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ sent: number; failed: number; total: number; remaining?: number; message?: string; error?: string } | null>(null);
  const [clearingDrafts, setClearingDrafts] = useState(false);
  const [clearDraftsResult, setClearDraftsResult] = useState<{ deleted: number; error?: string } | null>(null);
  const [confirmClearDrafts, setConfirmClearDrafts] = useState(false);
  const [updatingProspect, setUpdatingProspect] = useState<string | null>(null);
  const [importModal, setImportModal] = useState(false);
  const [importTab, setImportTab] = useState<'paste' | 'csv'>('paste');
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ imported: number; skipped: number; errors: string[] } | null>(null);
  const [linkedModal, setLinkedModal] = useState<{ prospect: Prospect } | null>(null);
  const [linkedUrlInput, setLinkedUrlInput] = useState('');
  const [previewEmail, setPreviewEmail] = useState<{ prospect: Prospect; email: Email } | null>(null);

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ page: String(filter.page), pageSize: String(PAGE_SIZE) });
    if (filter.q) sp.set('q', filter.q);
    if (filter.status) sp.set('status', filter.status);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}?${sp}`);
      if (res.ok) setCampaign(await res.json());
    } finally {
      setLoading(false);
    }
  }, [id, filter]);

  useEffect(() => { load(); }, [load]);

  const runSearch = async () => {
    setSearching(true);
    setSearchResult(null);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}/search`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setSearchResult({ created: 0, total: 0, error: data.error ?? 'Search failed' });
      } else {
        setSearchResult(data);
        await load();
      }
    } catch {
      setSearchResult({ created: 0, total: 0, error: 'Network error — please try again' });
    } finally {
      setSearching(false);
    }
  };

  const runScrape = async () => {
    setScraping(true);
    setScrapeResult(null);
    let totalScraped = 0;
    let totalFound   = 0;

    // Auto-loop in batches of 5 so each request stays under Vercel's 60 s limit.
    // Stops automatically when no prospects remain.
    try {
      while (true) {
        const res = await fetch(`/api/bl/campaigns/${id}/scrape`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ take: 3 }),
        });
        const data = await res.json() as { scraped?: number; found?: number; remaining?: number; error?: string };
        if (!res.ok) {
          setScrapeResult({ scraped: totalScraped, found: totalFound, remaining: 0, error: data.error ?? 'Scrape failed' });
          break;
        }
        totalScraped += data.scraped ?? 0;
        totalFound   += data.found   ?? 0;
        const remaining = data.remaining ?? 0;
        setScrapeResult({ scraped: totalScraped, found: totalFound, remaining });
        if (remaining === 0) break;
        // Brief pause between batches before firing the next request
        await new Promise((r) => setTimeout(r, 500));
      }
      await load();
    } catch {
      setScrapeResult({ scraped: totalScraped, found: totalFound, remaining: 0, error: 'Network error — please try again' });
    } finally {
      setScraping(false);
    }
  };

  const runDraft = async () => {
    setDrafting(true);
    setDraftResult(null);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}/draft`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setDraftResult({ drafted: 0, failed: 0, total: 0, error: data.error ?? 'Draft failed' });
      } else {
        setDraftResult(data);
        await load();
      }
    } catch {
      setDraftResult({ drafted: 0, failed: 0, total: 0, error: 'Network error — please try again' });
    } finally {
      setDrafting(false);
    }
  };

  const runSend = async () => {
    setSending(true);
    setSendResult(null);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}/send`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setSendResult({ sent: 0, failed: 0, total: 0, error: data.error ?? 'Send failed' });
      } else {
        setSendResult(data);
        await load();
      }
    } catch {
      setSendResult({ sent: 0, failed: 0, total: 0, error: 'Network error — please try again' });
    } finally {
      setSending(false);
    }
  };

  const runClearDrafts = async () => {
    setClearingDrafts(true);
    setClearDraftsResult(null);
    setConfirmClearDrafts(false);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}/clear-drafts`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        setClearDraftsResult({ deleted: 0, error: data.error ?? 'Clear failed' });
      } else {
        setClearDraftsResult(data);
        await load();
      }
    } catch {
      setClearDraftsResult({ deleted: 0, error: 'Network error' });
    } finally {
      setClearingDrafts(false);
    }
  };

  // Re-trigger send while there are remaining unsent drafts
  const continueSend = () => {
    setSendResult(null);
    runSend();
  };

  const updateProspectStatus = async (prospectId: string, status: string, extra?: { linkedUrl?: string }) => {
    setUpdatingProspect(prospectId);
    try {
      const res = await fetch(`/api/bl/prospects/${prospectId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...extra }),
      });
      if (res.ok) await load();
    } finally {
      setUpdatingProspect(null);
    }
  };

  const deleteProspect = async (prospectId: string) => {
    try {
      await fetch(`/api/bl/prospects/${prospectId}`, { method: 'DELETE' });
      await load();
    } catch { /* silent */ }
  };

  const confirmLinked = async () => {
    if (!linkedModal) return;
    const url = linkedUrlInput.trim();
    await updateProspectStatus(linkedModal.prospect.id, 'linked', url ? { linkedUrl: url } : undefined);
    setLinkedModal(null);
    setLinkedUrlInput('');
  };

  const parseRows = async (): Promise<{ url: string; email?: string; title?: string }[]> => {
    if (importTab === 'paste') {
      return importText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split(',').map((p) => p.trim());
          return { url: parts[0], email: parts[1] || undefined, title: parts[2] || undefined };
        });
    }
    if (!importFile) return [];

    const isExcel = /\.(xlsx|xls)$/i.test(importFile.name);

    if (isExcel) {
      const buffer = await importFile.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, string>>(ws, { defval: '' });
      return rows.map((row) => {
        const url   = row['url'] ?? row['URL'] ?? row['link'] ?? row['Link'] ?? Object.values(row)[0] ?? '';
        const email = row['email'] ?? row['Email'] ?? row['EMAIL'] ?? Object.values(row)[1] ?? '';
        const title = row['title'] ?? row['Title'] ?? row['name'] ?? row['Name'] ?? Object.values(row)[2] ?? '';
        return { url: String(url).trim(), email: String(email).trim() || undefined, title: String(title).trim() || undefined };
      }).filter((r) => r.url);
    }

    const text  = await importFile.text();
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const start = lines[0]?.toLowerCase().includes('url') ? 1 : 0;
    return lines.slice(start).map((line) => {
      const parts = line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
      return { url: parts[0], email: parts[1] || undefined, title: parts[2] || undefined };
    });
  };

  const runImport = async () => {
    setImporting(true);
    setImportResult(null);
    try {
      const rows = await parseRows();
      if (!rows.length) return;
      const res = await fetch(`/api/bl/campaigns/${id}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      });
      const data = await res.json();
      setImportResult(data);
      if (res.ok && data.imported > 0) await load();
    } finally {
      setImporting(false);
    }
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
        <Link href="/admin/backlinks" className="text-teal-400 text-sm mt-2 inline-block">← Back to campaigns</Link>
      </div>
    );
  }

  const sc            = campaign._statusCounts ?? {};
  const unscraped     = campaign._unscrapedCount ?? 0;
  const noEmailCount  = (sc['discovered'] ?? 0) - unscraped;
  const sentCount     = campaign._sentEmailCount ?? 0;
  const openedCount   = campaign._openedEmailCount ?? 0;
  const openRate      = sentCount > 0 ? Math.round((openedCount / sentCount) * 100) : null;
  const totalPages    = Math.ceil(campaign._prospectTotal / PAGE_SIZE);
  const isFiltered    = !!(filter.q || filter.status);
  const totalProspects = Object.values(sc).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors mt-0.5"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-black text-white truncate">{campaign.name}</h1>
            <CampaignStatusBadge status={campaign.status} />
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              {GOAL_LABELS[campaign.goal] ?? campaign.goal}
            </span>
          </div>
          <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
            <span className="font-mono bg-slate-900 px-2 py-0.5 rounded text-teal-300">{campaign.keyword}</span>
            <span>Created {fmt(campaign.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Pipeline stats — clickable to filter */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Discovered',  key: 'discovered',  color: 'text-slate-300',   bg: 'bg-slate-800/40', border: 'border-slate-700',    ring: 'ring-slate-500' },
          { label: 'Email Found', key: 'email_found', color: 'text-indigo-400',  bg: 'bg-slate-800/40', border: 'border-slate-700',    ring: 'ring-indigo-500' },
          { label: 'Emailed',     key: 'emailed',     color: 'text-teal-400',    bg: 'bg-slate-800/40', border: 'border-slate-700',    ring: 'ring-teal-500' },
          { label: 'Linked',      key: 'linked',      color: 'text-emerald-400', bg: 'bg-slate-800/40', border: 'border-slate-700',    ring: 'ring-emerald-500' },
          { label: 'Rejected',    key: 'rejected',    color: 'text-rose-400',    bg: 'bg-rose-500/5',   border: 'border-rose-500/20',  ring: 'ring-rose-500' },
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

      {/* Analytics row */}
      {sentCount > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Sent',      value: sentCount,                                              color: 'text-teal-400',    statusKey: null },
            { label: 'Open Rate', value: openRate !== null ? `${openRate}%` : '—',               color: 'text-amber-400',   statusKey: null },
            { label: 'Replied',   value: sc['replied'] ?? 0,                                     color: 'text-emerald-400', statusKey: 'replied' },
            { label: 'Linked',    value: sc['linked'] ?? 0,                                      color: 'text-emerald-300', statusKey: 'linked' },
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

      {/* Campaign Actions */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Campaign Actions</div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/backlinks/crm"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
            >
              <Kanban className="w-3.5 h-3.5" /> CRM View
            </Link>
            <Link
              href="/admin/backlinks/links"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
            >
              <Link2 className="w-3.5 h-3.5" /> Backlinks
            </Link>
            <a
              href={`/api/bl/campaigns/${id}/export`}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-bold border border-slate-600/60 transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </a>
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
            {searching ? 'Searching…' : 'Find Opportunities'}
          </button>
          <button
            type="button"
            onClick={runScrape}
            disabled={scraping || unscraped === 0}
            title={noEmailCount > 0 ? `${noEmailCount} already scraped — no email found on their sites` : undefined}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold border border-indigo-500/20 transition-colors disabled:opacity-50"
          >
            {scraping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            {scraping
              ? scrapeResult
                ? `Scraping… (${scrapeResult.remaining} left)`
                : 'Starting…'
              : `Extract Emails${unscraped > 0 ? ` (${unscraped})` : ''}`}
          </button>
          {!scraping && noEmailCount > 0 && (
            <span className="text-[10px] text-slate-500 self-center">
              {noEmailCount} no-email
            </span>
          )}
          <button
            type="button"
            onClick={runDraft}
            disabled={drafting || (sc['email_found'] ?? 0) === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/20 transition-colors disabled:opacity-50"
          >
            {drafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            {drafting ? 'Drafting…' : 'Draft Emails (AI)'}
          </button>
          <button
            type="button"
            onClick={runSend}
            disabled={sending || (sc['email_found'] ?? 0) === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/20 transition-colors disabled:opacity-50"
          >
            {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            {sending ? 'Sending…' : 'Send Batch (5)'}
          </button>
          {confirmClearDrafts ? (
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[10px] text-rose-400 font-bold">Delete all unsent drafts?</span>
              <button
                type="button"
                onClick={runClearDrafts}
                disabled={clearingDrafts}
                className="px-2 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-[10px] font-bold border border-rose-500/30 transition-colors disabled:opacity-50"
              >Yes</button>
              <button
                type="button"
                onClick={() => setConfirmClearDrafts(false)}
                className="px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 text-[10px] font-bold transition-colors"
              >No</button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearDrafts(true)}
              disabled={clearingDrafts}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-bold border border-rose-500/20 transition-colors disabled:opacity-50"
            >
              {clearingDrafts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              {clearingDrafts ? 'Clearing…' : 'Clear Drafts'}
            </button>
          )}
        </div>
        {searchResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${searchResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {searchResult.error ?? `Found ${searchResult.created} new prospect${searchResult.created !== 1 ? 's' : ''} — ${searchResult.total} total in this campaign.`}
          </p>
        )}
        {scrapeResult && !scraping && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${scrapeResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {scrapeResult.error ?? `Scraped ${scrapeResult.scraped} site${scrapeResult.scraped !== 1 ? 's' : ''} — found ${scrapeResult.found} email${scrapeResult.found !== 1 ? 's' : ''}.`}
          </p>
        )}
        {draftResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${draftResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {draftResult.error ?? `AI drafted ${draftResult.drafted}/${draftResult.total} email${draftResult.total !== 1 ? 's' : ''}${draftResult.failed > 0 ? ` (${draftResult.failed} failed)` : ''}.`}
          </p>
        )}
        {clearDraftsResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${clearDraftsResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-slate-700/50 text-slate-400 border-slate-600/50'}`}>
            {clearDraftsResult.error ?? `Deleted ${clearDraftsResult.deleted} unsent draft${clearDraftsResult.deleted !== 1 ? 's' : ''}. Run Draft Emails (AI) to regenerate.`}
          </p>
        )}
        {sendResult && (
          <div className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg border text-[11px] ${sendResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            <span>
              {sendResult.error ?? sendResult.message ?? (
                <>
                  Sent {sendResult.sent} email{sendResult.sent !== 1 ? 's' : ''}
                  {sendResult.failed > 0 && ` (${sendResult.failed} failed)`}
                  {(sendResult.remaining ?? 0) > 0 && ` — ${sendResult.remaining} more ready`}
                </>
              )}
            </span>
            {!sendResult.error && !sendResult.message && (sendResult.remaining ?? 0) > 0 && (
              <button
                type="button"
                onClick={continueSend}
                disabled={sending}
                className="shrink-0 px-2 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 font-bold text-[10px] border border-emerald-500/30 transition-colors disabled:opacity-50"
              >
                Send next 5
              </button>
            )}
          </div>
        )}
      </div>

      {/* Prospect list */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
        {/* List header + active filter chip */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mr-auto">
            Prospects ({isFiltered ? `${campaign._prospectTotal} of ${totalProspects}` : totalProspects})
          </div>
          {filter.status && (
            <button
              type="button"
              onClick={() => setFilter((f) => ({ ...f, status: null, page: 1 }))}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-400 text-[10px] font-bold border border-slate-600/60 transition-colors"
            >
              <X className="w-3 h-3" /> {filter.status.replace('_', ' ')}
            </button>
          )}
        </div>

        {/* Search input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500 pointer-events-none" />
          <input
            type="text"
            placeholder="Search domain, email, title…"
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
              : 'No prospects yet. Run "Find Opportunities" (Phase 2) to populate this list.'}
          </p>
        ) : (
          <div className="space-y-2">
            {campaign.prospects.map((p) => (
              <ProspectRow
                key={p.id}
                prospect={p}
                onPreview={(pr, em) => setPreviewEmail({ prospect: pr, email: em })}
                onStatus={updateProspectStatus}
                onLinked={(pr) => { setLinkedModal({ prospect: pr }); setLinkedUrlInput(''); }}
                onDelete={deleteProspect}
                onDraftComplete={load}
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

      {/* Linked URL modal */}
      {linkedModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-700/60">
              <div className="text-xs font-extrabold uppercase tracking-wider text-teal-400 mb-0.5">Mark as Linked</div>
              <div className="text-sm font-bold text-white">{linkedModal.prospect.domain}</div>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">URL where your backlink appears</label>
                <input
                  type="url"
                  value={linkedUrlInput}
                  onChange={(e) => setLinkedUrlInput(e.target.value)}
                  placeholder="https://theirsite.com/blog/article-name"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-teal-500"
                />
                <p className="text-[10px] text-slate-500">Optional — you can add this later from the Backlinks page.</p>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-700/60 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkedModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmLinked}
                className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black transition-colors"
              >
                Confirm Linked
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email preview modal */}
      {previewEmail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/60">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-0.5">AI Draft Preview</div>
                <div className="text-sm font-bold text-white">{previewEmail.prospect.domain}</div>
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
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">Import Prospects</div>
                <div className="text-sm font-bold text-white">Add your own list to this campaign</div>
              </div>
              <button type="button" onClick={() => setImportModal(false)} className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex border-b border-slate-700/60 shrink-0">
              {(['paste', 'csv'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setImportTab(tab); setImportResult(null); }}
                  className={`flex-1 py-2.5 text-xs font-bold transition-colors ${
                    importTab === tab
                      ? 'text-teal-400 border-b-2 border-teal-500'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {tab === 'paste' ? 'Paste URLs' : 'Upload File'}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {importTab === 'paste' ? (
                <div className="space-y-2">
                  <p className="text-[11px] text-slate-400">
                    One entry per line. Format: <span className="font-mono text-teal-300">url, email (optional), title (optional)</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Examples:<br />
                    <span className="font-mono">https://healthblog.com</span><br />
                    <span className="font-mono">healthblog.com, editor@healthblog.com, Health Blog</span>
                  </p>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder={'https://example.com\nhttps://another.com, contact@another.com'}
                    rows={10}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-teal-500 font-mono resize-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-400">
                    Columns: <span className="font-mono text-teal-300">url, email (optional), title (optional)</span>. Header row auto-detected. Excel and CSV both supported.
                  </p>
                  <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-slate-700 hover:border-teal-500/50 rounded-xl p-8 cursor-pointer transition-colors">
                    <Upload className="w-6 h-6 text-slate-500" />
                    <span className="text-sm text-slate-400">
                      {importFile ? importFile.name : 'Click to upload Excel or CSV'}
                    </span>
                    <span className="text-[11px] text-slate-600">.xlsx / .xls / .csv — max 500 rows</span>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                      className="hidden"
                      onChange={(e) => { setImportFile(e.target.files?.[0] ?? null); setImportResult(null); }}
                    />
                  </label>
                </div>
              )}

              {importResult && (
                <div className={`text-[11px] px-3 py-2.5 rounded-xl border ${
                  importResult.errors.length > 0
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  <p className="font-bold">
                    {importResult.imported} imported, {importResult.skipped} skipped (duplicates)
                  </p>
                  {importResult.errors.length > 0 && (
                    <ul className="mt-1 space-y-0.5 text-rose-400">
                      {importResult.errors.map((e, i) => <li key={i}>{e}</li>)}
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
