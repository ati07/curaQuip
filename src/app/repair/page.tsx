import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SITE_URL } from '@/app/sitemap';
import RepairPageClient from '@/components/repair/RepairPageClient';

export const metadata: Metadata = {
  title: 'Medical Equipment Repair & AMC Services | Zimedcare',
  description:
    'Book doorstep biomedical repair for oxygen concentrators, ICU beds, CPAP/BiPAP, ventilators & more. ISO-certified engineers. Same-day service available across India.',
  alternates: { canonical: `${SITE_URL}/repair` },
  openGraph: {
    title: 'Doorstep Medical Equipment Repair | Zimedcare',
    description:
      'ISO-certified biomedical engineers for doorstep repair of oxygen concentrators, hospital beds, CPAP/BiPAP, patient monitors & wheelchairs.',
    url: `${SITE_URL}/repair`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medical Equipment Repair & AMC | Zimedcare',
    description: 'Doorstep repair for home medical equipment. Same-day emergency service.',
  },
};

const serviceJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'Medical Equipment Repair & Annual Maintenance',
  serviceType: 'Biomedical Equipment Repair',
  url: `${SITE_URL}/repair`,
  provider: {
    '@type': 'Organization',
    name: 'Zimedcare',
    telephone: '+917977336546',
    url: SITE_URL,
  },
  areaServed: [
    { '@type': 'City', name: 'Mumbai' },
    { '@type': 'City', name: 'Pune' },
    { '@type': 'City', name: 'Bangalore' },
    { '@type': 'City', name: 'Lucknow' },
    { '@type': 'Country', name: 'India' },
  ],
  description:
    'Doorstep biomedical repair and calibration services for oxygen concentrators, ICU hospital beds, CPAP/BiPAP machines, patient monitors, ventilators, and wheelchairs. ISO-certified engineers. NABL-calibrated test rigs. OEM spare parts.',
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Biomedical Repair Services',
    itemListElement: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Doorstep Inspection & Repair',
          description: 'On-site diagnostic and repair visit by certified biomedical engineer.',
        },
        priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'INR', price: 499 },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Depot Overhaul',
          description: 'Full workshop overhaul including parts replacement and calibration.',
        },
        priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'INR', price: 1299 },
      },
    ],
  },
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Repair Services', item: `${SITE_URL}/repair` },
  ],
};

export default function RepairPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex flex-col">
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
              <h1 className="text-teal-800 font-bold text-sm">Medical Equipment Repair &amp; Calibration Services</h1>
              <span className="text-slate-500 text-xs">Loading biomedical repair center…</span>
            </div>
          </div>
        }
      >
        <RepairPageClient />
      </Suspense>
    </>
  );
}
