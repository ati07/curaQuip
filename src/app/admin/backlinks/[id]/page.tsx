'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Link2, ArrowLeft, Loader2, Search, Mail, Send,
  CheckCircle2, PauseCircle, Archive, ExternalLink,
  ChevronDown, ChevronUp,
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
}

const GOAL_LABELS: Record<string, string> = {
  guest_post: 'Guest Post',
  link_insert: 'Link Insert',
  resource_page: 'Resource Page',
  broken_link: 'Broken Link',
};

const STATUS_COLORS: Record<string, string> = {
  discovered: 'bg-slate-500/10 text-slate-400 border-slate-700',
  email_found: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  emailed: 'bg-teal-500/10 text-teal-400 border-teal-500/20',
  followed_up: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  replied: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  linked: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  rejected: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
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

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function ProspectRow({ prospect }: { prospect: Prospect }) {
  const [open, setOpen] = useState(false);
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
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={prospect.url}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-lg text-slate-500 hover:text-teal-400 hover:bg-teal-500/10 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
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
      {open && prospect.emails.length > 0 && (
        <div className="border-t border-slate-700/60 p-4 space-y-3 bg-slate-800/30">
          {prospect.emails.map((email) => (
            <div key={email.id} className="space-y-1">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="font-bold text-slate-300">{email.subject}</span>
                <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-400 font-mono">{email.type}</span>
                {email.sentAt && <span className="text-slate-500">Sent {fmt(email.sentAt)}</span>}
                {email.openedAt && <span className="text-emerald-400">Opened {fmt(email.openedAt)}</span>}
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
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<{ created: number; total: number; error?: string } | null>(null);
  const [scraping, setScraping] = useState(false);
  const [scrapeResult, setScrapeResult] = useState<{ scraped: number; found: number; error?: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}`);
      if (res.ok) setCampaign(await res.json());
    } finally {
      setLoading(false);
    }
  };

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
    try {
      const res = await fetch(`/api/bl/campaigns/${id}/scrape`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setScrapeResult({ scraped: 0, found: 0, error: data.error ?? 'Scrape failed' });
      } else {
        setScrapeResult(data);
        await load();
      }
    } catch {
      setScrapeResult({ scraped: 0, found: 0, error: 'Network error — please try again' });
    } finally {
      setScraping(false);
    }
  };

  useEffect(() => { load(); }, [id]);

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

  const statuses = campaign.prospects.reduce<Record<string, number>>((acc, p) => {
    acc[p.status] = (acc[p.status] ?? 0) + 1;
    return acc;
  }, {});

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

      {/* Pipeline stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Discovered', key: 'discovered', color: 'text-slate-300' },
          { label: 'Email Found', key: 'email_found', color: 'text-indigo-400' },
          { label: 'Emailed', key: 'emailed', color: 'text-teal-400' },
          { label: 'Linked', key: 'linked', color: 'text-emerald-400' },
        ].map(({ label, key, color }) => (
          <div key={key} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-4">
            <div className={`text-2xl font-black ${color}`}>{statuses[key] ?? 0}</div>
            <div className="text-xs text-slate-400 mt-0.5">{label}</div>
          </div>
        ))}
      </div>

      {/* Campaign Actions */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Campaign Actions</div>
        <div className="flex gap-2 flex-wrap">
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
            disabled={scraping || !campaign.prospects.some((p) => p.status === 'discovered')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold border border-indigo-500/20 transition-colors disabled:opacity-50"
          >
            {scraping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            {scraping ? 'Scraping…' : 'Extract Emails'}
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500/10 text-amber-400 text-xs font-bold border border-amber-500/20 opacity-40 cursor-not-allowed"
            title="Available in Phase 4"
          >
            <Link2 className="w-3.5 h-3.5" /> Draft Emails (AI)
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 text-emerald-400 text-xs font-bold border border-emerald-500/20 opacity-40 cursor-not-allowed"
            title="Available in Phase 5"
          >
            <Send className="w-3.5 h-3.5" /> Send All
          </button>
        </div>
        {searchResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${searchResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {searchResult.error ?? `Found ${searchResult.created} new prospect${searchResult.created !== 1 ? 's' : ''} — ${searchResult.total} total in this campaign.`}
          </p>
        )}
        {scrapeResult && (
          <p className={`text-[11px] px-3 py-2 rounded-lg border ${scrapeResult.error ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
            {scrapeResult.error ?? `Scraped ${scrapeResult.scraped} site${scrapeResult.scraped !== 1 ? 's' : ''} — found ${scrapeResult.found} email${scrapeResult.found !== 1 ? 's' : ''}.`}
          </p>
        )}
      </div>

      {/* Prospects table */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
          Prospects ({campaign.prospects.length})
        </div>
        {campaign.prospects.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No prospects yet. Run "Find Opportunities" (Phase 2) to populate this list.
          </p>
        ) : (
          <div className="space-y-2">
            {campaign.prospects.map((p) => <ProspectRow key={p.id} prospect={p} />)}
          </div>
        )}
      </div>
    </div>
  );
}
