import type { Metadata } from 'next';
import { productRepo, categoryRepo, faqRepo, bannerRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import HomePageClient from '@/components/home/HomePageClient';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Medical Equipment Repair, Rent & Sale in India | Zimedcare',
  description:
    'Doorstep repair & service for oxygen concentrators, hospital beds, CPAP/BiPAP, ventilators & more. Rent from ₹999/month or buy outright. Free delivery & biomedical installation across India.',
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: 'Medical Equipment Repair, Rent & Sale | Zimedcare',
    description:
      'India\'s trusted biomedical service. Doorstep repair, same-day rentals, and equipment sales. Free delivery, certified engineers, 24/7 support.',
    url: SITE_URL,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-default.png`, alt: 'Zimedcare Medical Equipment' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medical Equipment Repair, Rent & Sale | Zimedcare',
    description: 'Doorstep repair, rentals from ₹999/month, and equipment sales across India.',
  },
};

export default async function HomePage() {
  const [allProducts, categories, faqs, banners, shopBrands] = await Promise.all([
    productRepo.getAll(),
    categoryRepo.getAll(),
    faqRepo.getAll(),
    bannerRepo.getAll(),
    productRepo.getBrands(),
  ]);

  const featuredProducts = allProducts.filter((p) => p.featured && p.status === 'published');
  const rentalProducts = allProducts.filter(
    (p) => (p.type === 'rental_only' || p.type === 'both') && p.rental?.enabled
  );
  const bestSellers = allProducts.filter((p) => p.bestSeller && p.status === 'published');

  return (
    <HomePageClient
      categories={categories}
      featuredProducts={featuredProducts}
      rentalProducts={rentalProducts}
      bestSellers={bestSellers}
      faqs={faqs.slice(0, 5)}
      banners={banners}
      shopBrands={shopBrands}
    />
  );
}
