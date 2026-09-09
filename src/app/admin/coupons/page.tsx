'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, Save, Loader2, Ticket, Copy } from 'lucide-react';
import type { Coupon } from '@/types';
import { CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';

type FormState = Omit<Coupon, 'id' | 'usedCount'>;

const empty = (): FormState => ({
  code: '',
  discountType: 'percentage',
  discountValue: 10,
  minOrderAmount: 0,
  expiryDate: new Date(Date.now() + 30 * 864e5).toISOString().split('T')[0],
  usageLimit: 100,
  isActive: true,
});

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function AdminCouponsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(empty());

  const load = async () => {
    setLoading(true);
    setCoupons(await CMSService.getCoupons());
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const openAdd = () => {
    setEditingId(null);
    setForm(empty());
    setModalOpen(true);
  };

  const openEdit = (c: Coupon) => {
    setEditingId(c.id);
    const { id, usedCount, ...rest } = c;
    void id;
    void usedCount;
    setForm(rest);
    setModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this coupon?')) return;
    await CMSService.deleteCoupon(id);
    setCoupons((prev) => prev.filter((c) => c.id !== id));
    showToast('Coupon deleted', 'success');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      showToast('Coupon code is required', 'error');
      return;
    }
    await CMSService.saveCoupon({ ...form, code: form.code.trim().toUpperCase() }, editingId ?? undefined);
    showToast(editingId ? 'Coupon updated' : 'Coupon created', 'success');
    setModalOpen(false);
    load();
  };

  const isExpired = (c: Coupon) => new Date(c.expiryDate) < new Date();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Coupons ({coupons.length})</h1>
          <p className="text-xs text-slate-400 mt-1">Create and manage discount codes for the checkout.</p>
        </div>
        <button
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Coupon
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24 text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.map((c) => {
            const expired = isExpired(c);
            return (
              <div key={c.id} className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center">
                      <Ticket className="w-4 h-4 text-teal-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-white font-mono tracking-wider">{c.code}</span>
                        <button
                          onClick={() => {
                            navigator.clipboard?.writeText(c.code);
                            showToast('Code copied', 'info');
                          }}
                          className="text-slate-500 hover:text-teal-400"
                          title="Copy code"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {c.discountType === 'percentage' ? `${c.discountValue}% off` : `${inr(c.discountValue)} off`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      expired
                        ? 'bg-rose-500/15 text-rose-400'
                        : c.isActive
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'bg-slate-700/40 text-slate-400'
                    }`}
                  >
                    {expired ? 'Expired' : c.isActive ? 'Active' : 'Paused'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                  <div>
                    <div className="text-slate-500">Min order</div>
                    <div className="font-bold text-slate-200">{inr(c.minOrderAmount)}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Expires</div>
                    <div className="font-bold text-slate-200">{c.expiryDate}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Usage</div>
                    <div className="font-bold text-slate-200">
                      {c.usedCount}/{c.usageLimit}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-900">
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-teal-400" title="Edit">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-rose-400" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {coupons.length === 0 && <div className="col-span-full text-center py-16 text-slate-500">No coupons yet.</div>}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full my-8 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
              <h2 className="text-lg font-black">{editingId ? 'Edit Coupon' : 'New Coupon'}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className={labelCls}>Code *</label>
                <input
                  className={`${inputCls} font-mono uppercase`}
                  value={form.code}
                  onChange={(e) => set('code', e.target.value.toUpperCase())}
                  placeholder="WELCOME10"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Discount Type</label>
                  <select
                    className={inputCls}
                    value={form.discountType}
                    onChange={(e) => set('discountType', e.target.value as Coupon['discountType'])}
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (₹)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Discount Value</label>
                  <input type="number" className={inputCls} value={form.discountValue} onChange={(e) => set('discountValue', Number(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Min Order (₹)</label>
                  <input type="number" className={inputCls} value={form.minOrderAmount} onChange={(e) => set('minOrderAmount', Number(e.target.value))} />
                </div>
                <div>
                  <label className={labelCls}>Usage Limit</label>
                  <input type="number" className={inputCls} value={form.usageLimit} onChange={(e) => set('usageLimit', Number(e.target.value))} />
                </div>
              </div>
              <div>
                <label className={labelCls}>Expiry Date</label>
                <input type="date" className={inputCls} value={form.expiryDate} onChange={(e) => set('expiryDate', e.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input type="checkbox" checked={form.isActive} onChange={(e) => set('isActive', e.target.checked)} className="accent-teal-500 w-4 h-4" />
                Active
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
