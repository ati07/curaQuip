import { PageLoader } from '@/components/ui/Spinner';

/**
 * Root-level loading fallback. Shown while a route segment streams in (e.g. a
 * server component suspends). Client pages that fetch after mount render their
 * own in-page skeletons; the global TopProgressBar covers the click-to-commit
 * window. Together these keep navigation feeling responsive.
 */
export default function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <PageLoader />
    </div>
  );
}
