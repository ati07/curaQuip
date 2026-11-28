import type { Metadata } from 'next';
import { SITE_URL } from '@/app/sitemap';
import ShopPageClient from '@/components/shop/ShopPageClient';
import { productRepo, categoryRepo } from '@/lib/repositories';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Medical Equipment for Rent & Sale | Zimedcare',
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
    title: 'Medical Equipment for Rent & Sale | Zimedcare',
    description: 'Rent from ₹999/month or buy outright. Free delivery across India.',
  },
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([
    productRepo.getAll(),
    categoryRepo.getAll(),
  ]);
  return <ShopPageClient initialProducts={products} initialCategories={categories} />;
}
