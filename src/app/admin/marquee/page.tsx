'use client';

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, GripVertical, Save, Eye, EyeOff } from 'lucide-react';
import { MarqueeItem } from '@/types';

const API = '/api/marquee';

const inputCls =
  'w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500';

const DEFAULT_ITEMS: Omit<MarqueeItem, 'id'>[] = [
  { text: 'Multi-Brand Repairs: Philips, Nidek, Resmed, BMC, DeVilbiss, Inogen, Longfian, BMC Bipap & More', emoji: '🏥', isActive: true, sortOrder: 0 },
  { text: 'Emergency Helpline: +91 7977336546', emoji: '🚨', isActive: true, sortOrder: 1 },
  { text: 'Same-Day Doorstep Pickup • Mira-Bhayandar (Bhayandar East) • Mumbai & Surrounding Areas', emoji: '⚡', isActive: true, sortOrder: 2 },
];

export default function AdminMarqueePage() {
  const [items, setItems] = useState<MarqueeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);
  const [newText, setNewText] = useState('');
  const [newEmoji, setNewEmoji] = useState('');

  async function load() {
    setLoading(true);
    const res = await fetch(API);
    if (res.ok) setItems(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function addItem() {
    if (!newText.trim()) return;
    setSaving('new');
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: newText.trim(), emoji: newEmoji.trim() || undefined, isActive: true, sortOrder: items.length }),
    });
    if (res.ok) {
      setNewText('');
      setNewEmoji('');
      await load();
    }
    setSaving(null);
  }

  async function toggleActive(item: MarqueeItem) {
    setSaving(item.id);
    await fetch(`/api/marquee/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await load();
    setSaving(null);
  }

  async function deleteItem(id: string) {
    if (!confirm('Delete this marquee item?')) return;
    setSaving(id);
    await fetch(`/api/marquee/${id}`, { method: 'DELETE' });
    await load();
    setSaving(null);
  }

  async function seedDefaults() {
    setSeeding(true);
    for (const item of DEFAULT_ITEMS) {
      await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
    }
    await load();
    setSeeding(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Marquee Strip</h1>
          <p className="text-xs text-slate-400 mt-1">
            Scrolling ticker shown at the top of every page. Toggle on/off via Homepage Sections → Announcement Bar.
          </p>
        </div>
        {items.length === 0 && !loading && (
          <button
            onClick={seedDefaults}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
          >
            {seeding ? 'Seeding…' : 'Add Default Items'}
          </button>
        )}
      </div>

      {/* Add new item */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Plus className="w-4 h-4 text-teal-400" /> Add Item
        </h2>
        <div className="flex gap-3 flex-wrap sm:flex-nowrap">
          <input
            className="w-16 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500 shrink-0"
            value={newEmoji}
            onChange={(e) => setNewEmoji(e.target.value)}
            placeholder="🏥"
            maxLength={4}
          />
          <input
            className={inputCls}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="e.g. Same-Day Doorstep Repair & Rental Delivery"
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
          />
          <button
            onClick={addItem}
            disabled={!newText.trim() || saving === 'new'}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60 shrink-0"
          >
            <Save className="w-3.5 h-3.5" /> Add
          </button>
        </div>
      </div>

      {/* Items list */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-3">
        <h2 className="text-sm font-bold text-white mb-4">Current Items ({items.length})</h2>

        {loading && (
          <div className="text-xs text-slate-500 text-center py-8">Loading…</div>
        )}

        {!loading && items.length === 0 && (
          <div className="text-xs text-slate-500 text-center py-8">
            No items yet. Add one above or click &quot;Add Default Items&quot;.
          </div>
        )}

        {items.map((item) => (
          <div
            key={item.id}
            className={`flex items-center gap-3 p-3 rounded-2xl border transition-colors ${
              item.isActive ? 'border-slate-700 bg-slate-900/50' : 'border-slate-800 bg-slate-950/50 opacity-50'
            }`}
          >
            <GripVertical className="w-4 h-4 text-slate-600 shrink-0" />
            <span className="text-lg shrink-0 w-7 text-center">{item.emoji || '·'}</span>
            <span className="flex-1 text-xs text-slate-300 truncate">{item.text}</span>
            <button
              onClick={() => toggleActive(item)}
              disabled={saving === item.id}
              title={item.isActive ? 'Deactivate' : 'Activate'}
              className="text-slate-500 hover:text-teal-400 transition-colors disabled:opacity-40"
            >
              {item.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <button
              onClick={() => deleteItem(item.id)}
              disabled={saving === item.id}
              className="text-slate-500 hover:text-red-400 transition-colors disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
