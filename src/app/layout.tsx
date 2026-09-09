import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/context/AppProvider';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://curaquip.com').replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'CuraQuip Medical - Medical Equipment Sales & Rentals',
    template: '%s | CuraQuip Medical',
  },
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

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'CuraQuip Medical',
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  description:
    'Medical equipment sales, rentals, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '1800-425-2872',
    contactType: 'customer service',
    areaServed: 'IN',
    availableLanguage: ['en', 'hi'],
  },
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'CuraQuip Medical',
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE_URL}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        {/* Set the theme before first paint to avoid a flash of the wrong
            theme. Stored manual choice wins; otherwise follow the OS,
            falling back to dark. Mirrors ThemeContext's resolution. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('cq-theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme='dark';}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
