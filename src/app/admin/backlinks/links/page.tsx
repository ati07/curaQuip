'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { ArrowLeft, Loader2, ExternalLink, CheckCircle2, Clock, RefreshCw, Link2 } from 'lucide-react';

interface LinkedProspect {
  id: string;
  domain: string;
  url: string;
  status: string;
  linkedUrl: string | null;
  linkedAnchor: string | null;
  verifiedAt: string | null;
  createdAt: string;
  campaign: { id: string; name: string; keyword: string };
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function BacklinksEarnedPage() {
  const [links, setLinks] = useState<LinkedProspect[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bl/crm');
      if (res.ok) {
        const all = await res.json() as LinkedProspect[];
        setLinks(all.filter((p) => p.status === 'linked'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const verify = async (id: string) => {
    setVerifying(id);
    try {
      const res = await fetch(`/api/bl/prospects/${id}/verify`, { method: 'POST' });
      const data = await res.json() as { verified: boolean; anchor: string | null };
      if (data.verified) {
        setLinks((prev) => prev.map((l) =>
          l.id === id ? { ...l, linkedAnchor: data.anchor, verifiedAt: new Date().toISOString() } : l
        ));
      } else {
        alert('Link not found on that page. The page may not have published yet.');
      }
    } finally {
      setVerifying(null);
    }
  };

  const verified = links.filter((l) => l.verifiedAt);
  const pending = links.filter((l) => !l.verifiedAt);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Link href="/admin/backlinks" className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-black text-white">Earned Backlinks</h1>
          <p className="text-xs text-slate-400">All confirmed and pending links to zimedcare.com</p>
        </div>
      </div>

      {/* Stats */}
      {!loading && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total Links', value: links.length, color: 'text-white' },
            { label: 'Verified Live', value: verified.length, color: 'text-emerald-400' },
            { label: 'Awaiting Verify', value: pending.length, color: 'text-amber-400' },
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
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : links.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <Link2 className="w-10 h-10 text-slate-600 mx-auto" />
          <p className="text-slate-400 text-sm">No backlinks recorded yet.</p>
          <p className="text-slate-500 text-xs">When a prospect confirms they have published your link, mark them as Linked and enter the URL.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {links.map((l) => (
            <div key={l.id} className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 flex items-start gap-4 flex-wrap hover:border-slate-600 transition-colors">
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-white">{l.domain}</span>
                  {l.verifiedAt ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Verified {fmt(l.verifiedAt)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                      <Clock className="w-2.5 h-2.5" /> Not verified
                    </span>
                  )}
                </div>

                {l.linkedUrl && (
                  <a
                    href={l.linkedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 transition-colors truncate max-w-full"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{l.linkedUrl}</span>
                  </a>
                )}

                {l.linkedAnchor && (
                  <div className="text-xs text-slate-400">
                    Anchor: <span className="text-slate-200 font-mono bg-slate-900/60 px-1.5 py-0.5 rounded">{l.linkedAnchor}</span>
                  </div>
                )}

                <div className="text-[11px] text-slate-500">
                  Campaign: <Link href={`/admin/backlinks/${l.campaign.id}`} className="text-slate-400 hover:text-teal-400 transition-colors">{l.campaign.name}</Link>
                  {' · '}
                  <span className="font-mono text-teal-500/70">{l.campaign.keyword}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {l.linkedUrl && (
                  <button
                    type="button"
                    disabled={verifying === l.id}
                    onClick={() => verify(l.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-600/60 transition-colors disabled:opacity-50"
                  >
                    {verifying === l.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
                    Verify
                  </button>
                )}
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-teal-400 hover:bg-teal-500/10 transition-colors"
                  title="Open prospect's original page"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
