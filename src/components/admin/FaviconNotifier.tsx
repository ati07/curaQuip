'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const STORAGE_KEY = 'admin_notif_last_seen';
const POLL_MS = 30_000;
const CLEAR_ON_PATHS = ['/admin/logs', '/admin/callback-requests'];
const NOTIFY_EVENTS = new Set(['WHATSAPP_CLICK', 'CALLBACK_REQUEST']);

function applyFaviconBadge(count: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, 32, 32);
    ctx.drawImage(img, 0, 0, 32, 32);

    if (count > 0) {
      ctx.beginPath();
      ctx.arc(24, 8, 8, 0, 2 * Math.PI);
      ctx.fillStyle = '#ef4444';
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(count > 9 ? '9+' : String(count), 24, 8);
    }

    let link = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = canvas.toDataURL('image/png');
  };
  img.src = '/zi-icon.png';
}

export default function FaviconNotifier() {
  const pathname = usePathname();
  const countRef = useRef(0);

  // Clear badge when admin visits the relevant pages
  useEffect(() => {
    if (CLEAR_ON_PATHS.some((p) => pathname.startsWith(p))) {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
      countRef.current = 0;
      applyFaviconBadge(0);
    }
  }, [pathname]);

  useEffect(() => {
    async function poll() {
      try {
        const lastSeen = localStorage.getItem(STORAGE_KEY) ?? new Date(0).toISOString();
        const res = await fetch('/api/activity-logs?limit=100');
        if (!res.ok) return;
        const logs: { event: string; createdAt: string }[] = await res.json();
        const newCount = logs.filter(
          (l) => NOTIFY_EVENTS.has(l.event) && l.createdAt > lastSeen
        ).length;

        if (newCount !== countRef.current) {
          countRef.current = newCount;
          applyFaviconBadge(newCount);
        }
      } catch {
        // silent — don't break the UI if polling fails
      }
    }

    poll();
    const timer = setInterval(poll, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  return null;
}
