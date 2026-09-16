'use client';

import React, { useEffect, useState } from 'react';
import {
  Loader2,
  Save,
  Store,
  Truck,
  CreditCard,
  Bell,
  ShieldCheck,
  Info,
} from 'lucide-react';
import type { SiteSettings } from '@/types';
import { CMSService } from '@/services';
import { useToast } from '@/context/ToastContext';

type Tab = 'general' | 'delivery' | 'payment' | 'notifications';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'general', label: 'General', icon: Store },
  { id: 'delivery', label: 'Delivery & Tax', icon: Truck },
  { id: 'payment', label: 'Payment', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const NOTIF_KEY = 'curaquip_admin_notifications';

const inputCls =
  'w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs';
const labelCls = 'block text-slate-300 font-semibold mb-1 text-xs';

interface NotifPrefs {
  newOrders: boolean;
  lowStock: boolean;
  newEnquiries: boolean;
  rentalReturns: boolean;
  weeklyDigest: boolean;
}

const defaultNotif: NotifPrefs = {
  newOrders: true,
  lowStock: true,
  newEnquiries: true,
  rentalReturns: true,
  weeklyDigest: false,
};

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const [tab, setTab] = useState<Tab>('general');
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [notif, setNotif] = useState<NotifPrefs>(defaultNotif);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    CMSService.getSettings()
      .then(setSettings)
      .finally(() => setLoading(false));
    try {
      const raw = localStorage.getItem(NOTIF_KEY);
      if (raw) setNotif({ ...defaultNotif, ...JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  const set = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setSettings((s) => (s ? { ...s, [key]: value } : s));

  const saveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    await CMSService.updateSettings(settings);
    setSaving(false);
    showToast('Settings saved', 'success');
  };

  const saveNotif = (next: NotifPrefs) => {
    setNotif(next);
    try {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
    showToast('Notification preferences updated', 'success');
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
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">Settings</h1>
        <p className="text-xs text-slate-400 mt-1">Configure store details, delivery, payments, and notifications.</p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                tab === t.id ? 'bg-teal-500 text-slate-950' : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'general' && (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 max-w-2xl">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Store Name</label>
              <input className={inputCls} value={settings.storeName} onChange={(e) => set('storeName', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Tagline</label>
              <input className={inputCls} value={settings.tagline} onChange={(e) => set('tagline', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Support Phone</label>
              <input className={inputCls} value={settings.supportPhone} onChange={(e) => set('supportPhone', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Emergency Phone</label>
              <input className={inputCls} value={settings.emergencyPhone} onChange={(e) => set('emergencyPhone', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>WhatsApp Number</label>
              <input
                className={inputCls}
                value={settings.whatsappNumber ?? ''}
                onChange={(e) => set('whatsappNumber', e.target.value)}
                placeholder="+91 7977336546"
              />
              <p className="text-[10px] text-slate-500 mt-1">Contact-form enquiries open WhatsApp to this number. Use full international format.</p>
            </div>
            <div>
              <label className={labelCls}>Support Email</label>
              <input className={inputCls} value={settings.supportEmail} onChange={(e) => set('supportEmail', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Currency</label>
              <input className={inputCls} value={settings.currency} onChange={(e) => set('currency', e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Business Address</label>
            <textarea rows={2} className={inputCls} value={settings.address} onChange={(e) => set('address', e.target.value)} />
          </div>
          <SaveBar saving={saving} onSave={saveSettings} />
        </div>
      )}

      {tab === 'delivery' && (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 max-w-2xl">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Standard Delivery Fee (₹)</label>
              <input
                type="number"
                className={inputCls}
                value={settings.deliveryFeeStandard}
                onChange={(e) => set('deliveryFeeStandard', Number(e.target.value))}
              />
            </div>
            <div>
              <label className={labelCls}>Free Delivery Threshold (₹)</label>
              <input
                type="number"
                className={inputCls}
                value={settings.freeDeliveryThreshold}
                onChange={(e) => set('freeDeliveryThreshold', Number(e.target.value))}
              />
            </div>
            <div>
              <label className={labelCls}>Tax Rate (e.g. 0.12 = 12%)</label>
              <input
                type="number"
                step="0.01"
                className={inputCls}
                value={settings.taxRate}
                onChange={(e) => set('taxRate', Number(e.target.value))}
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Current tax rate applied at checkout: <span className="font-bold text-teal-400">{(settings.taxRate * 100).toFixed(0)}%</span>
          </p>
          <SaveBar saving={saving} onSave={saveSettings} />
        </div>
      )}

      {tab === 'payment' && (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-4 max-w-2xl">
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-teal-500/10 border border-teal-500/20">
            <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-300 leading-relaxed">
              <p className="font-bold text-white mb-1">Razorpay is the configured gateway.</p>
              API keys are read from server environment variables (<code className="text-teal-400">RAZORPAY_KEY_ID</code> /{' '}
              <code className="text-teal-400">RAZORPAY_KEY_SECRET</code>) and are never stored in the database or exposed to
              the browser. Raw card details are never collected or stored by Zimedcare.
            </div>
          </div>
          <div className="space-y-2 text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <Info className="w-3.5 h-3.5 text-slate-500" />
              Accepted methods: UPI, Cards, Net Banking, and Cash on Delivery.
            </div>
          </div>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 space-y-1 max-w-2xl">
          {(
            [
              ['newOrders', 'New order placed'],
              ['lowStock', 'Low stock alerts'],
              ['newEnquiries', 'New customer enquiry'],
              ['rentalReturns', 'Rental return / overdue reminders'],
              ['weeklyDigest', 'Weekly performance digest'],
            ] as [keyof NotifPrefs, string][]
          ).map(([key, label]) => (
            <label key={key} className="flex items-center justify-between py-3 border-b border-slate-900 last:border-0">
              <span className="text-sm text-slate-200">{label}</span>
              <input
                type="checkbox"
                checked={notif[key]}
                onChange={(e) => saveNotif({ ...notif, [key]: e.target.checked })}
                className="accent-teal-500 w-5 h-5"
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function SaveBar({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <div className="flex justify-end pt-3 border-t border-slate-800">
      <button
        onClick={onSave}
        disabled={saving}
        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Save Changes
      </button>
    </div>
  );
}
