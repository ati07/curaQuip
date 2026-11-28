import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { AppProviders } from '@/context/AppProvider';
import TopProgressBar from '@/components/layout/TopProgressBar';
import WhatsAppButton from '@/components/layout/WhatsAppButton';
import { GA_ID, GADS_ID } from '@/lib/analytics';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zimedcare.com').replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Zimedcare Medical - Medical Equipment Repair,Sales & Rentals',
    template: '%s | Zimedcare Medical',
  },
  description:
    'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
  icons: {
    icon: '/zi-icon.png',
    shortcut: '/zi-icon.png',
    apple: '/zi-icon.png',
  },
  openGraph: {
    title: 'Zimedcare Medical - Medical Equipment Repair,Sales & Rentals',
    description:
      'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
    type: 'website',
    images: [{ url: '/zi-icon.png', width: 3842, height: 1041, alt: 'Zimedcare Medical' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Zimedcare Medical - Medical Equipment Repair,Sales & Rentals',
    description:
      'Modern medical equipment e-commerce, rental, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
    images: ['/zi-icon.png'],
  },
  verification: {
    google: 'yqoWO70mrzLqEo0gsRl0a_tTfpGbKxu3edsUIbKQ-9A',
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Zimedcare Medical',
  url: SITE_URL,
  logo: `${SITE_URL}/zi-icon.png`,
  description:
    'Medical equipment sales, rentals, and repair platform for hospital beds, oxygen concentrators, wheelchairs, ICU monitors, and home recovery care.',
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: '+91 7977336546',
    contactType: 'customer service',
    areaServed: 'IN',
    availableLanguage: ['en', 'hi'],
  },
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Zimedcare Medical',
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: `${SITE_URL}/search?q={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <Script
        src="https://analytics.ahrefs.com/analytics.js"
        data-key="TYtZ/ltu7Zbf5Lx+ReyZXw"
        strategy="afterInteractive"
      />
      {GA_ID && (
        <>
          <Script
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');${GADS_ID ? `gtag('config','${GADS_ID}');` : ''}`,
            }}
          />
        </>
      )}
      <Script
        src="https://t.contentsquare.net/uxa/e232993d34961.js"
        strategy="afterInteractive"
      />
      <body suppressHydrationWarning className="min-h-screen bg-slate-50 text-slate-900 antialiased font-sans">
        <TopProgressBar />
        <AppProviders>{children}</AppProviders>
        <WhatsAppButton />
      </body>
    </html>
  );
}
