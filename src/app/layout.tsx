import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/context/AppProvider';

export const metadata: Metadata = {
  title: 'CuraQuip Medical - Medical Equipment Sales & Rentals',
  description:
    'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
  openGraph: {
    title: 'CuraQuip Medical - Medical Equipment Sales & Rentals',
    description:
      'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CuraQuip Medical - Medical Equipment Sales & Rentals',
    description:
      'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body suppressHydrationWarning className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
