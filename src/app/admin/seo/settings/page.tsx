'use client';

import React, { useState, useEffect } from 'react';
import { Settings, AlertCircle, CheckCircle, Save, X, Plus } from 'lucide-react';

interface SeoConfig {
  ga4PropertyId: string; gscProperty: string;
  reportStart: string; reportEnd: string;
  compareStart: string; compareEnd: string;
  brandTerms: string[]; leadEvents: string[];
  normalizeCase: boolean;
  sectionRules: Array<{ name: string; prefix: string }>;
}

function TagInput({
  label, values, onChange,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
}) {
  const [input, setInput] = useState('');

  const add = () => {
    const val = input.trim();
    if (val && !values.includes(val)) onChange([...values, val]);
    setInput('');
  };

  return (
    <div className="space-y-2">
      <label className="text-xs font-bold text-slate-400">{label}</label>
      <div className="flex flex-wrap gap-2 p-3 rounded-xl bg-slate-900 border border-slate-700 min-h-[42px]">
        {values.map(v => (
          <span key={v} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold">
            {v}
            <button type="button" onClick={() => onChange(values.filter(x => x !== v))} className="text-teal-400/60 hover:text-rose-400">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }}
          placeholder={values.length === 0 ? 'Type and press Enter' : '+ add'}
          className="flex-1 min-w-[120px] bg-transparent text-xs text-white outline-none placeholder:text-slate-600"
        />
      </div>
      <div className="text-[11px] text-slate-600">Press Enter or comma to add</div>
    </div>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-bold text-slate-400">{label}</label>
      <input
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
      />
    </div>
  );
}

export default function SeoSettingsPage() {
  const [cfg, setCfg]       = useState<SeoConfig | null>(null);
  const [form, setForm]     = useState({ reportStart: '', reportEnd: '', compareStart: '', compareEnd: '', brandTerms: [] as string[], leadEvents: [] as string[] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [saved, setSaved]     = useState(false);

  useEffect(() => {
    fetch('/api/seo/settings')
      .then(r => r.json())
      .then((d: SeoConfig) => {
        setCfg(d);
        setForm({
          reportStart:  d.reportStart,
          reportEnd:    d.reportEnd,
          compareStart: d.compareStart,
          compareEnd:   d.compareEnd,
          brandTerms:   d.brandTerms ?? [],
          leadEvents:   d.leadEvents ?? [],
        });
        setLoading(false);
      })
      .catch(e => { setError(String(e)); setLoading(false); });
  }, []);

  const handleSave = async () => {
    setSaving(true); setError(null); setSaved(false);
    try {
      const r = await fetch('/api/seo/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportStart:  form.reportStart,
          reportEnd:    form.reportEnd,
          compareStart: form.compareStart,
          compareEnd:   form.compareEnd,
          brandTerms:   form.brandTerms.join(','),
          leadEvents:   form.leadEvents.join(','),
        }),
      });
      if (!r.ok) { const e = await r.json(); throw new Error(e.error ?? r.statusText); }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) { setError(String(e)); }
    finally { setSaving(false); }
  };

  if (loading) return <div className="text-center py-16 text-slate-500 text-xs">Loading…</div>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-teal-400" />
          <h1 className="text-lg font-black text-white">SEO Settings</h1>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-400 text-xs font-bold disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />{error}
        </div>
      )}
      {saved && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-teal-500/10 border border-teal-500/20 text-teal-400 text-xs">
          <CheckCircle className="w-4 h-4 shrink-0" />Settings saved successfully.
        </div>
      )}

      {/* Date Ranges */}
      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-5">
        <div className="text-xs font-bold text-slate-200">Report Period</div>
        <div className="grid grid-cols-2 gap-4">
          <DateField label="Start Date" value={form.reportStart} onChange={v => setForm(f => ({ ...f, reportStart: v }))} />
          <DateField label="End Date"   value={form.reportEnd}   onChange={v => setForm(f => ({ ...f, reportEnd: v }))} />
        </div>

        <div className="border-t border-slate-700/60 pt-4">
          <div className="text-xs font-bold text-slate-200 mb-4">Comparison Period (Year-over-Year)</div>
          <div className="grid grid-cols-2 gap-4">
            <DateField label="Compare Start" value={form.compareStart} onChange={v => setForm(f => ({ ...f, compareStart: v }))} />
            <DateField label="Compare End"   value={form.compareEnd}   onChange={v => setForm(f => ({ ...f, compareEnd: v }))} />
          </div>
        </div>
      </div>

      {/* Brand Terms */}
      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-5">
        <TagInput
          label="Brand Terms — used to classify queries as BRAND vs NON-BRAND"
          values={form.brandTerms}
          onChange={v => setForm(f => ({ ...f, brandTerms: v }))}
        />
        <TagInput
          label="Lead Events — GA4 event names counted as key conversions"
          values={form.leadEvents}
          onChange={v => setForm(f => ({ ...f, leadEvents: v }))}
        />
      </div>

      {/* Read-only env config */}
      {cfg && (
        <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
          <div className="text-xs font-bold text-slate-400">Environment Config (read-only)</div>
          <div className="grid gap-2">
            <ReadonlyField label="GA4 Property ID"    value={cfg.ga4PropertyId} />
            <ReadonlyField label="GSC Property"       value={cfg.gscProperty} />
            <ReadonlyField label="Countries Filter"   value={process.env.NEXT_PUBLIC_SEO_COUNTRIES ?? 'Set via SEO_COUNTRIES env var'} />
            <ReadonlyField label="Normalize Path Case" value={cfg.normalizeCase ? 'Yes' : 'No'} />
          </div>
          {cfg.sectionRules.length > 0 && (
            <details className="mt-3">
              <summary className="text-xs text-slate-500 cursor-pointer hover:text-slate-300">
                Section Rules ({cfg.sectionRules.length}) — set via SECTION_RULES env var
              </summary>
              <div className="mt-2 space-y-1">
                {cfg.sectionRules.map((r, i) => (
                  <div key={i} className="flex gap-3 text-xs font-mono">
                    <span className="text-teal-400 w-32 truncate">{r.prefix}</span>
                    <span className="text-slate-400">→ {r.name}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

function ReadonlyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-4 py-1.5 border-b border-slate-700/40 last:border-0">
      <span className="text-[11px] text-slate-500 w-44 shrink-0">{label}</span>
      <span className="text-xs text-slate-300 font-mono truncate">{value || '—'}</span>
    </div>
  );
}
