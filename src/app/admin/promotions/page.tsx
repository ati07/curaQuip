'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, Megaphone, Ticket, ImageIcon, ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import type { Coupon, Banner, SiteSettings } from '@/types';
import { CMSService } from '@/services';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function AdminPromotionsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([CMSService.getCoupons(), CMSService.getBanners(), CMSService.getSettings()])
      .then(([c, b, s]) => {
        setCoupons(c);
        setBanners(b);
        setSettings(s);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-24 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin" />
      </div>
    );
  }

  const activeCoupons = coupons.filter((c) => c.isActive && new Date(c.expiryDate) >= new Date());
  const activeBanners = banners.filter((b) => b.isActive);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Promotions</h1>
        <p className="text-xs text-slate-400 mt-1">Everything currently promoted to customers across the storefront.</p>
      </div>

      {/* Announcement */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-teal-400" />
            <h2 className="font-black text-white text-sm">Announcement Bar</h2>
            <StatusPill active={settings.announcementActive} />
          </div>
          <Link href="/admin/homepage" className="text-xs font-bold text-teal-400 hover:underline inline-flex items-center gap-1">
            Manage <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <p className="text-xs text-slate-400 mt-2">
          {settings.announcementText || <span className="italic text-slate-600">No announcement set</span>}
        </p>
      </div>

      {/* Active coupons */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-teal-400" />
            <h2 className="font-black text-white text-sm">Active Coupons ({activeCoupons.length})</h2>
          </div>
          <Link href="/admin/coupons" className="text-xs font-bold text-teal-400 hover:underline inline-flex items-center gap-1">
            Manage <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {activeCoupons.length === 0 ? (
          <p className="text-xs text-slate-500">No active coupons.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {activeCoupons.map((c) => (
              <div key={c.id} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800">
                <div className="font-mono font-bold text-white text-sm tracking-wider">{c.code}</div>
                <div className="text-[10px] text-slate-400">
                  {c.discountType === 'percentage' ? `${c.discountValue}% off` : `${inr(c.discountValue)} off`} · min{' '}
                  {inr(c.minOrderAmount)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active banners */}
      <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-teal-400" />
            <h2 className="font-black text-white text-sm">Live Hero Banners ({activeBanners.length})</h2>
          </div>
          <Link href="/admin/banners" className="text-xs font-bold text-teal-400 hover:underline inline-flex items-center gap-1">
            Manage <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        {activeBanners.length === 0 ? (
          <p className="text-xs text-slate-500">No active banners.</p>
        ) : (
          <ul className="space-y-2">
            {activeBanners
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((b) => (
                <li key={b.id} className="flex items-center gap-2 text-xs text-slate-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
                  <span className="font-bold">{b.heading}</span>
                  <span className="text-slate-500">— {b.ctaText}</span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">
      <CheckCircle2 className="w-3 h-3" /> Live
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-700/40 text-slate-400">
      <XCircle className="w-3 h-3" /> Off
    </span>
  );
}
