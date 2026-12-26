import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES } from '@/data/cities';
import { RENTAL_CITY_SLUGS, RENTAL_CATEGORY_SLUGS } from '@/config/rental';
import CategoryPageClient from '@/components/category/CategoryPageClient';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const categories = await categoryRepo.getAll();
  return categories
    .filter((c) => c.isActive && c.slug)
    .map((c) => ({ slug: c.slug }));
}

const SLUG_META: Record<string, { title: string; description: string }> = {
  'oxygen-concentrator': {
    title: 'Oxygen Concentrator & O2 Concentrator — Rent, Buy & Repair | Zimedcare',
    description: 'Oxygen concentrator & O2 concentrator on rent or buy in India. Portable and home oxygen concentrator machine available. Repair service by certified engineers. Free delivery.',
  },
  'hospital-bed': {
    title: 'Hospital Bed & Patient Bed — Rent, Buy & Repair in India | Zimedcare',
    description: 'Hospital bed and patient bed on rent or buy in India. Electric, manual & ICU beds available. Repair service. Free delivery & biomedical installation.',
  },
  'wheelchair': {
    title: 'Wheelchair — Rent, Buy & Repair in India | Zimedcare',
    description: 'Wheelchair on rent or buy in India. Manual, electric & foldable wheelchairs. Repair service available. Free doorstep delivery.',
  },
  'cpap': {
    title: 'CPAP Machine — Rent, Buy & Repair in India | Zimedcare',
    description: 'CPAP & BiPAP machines on rent or buy in India. All major brands. Repair service. Free delivery & biomedical setup.',
  },
  'bipap': {
    title: 'BiPAP Machine — Rent, Buy & Repair in India | Zimedcare',
    description: 'Buy or rent BiPAP machine in India. BiPAP, VPAP & Auto BiPAP devices from ResMed, Philips and more. Repair service by certified engineers. Free delivery & biomedical setup.',
  },
  'air-bed': {
    title: 'Air Bed & Anti-Decubitus Mattress — Rent, Buy & Repair in India | Zimedcare',
    description: 'Air bed and anti-decubitus mattress on rent or buy in India. Air mattress for bedridden patients, pressure sore prevention. Free delivery & biomedical installation.',
  },
  'suction-machine': {
    title: 'Suction Machine — Rent, Buy & Repair in India | Zimedcare',
    description: 'Medical suction machine on rent or buy in India. Portable and electric suction machines for home care. Repair service by certified engineers. Free delivery.',
  },
  'portable-ventilator': {
    title: 'Portable Ventilator — Rent, Buy & Repair in India | Zimedcare',
    description: 'Portable ventilator on rent or buy in India. Home ventilators and travel ventilators from top brands. Repair and AMC service. Free delivery & biomedical installation.',
  },
};

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const category = await categoryRepo.getBySlug(slug);
  if (!category) return { title: 'Category Not Found | Zimedcare' };

  const slugDefaults = SLUG_META[slug];

  const title =
    category.seo?.metaTitle ||
    slugDefaults?.title ||
    `${category.name} — Rent, Buy & Repair in India | Zimedcare`;

  const description =
    category.seo?.metaDescription ||
    slugDefaults?.description ||
    `${category.name} on rent or buy in India. ${category.description ? category.description + ' ' : ''}Repair service by certified biomedical engineers. Free delivery & biomedical installation.`;

  const canonical = category.seo?.canonicalUrl || `${SITE_URL}/category/${category.slug}`;
  const ogImage = category.seo?.ogImage || category.image || `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      images: [{ url: ogImage, alt: category.name }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const category = await categoryRepo.getBySlug(slug);
  if (!category || !category.isActive) notFound();

  const allProducts = await productRepo.getAll();
  const products = allProducts.filter(
    (p) => p.categoryId === category.id && p.status === 'published'
  );

  const isRentalCategory = RENTAL_CATEGORY_SLUGS.includes(slug as typeof RENTAL_CATEGORY_SLUGS[number]);
  const rentalCities = isRentalCategory
    ? CITIES.filter((c) => RENTAL_CITY_SLUGS.includes(c.slug as typeof RENTAL_CITY_SLUGS[number]))
    : [];

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Categories', item: `${SITE_URL}/shop` },
      { '@type': 'ListItem', position: 3, name: category.name, item: `${SITE_URL}/category/${category.slug}` },
    ],
  };

  const itemListJsonLd = products.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${category.name} — Zimedcare`,
        url: `${SITE_URL}/category/${category.slug}`,
        numberOfItems: products.length,
        itemListElement: products.map((p, i) => {
          const hasBuy = p.purchase?.enabled && p.purchase?.salePrice > 0;
          const hasRental = p.rental?.enabled && p.rental?.monthly;
          const price = hasBuy ? p.purchase.salePrice : hasRental ? p.rental.monthly : null;
          const returnPolicy = {
            '@type': 'MerchantReturnPolicy',
            applicableCountry: 'IN',
            returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
            merchantReturnDays: 7,
            returnFees: 'https://schema.org/FreeReturn',
          };
          const shippingInfo = {
            '@type': 'OfferShippingDetails',
            shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
            shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
            deliveryTime: {
              '@type': 'ShippingDeliveryTime',
              handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
              transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
            },
          };
          return {
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'Product',
              name: p.name,
              url: `${SITE_URL}/product/${p.slug}`,
              image: p.images?.[0]?.url,
              brand: { '@type': 'Brand', name: p.brand },
              ...(p.sku && { sku: p.sku }),
              ...(p.rating > 0 && {
                aggregateRating: {
                  '@type': 'AggregateRating',
                  ratingValue: p.rating,
                  reviewCount: Math.max(1, p.reviews?.length ?? 1),
                },
              }),
              offers: {
                '@type': 'Offer',
                priceCurrency: 'INR',
                ...(price ? { price } : {}),
                availability: p.inventory?.quantity > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
                url: `${SITE_URL}/product/${p.slug}`,
                seller: { '@type': 'Organization', name: 'Zimedcare Medical' },
                hasMerchantReturnPolicy: returnPolicy,
                shippingDetails: shippingInfo,
              },
            },
          };
        }),
      }
    : null;

  const faqPageJsonLd = category.faqs && category.faqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: category.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {itemListJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
        />
      )}
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd) }}
        />
      )}
      <CategoryPageClient category={category} products={products} />
      {rentalCities.length > 0 && (
        <section className="bg-white border-t border-slate-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <h2 className="text-lg font-black text-slate-900 mb-1">
              Rent {category.name} in Your City
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Free doorstep delivery, biomedical setup, and 24/7 support — available across India.
            </p>
            <div className="flex flex-wrap gap-2">
              {rentalCities.map((city) => (
                <Link
                  key={city.slug}
                  href={`/location/${city.slug}/rent/${slug}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-50 border border-teal-100 hover:border-teal-400 hover:bg-teal-100 text-xs font-semibold text-teal-800 transition-colors"
                >
                  {city.name} →
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
