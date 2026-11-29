import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import ShopPageClient from '@/components/shop/ShopPageClient';
import { productRepo, categoryRepo } from '@/lib/repositories';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Medical Equipment for Rent & Buy | Zimedcare',
  description:
    'Browse certified oxygen concentrators, ICU beds, CPAP/BiPAP, wheelchairs & more. Rent from ₹999/month or buy outright. Free delivery & biomedical installation across India.',
  alternates: { canonical: `${SITE_URL}/shop` },
  openGraph: {
    title: 'Buy & Rent Medical Equipment Online | Zimedcare',
    description:
      "India's trusted medical equipment marketplace. Rent from ₹999/month or purchase. Free delivery, biomedical setup, 7-stage sterilization for rentals.",
    url: `${SITE_URL}/shop`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medical Equipment for Rent & Buy | Zimedcare',
    description: 'Rent from ₹999/month or buy outright. Free delivery across India.',
  },
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    productRepo.getAll(),
    categoryRepo.getAll(),
  ]);

  const published = products.filter((p) => p.status === 'published' && !p.noIndex);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Medical Equipment — Rent, Buy & Repair | Zimedcare',
    url: `${SITE_URL}/shop`,
    numberOfItems: published.length,
    itemListElement: published.slice(0, 20).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/product/${p.slug}`,
      name: p.name,
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Medical Equipment', item: `${SITE_URL}/shop` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <ShopPageClient initialProducts={products} initialCategories={categories} />
    </>
  );
}
