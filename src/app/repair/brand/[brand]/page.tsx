import type { Metadata } from 'next';
import { Suspense } from 'react';
import { SITE_URL } from '@/app/sitemap';
import { productRepo } from '@/lib/repositories';
import BrandRepairPageClient from '@/components/repair/BrandRepairPageClient';

export const revalidate = 3600;

export async function generateStaticParams() {
  const brands = await productRepo.getBrands();
  return brands.map((b) => ({ brand: encodeURIComponent(b) }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ brand: string }> }
): Promise<Metadata> {
  const { brand } = await params;
  const brandName = decodeURIComponent(brand);
  return {
    title: `${brandName} Medical Equipment Repair & Service India | Zimedcare`,
    description: `ISO-certified doorstep repair and AMC for ${brandName} medical equipment across India. Certified biomedical engineers, same-day emergency service, genuine OEM spares.`,
    alternates: { canonical: `${SITE_URL}/repair/brand/${brand}` },
    openGraph: {
      title: `${brandName} Medical Equipment Repair | Zimedcare`,
      description: `Doorstep repair and AMC for ${brandName} equipment. Same-day emergency service across India.`,
      url: `${SITE_URL}/repair/brand/${brand}`,
      type: 'website',
    },
  };
}

export default async function BrandRepairPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const brandName = decodeURIComponent(brand);

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `${brandName} Medical Equipment Repair & Maintenance`,
    description: `ISO-certified doorstep repair, preventive maintenance, and annual maintenance contracts (AMC) for ${brandName} medical equipment across India.`,
    provider: {
      '@type': 'LocalBusiness',
      name: 'Zimedcare',
      url: SITE_URL,
      telephone: '+917977336546',
      email: 'info@zimedcare.com',
      areaServed: { '@type': 'Country', name: 'India' },
    },
    serviceType: 'Medical Equipment Repair',
    brand: { '@type': 'Brand', name: brandName },
    areaServed: { '@type': 'Country', name: 'India' },
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: `${SITE_URL}/repair/brand/${brand}`,
      availableLanguage: ['English', 'Hindi'],
    },
    offers: {
      '@type': 'Offer',
      price: '499',
      priceCurrency: 'INR',
      description: 'Doorstep inspection and diagnosis',
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `${brandName} Repair Services`,
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${brandName} Doorstep Diagnosis & Repair` } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${brandName} Annual Maintenance Contract (AMC)` } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${brandName} Preventive Maintenance` } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `${brandName} Spare Parts Replacement` } },
      ],
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Repair & Service', item: `${SITE_URL}/repair` },
      { '@type': 'ListItem', position: 3, name: `${brandName} Repair`, item: `${SITE_URL}/repair/brand/${brand}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="min-h-screen bg-slate-50 flex items-center justify-center text-teal-800 font-bold text-sm">
            Loading {brandName} repair gallery...
          </div>
        }
      >
        <BrandRepairPageClient brand={brandName} />
      </Suspense>
    </>
  );
}
