export const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '';
export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID ?? '';

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
    dataLayer: unknown[];
  }
}

export function gaEvent(action: string, params?: Record<string, unknown>) {
  if (typeof window === 'undefined' || !GA_ID || typeof window.gtag !== 'function') return;
  window.gtag('event', action, params);
}

/** Log a WhatsApp button click to both GA4 and the server-side activity log. */
export function logWaClick(source: string): void {
  gaEvent('whatsapp_click', { source });
  if (typeof window === 'undefined') return;
  fetch('/api/activity-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source, page: window.location.pathname }),
  }).catch(() => {});
}

/** Log a Call Now button click to both GA4 and the server-side activity log. */
export function logCallClick(source: string): void {
  gaEvent('call_click', { source });
  if (typeof window === 'undefined') return;
  fetch('/api/activity-logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source, page: window.location.pathname, event: 'CALL_CLICK' }),
  }).catch(() => {});
}
