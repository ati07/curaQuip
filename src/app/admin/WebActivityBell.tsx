'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Globe, MapPin } from 'lucide-react';
import type { ActivityLogEntry } from '@/services';

const POLL_MS = 60_000;
const LS_KEY = 'webActivityLastSeen';
const LIMIT = 25;

const EVENT_LABELS: Record<string, string> = {
  CALLBACK_REQUEST:      'Callback',
  ORDER_PLACED:          'Order',
  ORDER_STATUS_UPDATED:  'Order Update',
  REPAIR_BOOKED:         'Repair',
  REPAIR_STATUS_UPDATED: 'Repair Update',
  RENTAL_STATUS_UPDATED: 'Rental Update',
  RENTAL_EXTENDED:       'Rental Extended',
  PAYMENT_LINK_GENERATED:'Payment Link',
  WHATSAPP_CLICK:        'WhatsApp',
  CALL_CLICK:            'Call',
};

const EVENT_LINK: Record<string, string> = {
  CALLBACK_REQUEST: '/admin/callback-requests',
  ORDER_PLACED:     '/admin/orders',
  REPAIR_BOOKED:    '/admin/repairs',
  WHATSAPP_CLICK:   '/admin/logs',
  CALL_CLICK:       '/admin/logs',
};

const EVENT_COLORS: Record<string, string> = {
  CALLBACK_REQUEST:      'bg-amber-500/15 text-amber-300',
  ORDER_PLACED:          'bg-emerald-500/15 text-emerald-300',
  REPAIR_BOOKED:         'bg-orange-500/15 text-orange-300',
  WHATSAPP_CLICK:        'bg-green-500/15 text-green-300',
  CALL_CLICK:            'bg-sky-500/15 text-sky-300',
  PAYMENT_LINK_GENERATED:'bg-teal-500/15 text-teal-300',
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function WebActivityBell() {
  const router = useRouter();
  const [items, setItems] = useState<ActivityLogEntry[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const lastSeenRef = useRef<number>(0);

  const calcUnread = useCallback((entries: ActivityLogEntry[], since: number) =>
    entries.filter((e) => new Date(e.createdAt).getTime() > since).length,
  []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/activity-logs?source=website&limit=${LIMIT}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as ActivityLogEntry[];
      setItems(data);
      setUnread(calcUnread(data, lastSeenRef.current));
    } catch {
      // non-critical — next poll retries
    }
  }, [calcUnread]);

  // Init lastSeen from localStorage (runs only on client)
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
    lastSeenRef.current = stored ? parseInt(stored, 10) : Date.now() - 2 * 60 * 60 * 1000; // 2h default window
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  // Mark all read when dropdown opens
  useEffect(() => {
    if (!open) return;
    const now = Date.now();
    lastSeenRef.current = now;
    if (typeof window !== 'undefined') localStorage.setItem(LS_KEY, String(now));
    setUnread(0);
  }, [open]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const navigate = (item: ActivityLogEntry) => {
    setOpen(false);
    const link = EVENT_LINK[item.event] ?? '/admin/logs';
    router.push(link);
  };

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Website activity"
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors"
      >
        <Globe className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-violet-500 text-white text-[10px] font-black flex items-center justify-center">
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 max-h-[70vh] overflow-hidden rounded-xl bg-slate-950 border border-slate-800 shadow-2xl z-50 flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
            <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-violet-400" />
              Website Activity
            </span>
            <a
              href="/admin/logs"
              onClick={() => setOpen(false)}
              className="text-[11px] font-bold text-violet-400 hover:text-violet-300"
            >
              View all →
            </a>
          </div>

          <div className="overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-slate-500">No website activity yet.</div>
            ) : (
              items.map((item) => {
                const isNew = new Date(item.createdAt).getTime() > lastSeenRef.current;
                const meta = item.metadata as Record<string, string> | null;
                const location = [meta?.city, meta?.country].filter(Boolean).join(', ');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item)}
                    className={`w-full text-left px-4 py-3 border-b border-slate-800/60 hover:bg-slate-900 transition-colors ${isNew ? 'bg-slate-900/40' : ''}`}
                  >
                    <div className="flex items-start gap-2">
                      {isNew && <span className="mt-1.5 w-2 h-2 rounded-full bg-violet-400 shrink-0" />}
                      <div className={`min-w-0 ${isNew ? '' : 'pl-4'}`}>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold ${EVENT_COLORS[item.event] ?? 'bg-slate-700/50 text-slate-400'}`}>
                            {EVENT_LABELS[item.event] ?? item.event}
                          </span>
                          {location && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] text-slate-500">
                              <MapPin className="w-2.5 h-2.5" />{location}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300 truncate">{item.message}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{timeAgo(item.createdAt)}</div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
