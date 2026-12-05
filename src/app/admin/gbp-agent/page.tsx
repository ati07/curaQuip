'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Image from 'next/image';
import {
  Bot, CheckCircle2, Plug, RefreshCw, Star,
  MessageSquare, Image as ImageIcon, FileText, Loader2, AlertCircle,
  ChevronDown, ChevronUp, Upload, Trash2, Camera,
} from 'lucide-react';
import { uploadFilesToStore } from '@/lib/upload-client';

interface Connection {
  locationName: string;
  accountId: string;
  locationId: string;
  updatedAt: string;
}

interface Settings {
  agentEnabled: boolean;
  aiProvider: 'gemini' | 'anthropic';
  reviewsEnabled: boolean;
  postsEnabled: boolean;
  photosEnabled: boolean;
  replyTone: string;
  postTopics: string[];
}

interface ReviewLog {
  id: string;
  authorName: string;
  starRating: number;
  reviewText: string | null;
  aiReply: string;
  status: string;
  createdAt: string;
}

interface PostLog {
  id: string;
  googlePostId: string | null;
  content: string;
  photoUrl: string | null;
  status: string;
  createdAt: string;
}

interface GBPPhoto {
  id: string;
  url: string;
  caption: string | null;
  usedAt: string | null;
  uploadedAt: string;
}

function fmt(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: true,
  });
}

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`w-3 h-3 ${i <= n ? 'text-amber-400 fill-amber-400' : 'text-slate-600'}`} />
      ))}
    </span>
  );
}

function Toggle({ enabled, onChange }: { enabled: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!enabled)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${enabled ? 'bg-teal-500' : 'bg-slate-700'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${enabled ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  );
}

function ExpandablePost({ post }: { post: PostLog }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
            post.status === 'sent'
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
          }`}>{post.status}</span>
          <span className="text-xs text-slate-300">{post.content.slice(0, 60)}…</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-slate-500">{fmt(post.createdAt)}</span>
          <button type="button" onClick={() => setOpen((o) => !o)} className="text-slate-400 hover:text-white">
            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>
      {open && (
        <p className="text-xs text-slate-300 bg-slate-800/50 rounded-lg p-3 border border-slate-700/50 whitespace-pre-wrap">
          {post.content}
        </p>
      )}
    </div>
  );
}

function LocationIdForm({
  current,
  onSaved,
  onBanner,
}: {
  current: string;
  onSaved: () => void;
  onBanner: (b: { type: 'success' | 'error'; msg: string }) => void;
}) {
  const [locationId, setLocationId] = useState(current);
  const [locationName, setLocationName] = useState('');
  const [accountIdInput, setAccountIdInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [locations, setLocations] = useState<{ name: string; title: string }[]>([]);

  const handleDetectResponse = async (data: { error?: string; locations?: { name: string; title: string }[]; method?: string }) => {
    if (data.error) {
      onBanner({ type: 'error', msg: `Auto-detect failed: ${data.error}` });
      return;
    }
    if (!data.locations?.length) {
      onBanner({ type: 'error', msg: 'No locations found on this account.' });
      return;
    }
    setLocations(data.locations);
    if (data.locations.length === 1) {
      setLocationId(data.locations[0].name);
      setLocationName(data.locations[0].title);
      onBanner({ type: 'success', msg: `Found: ${data.locations[0].title} — saved automatically.` });
      await onSaved();
    }
  };

  const detect = async () => {
    setDetecting(true);
    setLocations([]);
    try {
      const res = await fetch('/api/gbp/detect-location', { method: 'POST' });
      await handleDetectResponse(await res.json());
    } catch {
      onBanner({ type: 'error', msg: 'Auto-detect request failed.' });
    } finally {
      setDetecting(false);
    }
  };

  const detectWithAccountId = async () => {
    if (!accountIdInput.trim()) return;
    setDetecting(true);
    setLocations([]);
    try {
      const res = await fetch('/api/gbp/detect-location', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountId: accountIdInput.trim() }),
      });
      await handleDetectResponse(await res.json());
    } catch {
      onBanner({ type: 'error', msg: 'Account ID lookup failed.' });
    } finally {
      setDetecting(false);
    }
  };

  const save = async () => {
    if (!locationId.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/gbp/connection', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ locationId: locationId.trim(), locationName: locationName.trim() || locationId.trim() }),
      });
      if (!res.ok) throw new Error(await res.text());
      onBanner({ type: 'success', msg: 'Location ID saved.' });
      onSaved();
    } catch {
      onBanner({ type: 'error', msg: 'Failed to save location ID.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border-t border-slate-700/60 pt-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-0.5">Location ID</div>
          <div className="text-[11px] text-slate-500">Required to publish posts, photos and reply to reviews.</div>
        </div>
        <button
          type="button"
          onClick={detect}
          disabled={detecting}
          className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold border border-indigo-500/20 transition-colors disabled:opacity-50"
        >
          {detecting ? <Loader2 className="w-3 h-3 animate-spin" /> : <RefreshCw className="w-3 h-3" />}
          Auto-detect
        </button>
      </div>

      {/* Account ID shortcut */}
      <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 space-y-2">
        <div className="text-[11px] text-amber-400 font-bold">Know your Account ID?</div>
        <div className="text-[11px] text-slate-500">
          Enter your Google account ID (e.g. <span className="font-mono">5918175023</span>) to fetch locations directly — bypasses quota limits.
        </div>
        <div className="flex gap-2">
          <input
            value={accountIdInput}
            onChange={(e) => setAccountIdInput(e.target.value)}
            placeholder="e.g. 5918175023"
            className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-amber-500 font-mono"
          />
          <button
            type="button"
            onClick={detectWithAccountId}
            disabled={detecting || !accountIdInput.trim()}
            className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/20 transition-colors disabled:opacity-50"
          >
            {detecting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Fetch'}
          </button>
        </div>
      </div>

      {/* Dropdown if multiple locations found */}
      {locations.length > 1 && (
        <div className="space-y-1">
          <div className="text-[11px] text-slate-400 font-bold">Select your location:</div>
          {locations.map((loc) => (
            <button
              key={loc.name}
              type="button"
              onClick={() => { setLocationId(loc.name); setLocationName(loc.title); }}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition-colors ${
                locationId === loc.name
                  ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                  : 'text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <div className="font-bold">{loc.title}</div>
              <div className="font-mono text-slate-500 text-[10px]">{loc.name}</div>
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          value={locationId}
          onChange={(e) => setLocationId(e.target.value)}
          placeholder="e.g. accounts/123456789/locations/987654321"
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500 font-mono"
        />
        <button
          type="button"
          onClick={save}
          disabled={saving || !locationId.trim()}
          className="px-3 py-2 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs font-bold border border-teal-500/20 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Save'}
        </button>
      </div>
      <input
        value={locationName}
        onChange={(e) => setLocationName(e.target.value)}
        placeholder="Display name e.g. Zimedcare – Bhayandar East (optional)"
        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500"
      />
    </div>
  );
}

export default function GBPAgentPage() {
  const searchParams = useSearchParams();
  const [state, setState] = useState<{
    connected: boolean;
    connection: Connection | null;
    settings: Settings | null;
    models: { gemini: { primary: string; fallback: string }; anthropic: { primary: string; fallback: string } } | null;
  }>({ connected: false, connection: null, settings: null, models: null });
  const [reviews, setReviews] = useState<ReviewLog[]>([]);
  const [posts, setPosts] = useState<PostLog[]>([]);
  const [photos, setPhotos] = useState<GBPPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [runningReviews, setRunningReviews] = useState(false);
  const [runningPosts, setRunningPosts] = useState(false);
  const [runningPhotos, setRunningPhotos] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingTone, setSavingTone] = useState(false);
  const [topicInput, setTopicInput] = useState('');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const e = searchParams.get('error');
    const c = searchParams.get('connected');
    if (c) setBanner({ type: 'success', msg: 'Google Business Profile connected successfully.' });
    if (e === 'access_denied') setBanner({ type: 'error', msg: 'Google access denied. Please try again.' });
    if (e === 'no_accounts') setBanner({ type: 'error', msg: 'No Google Business accounts found.' });
    if (e === 'no_locations') setBanner({ type: 'error', msg: 'No locations found on this account.' });
    if (e === 'server_error') {
      const step = searchParams.get('step') ?? '';
      const msg = searchParams.get('msg') ?? '';
      setBanner({ type: 'error', msg: `Error at step: ${step}${msg ? ` — ${msg}` : ''}` });
    }
  }, [searchParams]);

  const load = async () => {
    setLoading(true);
    try {
      const [s, r, p, ph] = await Promise.all([
        fetch('/api/gbp/settings').then((x) => x.json()),
        fetch('/api/gbp/reviews').then((x) => x.json()),
        fetch('/api/gbp/posts').then((x) => x.json()),
        fetch('/api/gbp/photos').then((x) => x.json()),
      ]);
      setState({ connected: s.connected, connection: s.connection, settings: s.settings, models: s.models ?? null });
      setReviews(Array.isArray(r) ? r : []);
      setPosts(Array.isArray(p) ? p : []);
      setPhotos(Array.isArray(ph) ? ph : []);
      if (s.settings?.postTopics?.length) {
        setTopicInput((s.settings.postTopics as string[]).join('\n'));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const patchSettings = async (patch: Partial<Settings>) => {
    const res = await fetch('/api/gbp/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    setState((prev) => ({ ...prev, settings: data }));
  };

  const runReviews = async () => {
    setRunningReviews(true);
    try {
      const res = await fetch('/api/cron/gbp-reviews', { method: 'POST' });
      const data = await res.json();
      if (data.skipped) {
        setBanner({ type: 'success', msg: `Skipped — ${data.reason}` });
      } else {
        setBanner({ type: 'success', msg: `Done — replied to ${data.replied ?? 0} new review(s).` });
      }
      await load();
    } catch {
      setBanner({ type: 'error', msg: 'Review run failed.' });
    } finally {
      setRunningReviews(false);
    }
  };

  const runPosts = async () => {
    setRunningPosts(true);
    try {
      const res = await fetch('/api/cron/gbp-posts', { method: 'POST' });
      const data = await res.json();
      if (data.skipped) {
        setBanner({ type: 'success', msg: `Skipped — ${data.reason}` });
      } else {
        setBanner({ type: 'success', msg: `Posted! Topic: "${data.topic}"` });
      }
      await load();
    } catch {
      setBanner({ type: 'error', msg: 'Post run failed.' });
    } finally {
      setRunningPosts(false);
    }
  };

  const saveTopics = async () => {
    const topics = topicInput.split('\n').map((t) => t.trim()).filter(Boolean);
    await patchSettings({ postTopics: topics });
    setBanner({ type: 'success', msg: 'Post topics saved.' });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadFilesToStore(files);
      for (const f of uploaded) {
        await fetch('/api/gbp/photos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: f.url }),
        });
      }
      setBanner({ type: 'success', msg: `${files.length} photo(s) added to gallery.` });
      await load();
    } catch {
      setBanner({ type: 'error', msg: 'Photo upload failed.' });
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  const deletePhoto = async (id: string) => {
    await fetch(`/api/gbp/photos/${id}`, { method: 'DELETE' });
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const runPhotos = async () => {
    setRunningPhotos(true);
    try {
      const res = await fetch('/api/cron/gbp-photos', { method: 'POST' });
      const data = await res.json();
      if (data.skipped) {
        setBanner({ type: 'success', msg: `Skipped — ${data.reason}` });
      } else {
        setBanner({ type: 'success', msg: 'Photo published to GBP successfully.' });
      }
      await load();
    } catch {
      setBanner({ type: 'error', msg: 'Photo publish failed.' });
    } finally {
      setRunningPhotos(false);
    }
  };

  const { connected, connection, settings, models } = state;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center">
            <Bot className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">GBP AI Agent</h1>
            <p className="text-xs text-slate-400">Automates your Google Business Profile — reviews, posts, photos</p>
          </div>
        </div>
        {connected && (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="w-3.5 h-3.5" /> Connected
          </span>
        )}
      </div>

      {/* Banner */}
      {banner && (
        <div className={`flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border ${
          banner.type === 'success'
            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
            : 'bg-rose-500/10 text-rose-300 border-rose-500/20'
        }`}>
          {banner.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          {banner.msg}
          <button type="button" onClick={() => setBanner(null)} className="ml-auto text-slate-400 hover:text-white">✕</button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-slate-400 text-sm py-8">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading…
        </div>
      ) : !connected ? (
        /* ── Not connected ── */
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-8 flex flex-col items-center gap-4 text-center">
          <div className="w-16 h-16 rounded-full bg-slate-700 flex items-center justify-center">
            <Plug className="w-8 h-8 text-slate-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white mb-1">Connect Google Business Profile</h2>
            <p className="text-sm text-slate-400 max-w-md">
              Link your GBP account to let the AI agent reply to reviews, publish posts, and update photos automatically.
            </p>
          </div>
          <a
            href="/api/gbp/connect"
            className="px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-black transition-colors"
          >
            Connect with Google
          </a>
        </div>
      ) : (
        <>
          {/* ── Connection info ── */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-xs text-slate-400 uppercase tracking-wider font-bold mb-1">Connected Profile</div>
                <div className="text-white font-bold">{connection?.locationName ?? 'Not configured'}</div>
                <div className="text-xs text-slate-500 mt-0.5">Last synced {connection ? fmt(connection.updatedAt) : '—'}</div>
              </div>
              <a
                href="/api/gbp/connect"
                className="text-xs font-bold text-slate-400 hover:text-white border border-slate-700 px-3 py-1.5 rounded-lg"
              >
                Reconnect
              </a>
            </div>

            {/* Manual location ID — needed until GBP API quota is approved */}
            <LocationIdForm
              current={connection?.locationId ?? ''}
              onSaved={load}
              onBanner={setBanner}
            />
          </div>

          {/* ── Master switch + AI provider ── */}
          <div className={`border rounded-2xl p-5 ${settings?.agentEnabled ? 'bg-teal-500/5 border-teal-500/30' : 'bg-slate-800/40 border-slate-700'}`}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-black text-white">AI Agent</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {settings?.agentEnabled ? 'Agent is active — automations are running' : 'Agent is paused — all automations are stopped'}
                </div>
              </div>
              <Toggle
                enabled={settings?.agentEnabled ?? true}
                onChange={(v) => patchSettings({ agentEnabled: v })}
              />
            </div>

            {/* AI Provider picker */}
            <div className="mt-4 pt-4 border-t border-slate-700/60">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">AI Provider</div>
              <div className="flex gap-2 flex-wrap">
                {(['gemini', 'anthropic'] as const).map((p) => {
                  const info = models?.[p];
                  const label = p === 'gemini' ? 'Gemini (Free)' : 'Claude (Anthropic)';
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => patchSettings({ aiProvider: p })}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors text-left ${
                        settings?.aiProvider === p
                          ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                          : 'text-slate-400 border-slate-700 hover:text-white hover:border-slate-500'
                      }`}
                    >
                      <div>{label}</div>
                      {info && (
                        <div className="font-normal text-[10px] mt-0.5 opacity-70">
                          {info.primary}
                          {info.fallback !== info.primary && ` → ${info.fallback}`}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 mt-2">
                Models are set via env vars. On quota exhaustion the agent auto-falls back to the next model.
              </p>
            </div>
          </div>

          {/* ── Automation toggles ── */}
          <div className={`bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-5 ${!settings?.agentEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Automation Modules</div>

            {[
              {
                key: 'reviewsEnabled' as const,
                icon: MessageSquare,
                label: 'Review Responder',
                desc: 'AI replies to every new review within 24 hours',
                color: 'text-teal-400',
              },
              {
                key: 'postsEnabled' as const,
                icon: FileText,
                label: 'Post Scheduler',
                desc: 'Publishes a new post every 3 days at 10am IST',
                color: 'text-indigo-400',
              },
              {
                key: 'photosEnabled' as const,
                icon: ImageIcon,
                label: 'Photo Publisher',
                desc: 'Picks a photo from your gallery and publishes every 7 days',
                color: 'text-amber-400',
              },
            ].map(({ key, icon: Icon, label, desc, color }) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${color} shrink-0`} />
                  <div>
                    <div className="text-sm font-bold text-white">{label}</div>
                    <div className="text-xs text-slate-400">{desc}</div>
                  </div>
                </div>
                <Toggle
                  enabled={settings?.[key] ?? false}
                  onChange={(v) => patchSettings({ [key]: v })}
                />
              </div>
            ))}
          </div>

          {/* ── Reply tone ── */}
          <div className={`bg-slate-800/40 border border-slate-700 rounded-2xl p-5 ${!settings?.agentEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">Review Reply Tone</div>
            <div className="flex gap-2">
              {(['professional', 'friendly', 'formal'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={savingTone}
                  onClick={async () => {
                    setSavingTone(true);
                    await patchSettings({ replyTone: t });
                    setSavingTone(false);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold capitalize border transition-colors ${
                    settings?.replyTone === t
                      ? 'bg-teal-500/15 text-teal-400 border-teal-500/30'
                      : 'text-slate-400 border-slate-700 hover:text-white hover:border-slate-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* ── Post topics ── */}
          <div className={`bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3 ${!settings?.agentEnabled ? 'opacity-50 pointer-events-none' : ''}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Post Topics</div>
                <div className="text-xs text-slate-500 mt-0.5">One topic per line. AI cycles through these for each post. Leave empty to use defaults.</div>
              </div>
              <button
                type="button"
                onClick={saveTopics}
                className="text-xs font-bold text-teal-400 hover:text-teal-300 border border-teal-500/30 px-3 py-1.5 rounded-lg"
              >
                Save
              </button>
            </div>
            <textarea
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              rows={5}
              placeholder={`oxygen concentrator rental for home patients\nCPAP therapy benefits for sleep apnea\nimportance of medical equipment servicing`}
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* ── Photo gallery ── */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Photo Gallery ({photos.length})
                </div>
                <div className="text-xs text-slate-500 mt-0.5">AI picks the least recently used photo every 7 days</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={runPhotos}
                  disabled={runningPhotos || photos.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/20 transition-colors disabled:opacity-50"
                >
                  {runningPhotos ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                  Publish Now
                </button>
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  disabled={uploadingPhoto}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs font-bold border border-teal-500/20 transition-colors disabled:opacity-50"
                >
                  {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Upload
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
              </div>
            </div>

            {photos.length === 0 ? (
              <div
                onClick={() => photoInputRef.current?.click()}
                className="border-2 border-dashed border-slate-700 hover:border-slate-500 rounded-xl p-8 flex flex-col items-center gap-2 text-slate-500 cursor-pointer transition-colors"
              >
                <ImageIcon className="w-8 h-8" />
                <span className="text-sm font-medium">Click to upload photos</span>
                <span className="text-xs">JPG, PNG, WebP — AI publishes one every 7 days</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
                {photos.map((photo) => (
                  <div key={photo.id} className="group relative rounded-xl overflow-hidden bg-slate-900 border border-slate-700 aspect-square">
                    <Image
                      src={photo.url}
                      alt={photo.caption ?? 'GBP photo'}
                      fill
                      sizes="120px"
                      className="object-cover"
                    />
                    {/* Used badge */}
                    {photo.usedAt && (
                      <div className="absolute top-1 left-1 bg-emerald-500/80 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        Used
                      </div>
                    )}
                    {/* Delete on hover */}
                    <button
                      type="button"
                      onClick={() => deletePhoto(photo.id)}
                      className="absolute inset-0 bg-slate-900/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                    >
                      <Trash2 className="w-5 h-5 text-rose-400" />
                    </button>
                  </div>
                ))}
                {/* Add more */}
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="aspect-square rounded-xl border-2 border-dashed border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-500 hover:text-slate-300 transition-colors"
                >
                  <Upload className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* ── Post log ── */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Published Posts ({posts.length})
              </div>
              <button
                type="button"
                onClick={runPosts}
                disabled={runningPosts}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-xs font-bold border border-indigo-500/20 transition-colors disabled:opacity-50"
              >
                {runningPosts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Post Now
              </button>
            </div>

            {posts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No posts published yet. Enable Post Scheduler or click "Post Now" to publish immediately.
              </p>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {posts.map((p) => <ExpandablePost key={p.id} post={p} />)}
              </div>
            )}
          </div>

          {/* ── Review log ── */}
          <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Review Replies ({reviews.length})
              </div>
              <button
                type="button"
                onClick={runReviews}
                disabled={runningReviews}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 text-xs font-bold border border-teal-500/20 transition-colors disabled:opacity-50"
              >
                {runningReviews ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Run Now
              </button>
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">No replies sent yet. Click "Run Now" to process pending reviews.</p>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {reviews.map((r) => (
                  <div key={r.id} className="bg-slate-900/60 border border-slate-700/60 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">{r.authorName}</span>
                        <Stars n={r.starRating} />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          r.status === 'sent'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        }`}>
                          {r.status}
                        </span>
                        <span className="text-[10px] text-slate-500">{fmt(r.createdAt)}</span>
                      </div>
                    </div>
                    {r.reviewText && (
                      <p className="text-xs text-slate-400 italic">"{r.reviewText}"</p>
                    )}
                    <div className="text-xs text-slate-300 bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
                      <span className="text-teal-400 font-bold text-[10px] uppercase tracking-wide block mb-1">AI Reply</span>
                      {r.aiReply || <span className="text-slate-500 italic">Reply failed</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
