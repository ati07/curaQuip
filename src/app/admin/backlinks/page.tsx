'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Link2, Plus, Loader2, Trash2, ExternalLink,
  Target, CheckCircle2, PauseCircle, Archive, Kanban, PlayCircle, Bot, ScrollText,
  BarChart3, Settings2, Save, Mail, MessageSquareReply, ExternalLink as LinkIcon, Send,
} from 'lucide-react';

interface BLSettings {
  dailySendLimit: number;
  sendDays: number[];
  searchThreshold: number;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Campaign {
  id: string;
  name: string;
  keyword: string;
  goal: string;
  status: string;
  createdAt: string;
  _count: { prospects: number };
  statusCounts: Record<string, number>;
  withEmail: number;
}

const GOAL_LABELS: Record<string, string> = {
  guest_post: 'Guest Post',
  link_insert: 'Link Insert',
  resource_page: 'Resource Page',
  broken_link: 'Broken Link',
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
      <Archive className="w-3 h-3" /> Completed
    </span>
  );
}

function fmt(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function StatChip({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-semibold ${color} bg-slate-700/50 px-2 py-0.5 rounded-md`}>
      {icon}
      <span className="tabular-nums font-black">{value.toLocaleString()}</span>
      <span className="text-slate-400 font-normal">{label}</span>
    </span>
  );
}

function CampaignSummary({ c }: { c: Campaign }) {
  const sc = c.statusCounts;
  const emailed = (sc.emailed ?? 0) + (sc.followed_up ?? 0) + (sc.replied ?? 0) + (sc.linked ?? 0) + (sc.rejected ?? 0);
  const replied = sc.replied ?? 0;
  const linked = sc.linked ?? 0;
  const toSend = Math.max(0, c.withEmail - emailed);
  const pct = c.withEmail > 0 ? Math.round((emailed / c.withEmail) * 100) : 0;

  return (
    <div className="mt-3 pt-3 border-t border-slate-700/60 space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full bg-teal-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[10px] text-slate-400 shrink-0 tabular-nums">
          {emailed}/{c.withEmail} emailed ({pct}%)
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <StatChip icon={<Mail className="w-3 h-3" />} label="Emailed" value={emailed} color="text-sky-400" />
        <StatChip icon={<MessageSquareReply className="w-3 h-3" />} label="Replied" value={replied} color="text-violet-400" />
        <StatChip icon={<LinkIcon className="w-3 h-3" />} label="Linked" value={linked} color="text-emerald-400" />
        <StatChip icon={<Send className="w-3 h-3" />} label="To Send" value={toSend} color="text-amber-400" />
      </div>
    </div>
  );
}

export default function BacklinksPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  // Settings state
  const [settings, setSettings] = useState<BLSettings>({ dailySendLimit: 30, sendDays: [1, 2, 3, 4], searchThreshold: 15 });
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bl/campaigns');
      setCampaigns(await res.json());
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch('/api/bl/settings');
      if (res.ok) setSettings(await res.json());
    } finally {
      setSettingsLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/bl/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSaveMsg('Saved');
        setTimeout(() => setSaveMsg(null), 2500);
      } else {
        const err = await res.json() as { error?: string };
        setSaveMsg(err.error ?? 'Failed to save');
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleDay = (day: number) => {
    setSettings((prev) => ({
      ...prev,
      sendDays: prev.sendDays.includes(day)
        ? prev.sendDays.filter((d) => d !== day)
        : [...prev.sendDays, day].sort(),
    }));
  };

  useEffect(() => { load(); loadSettings(); }, []);

  const toggleStatus = async (id: string, currentStatus: string) => {
    const next = currentStatus === 'active' ? 'paused' : 'active';
    setToggling(id);
    try {
      const res = await fetch(`/api/bl/campaigns/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        setCampaigns((prev) => prev.map((c) => c.id === id ? { ...c, status: next } : c));
      }
    } finally {
      setToggling(null);
    }
  };

  const deleteCampaign = async (id: string, name: string) => {
    if (!confirm(`Delete campaign "${name}"? This will also delete all prospects and emails.`)) return;
    setDeleting(id);
    try {
      await fetch(`/api/bl/campaigns/${id}`, { method: 'DELETE' });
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
            <Link2 className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Backlink Builder</h1>
            <p className="text-xs text-slate-400">AI-powered outreach campaigns — $0/mo vs Respona's $169/mo</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/backlinks/analytics"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <BarChart3 className="w-4 h-4" /> Analytics
          </Link>
          <Link
            href="/admin/backlinks/logs"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <ScrollText className="w-4 h-4" /> Logs
          </Link>
          <Link
            href="/admin/backlinks/agent"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <Bot className="w-4 h-4" /> Monitor
          </Link>
          <Link
            href="/admin/backlinks/links"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <Link2 className="w-4 h-4" /> Backlinks
          </Link>
          <Link
            href="/admin/backlinks/crm"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-sm font-bold border border-slate-600/60 transition-colors"
          >
            <Kanban className="w-4 h-4" /> CRM View
          </Link>
          <Link
            href="/admin/backlinks/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-black transition-colors"
          >
            <Plus className="w-4 h-4" /> New Campaign
          </Link>
        </div>
      </div>

      {/* Stats row */}
      {!loading && campaigns.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Campaigns', value: campaigns.length },
            { label: 'Active', value: campaigns.filter((c) => c.status === 'active').length },
            { label: 'Total Prospects', value: campaigns.reduce((s, c) => s + c._count.prospects, 0) },
            { label: 'Completed', value: campaigns.filter((c) => c.status === 'completed').length },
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
              Create your first outreach campaign. Enter a keyword and let the AI find backlink opportunities, extract emails, and write personalised pitches.
            </p>
          </div>
          <Link
            href="/admin/backlinks/new"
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
              className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 hover:border-slate-600 transition-colors"
            >
              {/* Top row */}
              <div className="flex items-start gap-4 flex-wrap">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-black text-white truncate">{c.name}</span>
                    <StatusBadge status={c.status} />
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {GOAL_LABELS[c.goal] ?? c.goal}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400 flex-wrap">
                    <span className="font-mono bg-slate-900 px-2 py-0.5 rounded text-teal-300">{c.keyword}</span>
                    <span>{c._count.prospects.toLocaleString()} prospect{c._count.prospects !== 1 ? 's' : ''}</span>
                    <span>Created {fmt(c.createdAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {c.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => toggleStatus(c.id, c.status)}
                      disabled={toggling === c.id}
                      title={c.status === 'active' ? 'Pause campaign' : 'Resume campaign'}
                      className={`p-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                        c.status === 'active'
                          ? 'text-amber-400 hover:bg-amber-500/10'
                          : 'text-emerald-400 hover:bg-emerald-500/10'
                      }`}
                    >
                      {toggling === c.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : c.status === 'active'
                          ? <PauseCircle className="w-4 h-4" />
                          : <PlayCircle className="w-4 h-4" />}
                    </button>
                  )}
                  <Link
                    href={`/admin/backlinks/${c.id}`}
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

              {/* Summary bar */}
              {c.statusCounts && <CampaignSummary c={c} />}
            </div>
          ))}
        </div>
      )}
      {/* Pipeline Settings */}
      <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-5">
          <Settings2 className="w-4 h-4 text-slate-400" />
          <h2 className="text-sm font-extrabold text-white">Pipeline Settings</h2>
        </div>

        {settingsLoading ? (
          <div className="flex items-center gap-2 text-slate-400 text-sm py-4">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading settings…
          </div>
        ) : (
          <div className="space-y-5">
            {/* Daily send limit */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="w-48 shrink-0">
                <div className="text-xs font-bold text-white">Daily Send Limit</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Max outreach emails per day</div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={settings.dailySendLimit}
                  onChange={(e) => setSettings((p) => ({ ...p, dailySendLimit: parseInt(e.target.value) || 1 }))}
                  className="w-20 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-600 text-white text-sm font-bold text-center focus:outline-none focus:border-teal-500"
                />
                <span className="text-xs text-slate-400">emails / day</span>
              </div>
            </div>

            {/* Search threshold */}
            <div className="flex items-center gap-4 flex-wrap">
              <div className="w-48 shrink-0">
                <div className="text-xs font-bold text-white">Search Threshold</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Re-search when pipeline drops below</div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={settings.searchThreshold}
                  onChange={(e) => setSettings((p) => ({ ...p, searchThreshold: parseInt(e.target.value) || 1 }))}
                  className="w-20 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-600 text-white text-sm font-bold text-center focus:outline-none focus:border-teal-500"
                />
                <span className="text-xs text-slate-400">prospects</span>
              </div>
            </div>

            {/* Send days */}
            <div className="flex items-start gap-4 flex-wrap">
              <div className="w-48 shrink-0">
                <div className="text-xs font-bold text-white">Send Days</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Days emails are allowed to send</div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {DAY_LABELS.map((label, day) => {
                  const active = settings.sendDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleDay(day)}
                      className={`w-11 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                        active
                          ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                          : 'bg-slate-800 text-slate-500 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Save */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={saveSettings}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-sm font-black transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
              {saveMsg && (
                <span className={`text-xs font-bold ${saveMsg === 'Saved' ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {saveMsg === 'Saved' ? '✓ Saved' : saveMsg}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
