'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Loader2, Save, Megaphone, Star, TrendingUp, ImageIcon, ArrowRight, X } from 'lucide-react';
import type { Product, SiteSettings } from '@/types';
import { ProductService, CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';

export default function AdminHomepagePage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingAnnounce, setSavingAnnounce] = useState(false);

  const load = async () => {
    const [prods, s] = await Promise.all([ProductService.getAll(), CMSService.getSettings()]);
    setProducts(prods);
    setSettings(s);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const featured = products.filter((p) => p.featured);
  const bestSellers = products.filter((p) => p.bestSeller);

  const saveAnnouncement = async () => {
    if (!settings) return;
    setSavingAnnounce(true);
    await CMSService.updateSettings({
      announcementText: settings.announcementText,
      announcementActive: settings.announcementActive,
    });
    setSavingAnnounce(false);
    showToast('Announcement bar updated', 'success');
  };

  const removeFlag = async (p: Product, flag: 'featured' | 'bestSeller') => {
    await ProductService.update(p.id, { [flag]: false });
    setProducts((prev) => prev.map((x) => (x.id === p.id ? { ...x, [flag]: false } : x)));
    showToast(`Removed from ${flag === 'featured' ? 'Featured' : 'Best Sellers'}`, 'info');
  };

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Homepage Sections</h1>
        <p className="text-xs text-slate-400 mt-1">
          Control the announcement bar, hero banners, and curated product rails on the storefront.
        </p>
      </div>

      {/* Announcement bar */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-teal-400" />
          <h2 className="font-black text-white text-sm">Announcement Bar</h2>
        </div>
        <input
          className={inputCls}
          value={settings.announcementText}
          onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
          placeholder="e.g. Free installation on all oxygen concentrators this month"
        />
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={settings.announcementActive}
              onChange={(e) => setSettings({ ...settings, announcementActive: e.target.checked })}
              className="accent-teal-500 w-4 h-4"
            />
            Show announcement bar
          </label>
          <button
            onClick={saveAnnouncement}
            disabled={savingAnnounce}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
          >
            {savingAnnounce ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save
          </button>
        </div>
      </div>

      {/* Hero banners link */}
      <Link
        href="/admin/banners"
        className="flex items-center justify-between bg-slate-950 border border-slate-800 rounded-3xl p-6 hover:border-teal-500/40 transition-colors"
      >
        <div className="flex items-center gap-3">
          <ImageIcon className="w-5 h-5 text-teal-400" />
          <div>
            <h2 className="font-black text-white text-sm">Hero Banners</h2>
            <p className="text-xs text-slate-400">Manage the homepage carousel slides.</p>
          </div>
        </div>
        <ArrowRight className="w-4 h-4 text-slate-500" />
      </Link>

      {/* Curated rails */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ProductRail
          title="Featured Products"
          icon={<Star className="w-4 h-4 text-teal-400" />}
          items={featured}
          onRemove={(p) => removeFlag(p, 'featured')}
          emptyHint="Mark products as Featured from the product editor."
        />
        <ProductRail
          title="Best Sellers"
          icon={<TrendingUp className="w-4 h-4 text-teal-400" />}
          items={bestSellers}
          onRemove={(p) => removeFlag(p, 'bestSeller')}
          emptyHint="Mark products as Best Seller from the product editor."
        />
      </div>
    </div>
  );
}

function ProductRail({
  title,
  icon,
  items,
  onRemove,
  emptyHint,
}: {
  title: string;
  icon: React.ReactNode;
  items: Product[];
  onRemove: (p: Product) => void;
  emptyHint: string;
}) {
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        {icon}
        <h2 className="font-black text-white text-sm">
          {title} ({items.length})
        </h2>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyHint}</p>
      ) : (
        <div className="space-y-2">
          {items.map((p) => {
            const img = p.images.find((i) => i.isPrimary) || p.images[0];
            return (
              <div key={p.id} className="flex items-center gap-3 p-2 rounded-xl bg-slate-900">
                <div className="relative w-10 h-9 rounded-lg overflow-hidden bg-slate-800 shrink-0">
                  {img && <Image src={img.url} alt={p.name} fill className="object-cover" referrerPolicy="no-referrer" />}
                </div>
                <Link href={`/admin/products/${p.id}/edit`} className="flex-1 min-w-0 text-xs font-bold text-white truncate hover:text-teal-400">
                  {p.name}
                </Link>
                <button onClick={() => onRemove(p)} className="p-1 rounded-md bg-slate-950 text-rose-400 hover:bg-slate-800" title="Remove">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
