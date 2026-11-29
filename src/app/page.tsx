import type { Metadata } from 'next';
import { productRepo, categoryRepo, faqRepo, bannerRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import HomePageClient from '@/components/home/HomePageClient';

const OPENING_HOURS = [
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    opens: '09:00',
    closes: '21:00',
  },
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Sunday'],
    opens: '10:00',
    closes: '18:00',
  },
];

const OFFER_CATALOG = {
  '@type': 'OfferCatalog',
  name: 'Medical Equipment Services',
  itemListElement: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Medical Equipment Doorstep Repair' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Medical Equipment Rental' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Medical Equipment Purchase' } },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Annual Maintenance Contract (AMC)' } },
  ],
};

const localBusinessJsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    '@id': `${SITE_URL}/#hq`,
    name: 'Zimedcare Medical — Mumbai',
    url: SITE_URL,
    logo: `${SITE_URL}/zi-icon.png`,
    image: `${SITE_URL}/og-default.png`,
    description:
      'Medical equipment repair, rental, and purchase — oxygen concentrators, hospital beds, CPAP/BiPAP, ventilators. Doorstep service by certified biomedical engineers.',
    telephone: '+917977336546',
    email: 'info@zimedcare.com',
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East',
      addressLocality: 'Mira-Bhayandar',
      addressRegion: 'Maharashtra',
      postalCode: '401105',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 19.2952, longitude: 72.8544 },
    openingHoursSpecification: OPENING_HOURS,
    areaServed: [
      { '@type': 'City', name: 'Mumbai' },
      { '@type': 'City', name: 'Thane' },
      { '@type': 'City', name: 'Navi Mumbai' },
    ],
    hasOfferCatalog: OFFER_CATALOG,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    '@id': `${SITE_URL}/#pune`,
    name: 'Zimedcare Medical — Pune',
    url: `${SITE_URL}/location/pune`,
    logo: `${SITE_URL}/zi-icon.png`,
    description:
      'Medical equipment repair, rental, and purchase in Pune. Doorstep service across Shivajinagar, Kothrud, Hinjewadi, Viman Nagar, and all Pune areas.',
    telephone: '+917977336546',
    email: 'info@zimedcare.com',
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Ganesh Complex, 445, New Mangalwar Peth, 15 August Chowk',
      addressLocality: 'Pune',
      addressRegion: 'Maharashtra',
      postalCode: '411011',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 18.5204, longitude: 73.8567 },
    openingHoursSpecification: OPENING_HOURS,
    areaServed: [{ '@type': 'City', name: 'Pune' }],
    hasOfferCatalog: OFFER_CATALOG,
  },
  {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    '@id': `${SITE_URL}/#lucknow`,
    name: 'Zimedcare Medical — Lucknow',
    url: `${SITE_URL}/location/lucknow`,
    logo: `${SITE_URL}/zi-icon.png`,
    description:
      'Medical equipment repair, rental, and purchase in Lucknow. Doorstep service across Gomti Nagar, Hazratganj, Chinhat, Indira Nagar, and all Lucknow areas.',
    telephone: '+917977336546',
    email: 'info@zimedcare.com',
    priceRange: '₹₹',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Tiwari Ganj, Plot No. B-4, Opposite Prime Rose Villa, Chinhat',
      addressLocality: 'Lucknow',
      addressRegion: 'Uttar Pradesh',
      postalCode: '226028',
      addressCountry: 'IN',
    },
    geo: { '@type': 'GeoCoordinates', latitude: 26.8467, longitude: 80.9462 },
    openingHoursSpecification: OPENING_HOURS,
    areaServed: [{ '@type': 'City', name: 'Lucknow' }],
    hasOfferCatalog: OFFER_CATALOG,
  },
];

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Medical Equipment Repair, Rent & Buy in India | Zimedcare',
  description:
    'Doorstep repair & service for oxygen concentrators, hospital beds, CPAP/BiPAP, ventilators & more. Rent from ₹999/month or buy outright. Free delivery & biomedical installation across India.',
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: 'Medical Equipment Repair, Rent & Buy | Zimedcare',
    description:
      'India\'s trusted biomedical service. Doorstep repair, same-day rentals, and equipment buy. Free delivery, certified engineers, 24/7 support.',
    url: SITE_URL,
    type: 'website',
    images: [{ url: `${SITE_URL}/og-default.png`, alt: 'Zimedcare Medical Equipment' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Medical Equipment Repair, Rent & Buy | Zimedcare',
    description: 'Doorstep repair, rentals from ₹999/month, and equipment buy across India.',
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
    <>
      {localBusinessJsonLd.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <HomePageClient
        categories={categories}
        featuredProducts={featuredProducts}
        rentalProducts={rentalProducts}
        bestSellers={bestSellers}
        faqs={faqs.slice(0, 5)}
        banners={banners}
        shopBrands={shopBrands}
      />
    </>
  );
}
