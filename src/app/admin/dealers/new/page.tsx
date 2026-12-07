'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Store } from 'lucide-react';

const CITIES = [
  { value: 'mumbai', label: 'Mumbai' },
  { value: 'pune', label: 'Pune' },
  { value: 'lucknow', label: 'Lucknow' },
];

const CATEGORIES = [
  { value: 'oxygen_concentrator', label: 'Oxygen Concentrator' },
  { value: 'cpap_bipap', label: 'CPAP / BiPAP' },
  { value: 'nebulizer', label: 'Nebulizer' },
  { value: 'all', label: 'All Medical Equipment' },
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) { setError('Campaign name is required'); return; }
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/dealer/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json() as { id?: string; error?: string };
      if (!res.ok || !data.id) { setError(data.error ?? 'Failed to create campaign'); return; }
      router.push(`/admin/dealers/${data.id}`);
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-100 px-4 py-8">
      <div className="max-w-xl mx-auto">

        <Link href="/admin/dealers" className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-slate-200 mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Campaigns
        </Link>

        <div className="flex items-center gap-2 mb-6">
          <Store className="w-5 h-5 text-violet-400" />
          <h1 className="text-xl font-bold text-white">New Dealer Campaign</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Campaign Name */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Campaign Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Mumbai Oxygen Dealers"
              className="w-full px-3 py-2.5 rounded-lg bg-slate-800 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-violet-500 text-sm"
            />
          </div>

          {/* City */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">City</label>
            <div className="flex gap-2 flex-wrap">
              {CITIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, city: c.value }))}
                  className={`px-4 py-2 rounded-lg text-sm border transition-colors ${
                    form.city === c.value
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-violet-500/50'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Product Category */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Product Category</label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, productCategory: c.value }))}
                  className={`px-3 py-2 rounded-lg text-sm border transition-colors text-left ${
                    form.productCategory === c.value
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-violet-500/50'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* Language */}
          <div>
            <label className="block text-xs text-slate-400 mb-1.5">Email Language</label>
            <div className="flex gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, language: l.value }))}
                  className={`px-4 py-2 rounded-lg text-sm border transition-colors ${
                    form.language === l.value
                      ? 'bg-violet-600 border-violet-500 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-violet-500/50'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium text-sm transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {saving ? 'Creating...' : 'Create Campaign'}
          </button>
        </form>
      </div>
    </div>
  );
}
