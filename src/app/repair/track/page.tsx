import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SITE_URL } from '@/app/sitemap';
import TrackPageClient from '@/components/repair/TrackPageClient';

export const metadata: Metadata = {
  title: 'Track Repair Ticket | Zimedcare',
  description:
    'Track the live status of your medical equipment repair. See technician assignment, diagnostic notes, and step-by-step progress for your Zimedcare repair ticket.',
  alternates: { canonical: `${SITE_URL}/repair/track` },
  robots: { index: false },
};

export default function RepairTrackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-teal-800 font-bold text-sm">
          Loading tracker…
        </div>
      }
    >
      <TrackPageClient />
    </Suspense>
  );
}
