'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Global top-of-page navigation progress bar. Gives instant feedback the moment
 * a user clicks an internal link, then completes when the destination route
 * commits (detected via `usePathname`). This covers the gap where a client
 * component fetches its data after mount — the route swaps quickly but the
 * content streams in, so without this the app can feel unresponsive on click.
 *
 * Deliberately avoids `useSearchParams` (which would opt the whole tree into
 * client rendering); pathname changes are enough for the common case, and a
 * safety timeout finishes the bar for same-path/query-only navigations.
 */
export default function TopProgressBar() {
  const pathname = usePathname();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (trickleRef.current) clearInterval(trickleRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    trickleRef.current = null;
    timeoutRef.current = null;
  };

  const start = () => {
    clearTimers();
    setVisible(true);
    setProgress(8);
    // Ease toward ~90% while we wait for the route to commit.
    trickleRef.current = setInterval(() => {
      setProgress((p) => (p < 90 ? p + Math.max(0.5, (90 - p) * 0.08) : p));
    }, 200);
    // Safety net: never leave the bar hanging (e.g. query-only navigation).
    timeoutRef.current = setTimeout(() => finish(), 6000);
  };

  const finish = () => {
    clearTimers();
    setProgress(100);
    timeoutRef.current = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 250);
  };

  // Detect the start of a client navigation from any internal link click.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      const target = anchor.getAttribute('target');
      if (!href || href.startsWith('#') || (target && target !== '_self')) return;
      // Only internal navigations to a different URL.
      if (!href.startsWith('/') || href.startsWith('//')) return;
      const dest = href.split('#')[0];
      const current = window.location.pathname + window.location.search;
      if (dest === current || dest === window.location.pathname) return;
      start();
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true } as EventListenerOptions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Route committed — finish the bar.
  useEffect(() => {
    if (visible) finish();
    return clearTimers;
    // Only react to pathname changes; `visible` is read as latest via closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (!visible) return null;

  return (
    <div className="fixed inset-x-0 top-0 z-[100] h-0.5 pointer-events-none" aria-hidden>
      <div
        className="h-full bg-teal-500 shadow-[0_0_8px_rgba(13,148,136,0.6)] transition-[width] duration-200 ease-out"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
