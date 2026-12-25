'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpRight, AlertCircle, Info, Zap, Megaphone, X, Loader2, ExternalLink } from 'lucide-react';

interface BacklinkSnapshot {
  id: string; domain: string; backlinksTotal: number;
  referringDomains: number; dofollow: number; nofollow: number;
  rank: number | null; ranAt: string;
  _count: { rows: number };
}
interface BacklinkRow {
  id: string; referringDomain: string; anchor: string | null;
  backlinkCount: number; dofollow: boolean; domainRank: number | null;
}
interface CreateResult {
  campaignId?: string; campaignName?: string;
  created?: number; skipped?: number; total?: number;
  error?: string;
}

export default function SeoBacklinksPage() {
  const [snapshots, setSnapshots] = useState<BacklinkSnapshot[]>([]);
  const [rows, setRows]           = useState<BacklinkRow[]>([]);
  const [activeSnap, setActiveSnap] = useState<string | null>(null);
  const [domain, setDomain]       = useState('zimedcare.com');
  const [limit, setLimit]         = useState(1000);
  const [running, setRunning]     = useState(false);
  const [error, setError]         = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [costInfo, setCostInfo]   = useState<{ balance: number; estimates: Record<string, { usd: number; label: string }> } | null>(null);

  // Create-campaign modal
  const [createModal, setCreateModal] = useState<{ snapshot: BacklinkSnapshot } | null>(null);
  const [creating, setCreating]       = useState(false);
  const [createResult, setCreateResult] = useState<CreateResult | null>(null);
  const [form, setForm] = useState({ name: '', keyword: '', minDr: 10, maxProspects: 200 });

  const loadRows = async (snapshotId: string) => {
    setActiveSnap(snapshotId);
    setRows([]);
    try {
      const r = await fetch(`/api/dataforseo/backlinks?snapshotId=${snapshotId}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const data = await r.json();
      if (!Array.isArray(data)) throw new Error(data.error ?? 'Unexpected response');
      setRows(data);
    } catch (e) { setError(String(e)); }
  };

  useEffect(() => {
    fetch('/api/dataforseo/cost').then(r => r.json()).then(d => setCostInfo(d)).catch(() => {});
    fetch('/api/dataforseo/backlinks')
      .then(r => r.json())
      .then((d: BacklinkSnapshot[]) => {
        setSnapshots(d);
        if (d.length > 0 && d[0]._count.rows > 0) loadRows(d[0].id);
      })
      .catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRun = async () => {
    if (!confirmed) { setError('Confirm cost acknowledgement first.'); return; }
    setRunning(true); setError(null);
    try {
      const r = await fetch('/api/dataforseo/backlinks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ domain, limit, confirmed: true }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      const res = await r.json();
      const updated: BacklinkSnapshot[] = await fetch('/api/dataforseo/backlinks').then(r => r.json());
      setSnapshots(updated);
      setConfirmed(false);
      if (res.snapshotId) await loadRows(res.snapshotId);
    } catch (e) { setError(String(e)); }
    finally { setRunning(false); }
  };

  const openCreateModal = (s: BacklinkSnapshot, e: React.MouseEvent) => {
    e.stopPropagation();
    setCreateModal({ snapshot: s });
    setForm({
      name: `${s.domain} Competitor Outreach`,
      keyword: 'medical equipment rental India',
      minDr: 10,
      maxProspects: 200,
    });
    setCreateResult(null);
  };

  const runCreate = async () => {
    if (!createModal) return;
    setCreating(true);
    setCreateResult(null);
    try {
      const res = await fetch(
        `/api/seo/backlinks/${createModal.snapshot.id}/create-campaign`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            campaignName:  form.name,
            keyword:       form.keyword,
            minDomainRank: form.minDr,
            maxProspects:  form.maxProspects,
          }),
        },
      );
      const data = await res.json() as CreateResult;
      if (!res.ok) throw new Error(data.error ?? 'Failed to create campaign');
      setCreateResult(data);
    } catch (err) {
      setCreateResult({ error: String(err) });
    } finally {
      setCreating(false);
    }
  };

  const est = costInfo?.estimates?.['backlinks'];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <ArrowUpRight className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">Backlinks</h1>
      </div>

      {costInfo && (
        <div className="flex items-start gap-2 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          Balance: <strong className="ml-1">${costInfo.balance?.toFixed(4)}</strong>
          {est && <> · ~<strong>${est.usd} {est.label}</strong></>}
        </div>
      )}

      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-4">
        <div className="text-xs font-bold text-slate-300">Pull Backlinks</div>
        <div className="flex gap-3">
          <input
            value={domain}
            onChange={e => setDomain(e.target.value)}
            placeholder="zimedcare.com"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
          />
          <select
            value={limit}
            onChange={e => setLimit(Number(e.target.value))}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-teal-500"
          >
            <option value={500}>500 rows</option>
            <option value={1000}>1,000 rows</option>
            <option value={5000}>5,000 rows</option>
          </select>
        </div>
        <label className="flex items-start gap-2 text-xs text-amber-300 cursor-pointer">
          <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} className="mt-0.5" />
          I understand this costs ~${est?.usd ?? '0.003'} per 1k rows and will charge my DataForSEO account.
        </label>
        <button
          onClick={handleRun}
          disabled={running || !confirmed}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
        >
          <Zap className="w-3.5 h-3.5" />{running ? 'Running…' : 'Pull Backlinks'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}

      {snapshots.length > 0 && (
        <div className="space-y-3">
          <div className="text-xs font-bold text-slate-300">Snapshots</div>
          <div className="grid md:grid-cols-2 gap-3">
            {snapshots.map(s => (
              <div
                key={s.id}
                className={`p-4 rounded-2xl bg-slate-800/60 border transition-colors space-y-3 ${activeSnap === s.id ? 'border-teal-500/50' : 'border-slate-700/60'}`}
              >
                {/* Stats row — click to load rows */}
                <button
                  type="button"
                  onClick={() => loadRows(s.id)}
                  className="w-full text-left space-y-2"
                >
                  <div className="text-xs font-bold text-teal-300">{s.domain}</div>
                  <div className="flex gap-4 text-xs">
                    <span className="text-white font-bold">{s.backlinksTotal.toLocaleString()}</span>
                    <span className="text-slate-400">backlinks</span>
                    <span className="text-white font-bold">{s.referringDomains.toLocaleString()}</span>
                    <span className="text-slate-400">domains</span>
                    <span className={s._count.rows > 0 ? 'text-teal-400' : 'text-rose-400'}>
                      {s._count.rows} rows
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">{new Date(s.ranAt).toLocaleDateString('en-IN')}</div>
                </button>

                {/* Create Outreach Campaign button */}
                {s._count.rows > 0 && (
                  <button
                    type="button"
                    onClick={(e) => openCreateModal(s, e)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 text-indigo-400 text-[11px] font-bold transition-colors"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    Create Outreach Campaign
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {rows.length === 0 && snapshots.length > 0 && activeSnap && (
        <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/40 text-xs text-slate-400 text-center">
          No rows found for this snapshot — the data may be stale. Re-run to pull fresh backlinks.
        </div>
      )}

      {rows.length > 0 && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-4 py-3 font-bold">Referring Domain</th>
                <th className="text-left px-4 py-3 font-bold">Anchor</th>
                <th className="text-right px-4 py-3 font-bold">DR</th>
                <th className="text-center px-4 py-3 font-bold">Dofollow</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b border-slate-700/30 hover:bg-slate-700/20">
                  <td className="px-4 py-2.5 text-teal-300 font-mono text-[11px]">{r.referringDomain}</td>
                  <td className="px-4 py-2.5 text-slate-300 max-w-xs truncate">{r.anchor ?? '—'}</td>
                  <td className="px-4 py-2.5 text-right text-slate-300">{r.domainRank ?? '—'}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={r.dofollow ? 'text-teal-400' : 'text-slate-600'}>{r.dofollow ? '✓' : '✗'}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Outreach Campaign modal */}
      {createModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-700/60">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-400 mb-0.5">
                  Create Outreach Campaign
                </div>
                <div className="text-sm font-bold text-white">
                  From {createModal.snapshot.domain} backlinks
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {createModal.snapshot._count.rows} rows in snapshot
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCreateModal(null)}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">Campaign Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400">Keyword (for AI context)</label>
                <input
                  type="text"
                  value={form.keyword}
                  onChange={e => setForm(f => ({ ...f, keyword: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400">Min Domain Rank</label>
                  <input
                    type="number"
                    min={0} max={100}
                    value={form.minDr}
                    onChange={e => setForm(f => ({ ...f, minDr: Number(e.target.value) }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500">Skip low-authority domains</p>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400">Max Prospects</label>
                  <input
                    type="number"
                    min={1} max={500}
                    value={form.maxProspects}
                    onChange={e => setForm(f => ({ ...f, maxProspects: Number(e.target.value) }))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                  <p className="text-[10px] text-slate-500">Cap at 500</p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20 text-[11px] text-indigo-300 leading-relaxed">
                Goal: <strong>Link Insert</strong> — these sites already link to {createModal.snapshot.domain},
                so the pitch will ask them to add Zimedcare too.
                The AI email draft is auto-personalised per site.
              </div>

              {createResult && (
                <div className={`px-3 py-2.5 rounded-xl border text-[11px] ${
                  createResult.error
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                }`}>
                  {createResult.error ? (
                    createResult.error
                  ) : (
                    <>
                      <p className="font-bold">
                        Campaign created with {createResult.created} prospects
                        ({createResult.skipped} filtered out — duplicates / blocked / low DR)
                      </p>
                      {createResult.campaignId && (
                        <Link
                          href={`/admin/backlinks/${createResult.campaignId}`}
                          className="inline-flex items-center gap-1 mt-1.5 text-teal-400 hover:text-teal-300 font-bold"
                        >
                          Open campaign <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-700/60 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
              >
                {createResult && !createResult.error ? 'Close' : 'Cancel'}
              </button>
              {!createResult?.campaignId && (
                <button
                  type="button"
                  onClick={runCreate}
                  disabled={creating || !form.name.trim() || !form.keyword.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 text-white text-xs font-black transition-colors"
                >
                  {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Megaphone className="w-3.5 h-3.5" />}
                  {creating ? 'Creating…' : 'Create Campaign'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
