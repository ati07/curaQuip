/**
 * Brand spinner. Pure CSS/SVG (no client hooks) so it can render in Server
 * Components, `loading.tsx` fallbacks, and client skeletons alike.
 */
export default function Spinner({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      className={`animate-spin text-teal-600 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Loading"
    >
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path
        className="opacity-90"
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Full-height centered loader for route-level `loading.tsx` fallbacks. */
export function PageLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner className="w-9 h-9" />
      <span className="text-xs font-semibold tracking-wide">{label}</span>
    </div>
  );
}
