'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, X, Save, Loader2, Eye, EyeOff } from 'lucide-react';
import type { FAQItem } from '@/types';
import { CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';

const CATEGORIES: FAQItem['category'][] = [
  'Rentals',
  'Purchase & Delivery',
  'Maintenance & Sterilization',
  'Pricing & Security Deposit',
  'Support',
];

type FormState = Omit<FAQItem, 'id'>;

const empty = (sortOrder: number): FormState => ({
  question: '',
  answer: '',
  category: 'Rentals',
  sortOrder,
  isActive: true,
});

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

export default function AdminFaqsPage() {
  const { showToast } = useToast();
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty(0));

  const load = async () => {
    setLoading(true);
    setFaqs(await CMSService.getFAQs());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty(faqs.length));
    setModalOpen(true);
  };

  const openEdit = (f: FAQItem) => {
    setEditingId(f.id);
    const { id, ...rest } = f;
    void id;
    setForm(rest);
    setModalOpen(true);
  };

  const toggleActive = async (f: FAQItem) => {
    const { id, ...rest } = f;
    await CMSService.saveFAQ({ ...rest, isActive: !f.isActive }, id);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this FAQ?')) return;
    await CMSService.deleteFAQ(id);
    setFaqs((prev) => prev.filter((f) => f.id !== id));
    showToast('FAQ deleted', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.question.trim() || !form.answer.trim()) {
      showToast('Question and answer are required', 'error');
      return;
    }
    await CMSService.saveFAQ(form, editingId ?? undefined);
    showToast(editingId ? 'FAQ updated' : 'FAQ created', 'success');
    setModalOpen(false);
    load();
  };

  const grouped = useMemo(() => {
    const map = new Map<string, FAQItem[]>();
    for (const c of CATEGORIES) map.set(c, []);
    for (const f of faqs.slice().sort((a, b) => a.sortOrder - b.sortOrder)) {
      if (!map.has(f.category)) map.set(f.category, []);
      map.get(f.category)!.push(f);
    }
    return Array.from(map.entries()).filter(([, items]) => items.length > 0);
  }, [faqs]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">FAQ Manager ({faqs.length})</h1>
          <p className="text-xs text-slate-400 mt-1">Curate the questions shown on the public FAQ page.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add FAQ
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([category, items]) => (
            <div key={category} className="space-y-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-teal-400">{category}</h2>
              <div className="bg-slate-950 border border-slate-800 rounded-3xl divide-y divide-slate-900">
                {items.map((f) => (
                  <div key={f.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{f.question}</span>
                        {!f.isActive && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-700/40 text-slate-400 text-[10px] font-bold">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">{f.answer}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => toggleActive(f)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300" title={f.isActive ? 'Hide' : 'Show'}>
                        {f.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button onClick={() => openEdit(f)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400" title="Edit">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(f.id)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
          {faqs.length === 0 && <div className="text-center py-16 text-slate-500">No FAQs yet.</div>}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full my-8 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h2 className="text-lg font-black">{editingId ? 'Edit FAQ' : 'New FAQ'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={labelCls}>Question *</label>
                <input className={inputCls} value={form.question} onChange={(e) => set('question', e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>Answer *</label>
                <textarea rows={4} className={inputCls} value={form.answer} onChange={(e) => set('answer', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Category</label>
                  <select
                    className={inputCls}
                    value={form.category}
                    onChange={(e) => set('category', e.target.value as FAQItem['category'])}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Sort Order</label>
                  <input type="number" className={inputCls} value={form.sortOrder} onChange={(e) => set('sortOrder', Number(e.target.value))} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} className="accent-teal-500 w-4 h-4" />
                Active (visible on FAQ page)
              </label>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button type="button" onClick={() => setModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-slate-700 text-slate-300 font-bold text-xs">
                  Cancel
                </button>
                <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs">
                  <Save className="w-4 h-4" /> Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
