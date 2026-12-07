'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Store, ArrowLeft, Loader2 } from 'lucide-react';

const CITIES = [
  { value: 'mumbai', label: 'Mumbai' },
  { value: 'pune', label: 'Pune' },
  { value: 'lucknow', label: 'Lucknow' },
];

const CATEGORIES = [
  { value: 'oxygen_concentrator', label: 'Oxygen Concentrator', desc: 'Dealers selling or renting oxygen concentrators' },
  { value: 'cpap_bipap', label: 'CPAP / BiPAP', desc: 'Sleep therapy equipment dealers' },
  { value: 'nebulizer', label: 'Nebulizer', desc: 'Nebulizer and respiratory device dealers' },
  { value: 'all', label: 'All Medical Equipment', desc: 'General home medical equipment dealers' },
];

const LANGUAGES = [
  { value: 'english', label: 'English' },
  { value: 'hindi', label: 'Hindi' },
];

export default function NewDealerCampaignPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    city: 'mumbai',
    productCategory: 'oxygen_concentrator',
    language: 'english',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Campaign name is required.'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/dealer/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json() as { error?: string };
        throw new Error(data.error ?? 'Failed to create campaign');
      }
      const campaign = await res.json() as { id: string };
      router.push(`/admin/dealers/${campaign.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      {/* Header */}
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
            <h1 className="text-lg font-black text-white">New Dealer Campaign</h1>
            <p className="text-xs text-slate-400">Target a city + product category for outreach</p>
          </div>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-5">
        {/* Campaign name */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-4">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Campaign Details</div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Campaign Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Mumbai Oxygen Dealers — Dec 2026"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500"
            />
          </div>
        </div>

        {/* City */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">City</div>
          <div className="flex gap-2 flex-wrap">
            {CITIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setForm((p) => ({ ...p, city: c.value }))}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                  form.city === c.value
                    ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        {/* Product Category */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Product Category</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setForm((p) => ({ ...p, productCategory: c.value }))}
                className={`text-left px-4 py-3 rounded-xl border transition-colors ${
                  form.productCategory === c.value
                    ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                }`}
              >
                <div className="text-xs font-black mb-0.5">{c.label}</div>
                <div className="text-[11px] opacity-80 leading-relaxed">{c.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Language */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Email Language</div>
          <div className="flex gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l.value}
                type="button"
                onClick={() => setForm((p) => ({ ...p, language: l.value }))}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold border transition-colors ${
                  form.language === l.value
                    ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-4 py-3">{error}</p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 disabled:opacity-60 text-slate-950 text-sm font-black transition-colors"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Store className="w-4 h-4" />}
            {saving ? 'Creating…' : 'Create Campaign'}
          </button>
          <Link
            href="/admin/dealers"
            className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white text-sm font-bold transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
