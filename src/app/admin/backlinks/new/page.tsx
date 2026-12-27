'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Link2, ArrowLeft, Loader2 } from 'lucide-react';

const GOALS = [
  {
    value: 'guest_post',
    label: 'Guest Post',
    desc: 'Find sites that accept contributor articles. Query adds "write for us" OR "guest post".',
  },
  {
    value: 'link_insert',
    label: 'Link Insert',
    desc: 'Find resource/links pages where you can suggest adding your URL. Targets "resources" OR "useful links".',
  },
  {
    value: 'resource_page',
    label: 'Resource Page',
    desc: 'Find curated tool/site lists to get listed on. Targets "best tools" OR "top sites".',
  },
  {
    value: 'broken_link',
    label: 'Broken Link',
    desc: 'Find pages with broken outbound links you can replace with yours.',
  },
];

const TEMPLATE_HINTS: Record<string, string> = {
  guest_post:
`Hi,

I have been reading your blog — good practical content on home health.

I would like to contribute a guest post. I run Zimedcare, a medical equipment provider in India, and I write about home oxygen therapy, CPAP/BiPAP treatment, and post-surgery home care.

A few article ideas that fit your audience:
- How to choose an oxygen concentrator for home use in India
- CPAP therapy: renting vs buying — what patients need to know
- Setting up a home care environment after hospital discharge

Happy to match your style and word count.

Ibrahim / Zimedcare
+91 7977336546`,

  link_insert:
`Hi,

I came across your article while researching home healthcare in India and found it genuinely useful.

We run Zimedcare — we deliver oxygen concentrators, hospital beds, CPAP and BiPAP machines to patients at home across Mumbai, Pune, Hyderabad and other cities. Free delivery and biomedical setup included.

Your readers looking into home care might find our rental guide useful:
https://www.zimedcare.com/rent

Would you be open to adding it as a resource?

Ibrahim / Zimedcare
+91 7977336546`,

  resource_page:
`Hi,

I noticed you have a resources section for home health topics.

We run Zimedcare — medical equipment rental and repair across 7 Indian cities. We cover oxygen concentrators, hospital beds, CPAP/BiPAP, ventilators and more. Free home delivery and biomedical installation included.

Would you consider adding us to your list?

https://www.zimedcare.com

Ibrahim / Zimedcare
+91 7977336546`,

  broken_link:
`Hi,

I noticed one of the links on your resources page seems to be broken.

We run Zimedcare — a medical equipment provider across 7 Indian cities covering oxygen concentrators, hospital beds, CPAP/BiPAP and more. If it fits what the original link was about, we would be happy to be the replacement.

https://www.zimedcare.com

Ibrahim / Zimedcare
+91 7977336546`,
};

export default function NewCampaignPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: '',
    keyword: '',
    goal: 'guest_post',
    template: TEMPLATE_HINTS.guest_post,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (field: string, value: string) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'goal') next.template = TEMPLATE_HINTS[value] ?? '';
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.keyword.trim()) {
      setError('Campaign name and keyword are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/bl/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? 'Failed to create campaign');
      }
      const campaign = await res.json();
      router.push(`/admin/backlinks/${campaign.id}`);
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
          href="/admin/backlinks"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 flex items-center justify-center">
            <Link2 className="w-4 h-4 text-teal-400" />
          </div>
          <div>
            <h1 className="text-lg font-black text-white">New Campaign</h1>
            <p className="text-xs text-slate-400">Set up your outreach campaign</p>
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
              onChange={(e) => set('name', e.target.value)}
              placeholder="e.g. Oxygen Concentrator Guest Posts — Dec 2026"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-300">Target Keyword</label>
            <input
              value={form.keyword}
              onChange={(e) => set('keyword', e.target.value)}
              placeholder="e.g. oxygen concentrator India"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-teal-500 font-mono"
            />
            <p className="text-[11px] text-slate-500">
              Google Custom Search will append goal-specific suffixes to this keyword to find relevant sites.
            </p>
          </div>
        </div>

        {/* Goal */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Outreach Goal</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {GOALS.map(({ value, label, desc }) => (
              <button
                key={value}
                type="button"
                onClick={() => set('goal', value)}
                className={`text-left px-4 py-3 rounded-xl border transition-colors ${
                  form.goal === value
                    ? 'bg-teal-500/15 border-teal-500/30 text-teal-400'
                    : 'border-slate-700 text-slate-400 hover:border-slate-500 hover:text-white'
                }`}
              >
                <div className="text-xs font-black mb-0.5">{label}</div>
                <div className="text-[11px] opacity-80 leading-relaxed">{desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Email template */}
        <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-5 space-y-3">
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Email Template</div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Optional reference for AI tone and structure. Remove all <span className="font-mono text-rose-400">[bracket placeholders]</span> before saving — any bracket in the final email will cause it to be rejected by the eligibility checker.
            </p>
          </div>
          <textarea
            value={form.template}
            onChange={(e) => set('template', e.target.value)}
            rows={8}
            placeholder="Optional — leave blank to let AI generate from scratch"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-xs text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none focus:border-teal-500 font-mono leading-relaxed"
          />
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
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
            {saving ? 'Creating…' : 'Create Campaign'}
          </button>
          <Link
            href="/admin/backlinks"
            className="px-4 py-2.5 rounded-xl text-slate-400 hover:text-white text-sm font-bold transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
