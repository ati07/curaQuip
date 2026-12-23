'use client';

import React, { useState, useEffect } from 'react';
import { Settings, AlertCircle, CheckCircle } from 'lucide-react';

interface SeoConfig {
  ga4PropertyId: string; gscProperty: string;
  reportStart: string; reportEnd: string;
  compareStart: string; compareEnd: string;
  countries: string[]; brandTerms: string[];
  leadEvents: string[]; normalizeCase: boolean;
  sectionRules: Array<{ pattern: string; section: string }>;
}

export default function SeoSettingsPage() {
  const [cfg, setCfg]       = useState<SeoConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);
  const [saved, setSaved]   = useState(false);

  useEffect(() => {
    fetch('/api/seo/settings').then(r => r.json()).then(d => { setCfg(d); setLoading(false); }).catch(e => { setError(String(e)); setLoading(false); });
  }, []);

  if (loading) return <div className="text-center py-16 text-slate-500 text-xs">Loading…</div>;

  if (error || !cfg) return (
    <div className="flex items-center gap-2 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
      <AlertCircle className="w-4 h-4 shrink-0" />{error ?? 'Failed to load config'}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="w-5 h-5 text-teal-400" />
        <h1 className="text-lg font-black text-white">SEO Settings</h1>
      </div>

      <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-xs text-amber-300">
        These settings are read from environment variables. To change them, update the <code>.env</code> file and redeploy.
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="GA4 Property ID" value={cfg.ga4PropertyId} />
        <Field label="GSC Property" value={cfg.gscProperty} />
        <Field label="Report Start" value={cfg.reportStart} />
        <Field label="Report End" value={cfg.reportEnd} />
        <Field label="Compare Start" value={cfg.compareStart} />
        <Field label="Compare End" value={cfg.compareEnd} />
        <Field label="Normalize Path Case" value={cfg.normalizeCase ? 'Yes' : 'No'} />
        <Field label="Countries Filter" value={cfg.countries.join(', ') || '(all)'} />
        <Field label="Brand Terms" value={cfg.brandTerms.join(', ') || '(none)'} />
        <Field label="Lead Events" value={cfg.leadEvents.join(', ') || '(none)'} />
      </div>

      <div className="bg-slate-800/60 border border-slate-700/60 rounded-2xl p-5 space-y-3">
        <div className="text-xs font-bold text-slate-300">Section Classification Rules ({cfg.sectionRules.length})</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-700/60 text-slate-400">
                <th className="text-left px-3 py-2 font-bold">Pattern</th>
                <th className="text-left px-3 py-2 font-bold">Section</th>
              </tr>
            </thead>
            <tbody>
              {cfg.sectionRules.map((r, i) => (
                <tr key={i} className="border-b border-slate-700/30">
                  <td className="px-3 py-2 font-mono text-[11px] text-teal-300">{r.pattern}</td>
                  <td className="px-3 py-2 text-slate-300">{r.section}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-800/60 border border-slate-700/60 rounded-xl p-4 space-y-1">
      <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{label}</div>
      <div className="text-xs text-slate-200 font-mono break-all">{value || '—'}</div>
    </div>
  );
}
