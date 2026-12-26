import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES } from '@/data/cities';
import { RENTAL_CITY_SLUGS, RENTAL_CATEGORY_SLUGS } from '@/config/rental';
import { ShieldCheck, Truck, Sparkles, RotateCcw } from 'lucide-react';
import type { Category, Product } from '@/types';

export const revalidate = 3600;

interface RentSection {
  category: Category;
  products: Product[];
}

function buildRentSections(categories: Category[], products: Product[]): RentSection[] {
  const rentable = products.filter((p) => p.status === 'published' && p.rental?.enabled);
  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((cat) => ({
      category: cat,
      products: rentable.filter((p) => p.categoryId === cat.id),
    }))
    .filter((s) => s.products.length > 0);
}

export async function generateMetadata(): Promise<Metadata> {
  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildRentSections(allCategories, allProducts);
  const topNames = sections.slice(0, 3).map((s) => s.category.name).join(', ');

  const title = `Rent ${topNames} & More | From ₹999/Month | Zimedcare`;
  const description = `Rent ${topNames} and more at home. Daily, weekly & monthly plans. Free doorstep delivery & certified biomedical setup across India.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/rent` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/rent`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `Rent Medical Equipment | Zimedcare`,
      description: 'From ₹999/month. Free delivery & setup. Cancel any time.',
    },
  };
}

const TRUST_BADGES = [
  { icon: ShieldCheck, label: '7-Stage Sterilization', sub: 'Every rental unit' },
  { icon: Truck, label: 'Free Doorstep Delivery', sub: 'Pan-India shipping' },
  { icon: Sparkles, label: 'Flexible Plans', sub: 'Daily, monthly, long-term' },
  { icon: RotateCcw, label: 'Free Pickup on Return', sub: 'No hidden charges' },
];

export default async function RentPage() {
  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildRentSections(allCategories, allProducts);
  const totalProducts = sections.reduce((sum, s) => sum + s.products.length, 0);

  const rentalCities = CITIES.filter((c) =>
    RENTAL_CITY_SLUGS.includes(c.slug as typeof RENTAL_CITY_SLUGS[number])
  );
  const rentalCategoryMap = new Map(allCategories.map((c) => [c.slug, c]));
  const rentByCityData = RENTAL_CATEGORY_SLUGS
    .map((slug) => rentalCategoryMap.get(slug))
    .filter((c): c is Category => !!c && c.isActive);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Medical Equipment for Rent | Zimedcare',
    url: `${SITE_URL}/rent`,
    numberOfItems: totalProducts,
    itemListElement: sections
      .flatMap((s) => s.products)
      .slice(0, 20)
      .map((p, i) => ({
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
      { '@type': 'ListItem', position: 2, name: 'Rent Medical Equipment', item: `${SITE_URL}/rent` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-teal-950 to-slate-900 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-teal-400/70 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <span className="text-teal-200 font-semibold">Rent Equipment</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold mb-4">
                <Sparkles className="w-3.5 h-3.5" /> From ₹999/month • No deposit • Cancel any time
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Rent Medical Equipment —{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-400">
                  Delivered &amp; Set Up at Home
                </span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {sections.slice(0, 5).map((s) => s.category.name).join(', ')}
                {sections.length > 5 ? ` and ${sections.length - 5} more` : ''} available for
                daily, monthly or long-term rental. Every unit sterilized and calibrated before delivery.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/buy"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  Looking to Buy Instead? →
                </Link>
              </div>
            </div>
          </section>

          {/* Trust badges */}
          <div className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {TRUST_BADGES.map(({ icon: Icon, label, sub }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-teal-700" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900">{label}</div>
                      <div className="text-[11px] text-slate-500">{sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category-grouped rental sections */}
          {sections.length === 0 ? (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
              <p className="text-slate-500 font-medium">No rental products available at the moment.</p>
              <Link href="/shop" className="mt-3 inline-block text-sm font-bold text-teal-600 hover:underline">
                Browse all equipment
              </Link>
            </div>
          ) : (
            sections.map((s) => (
              <section key={s.category.id} className="border-t border-slate-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                  <div className="flex items-end justify-between mb-5">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        Rent {s.category.name} in India
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {s.products.length} model{s.products.length !== 1 ? 's' : ''} · daily, weekly &amp; monthly plans
                      </p>
                      {s.category.slug === 'oxygen-concentrator' && (
                        <p className="text-[11px] text-slate-400 mt-1">
                          O2 concentrator rental · portable oxygen concentrator on rent · home oxygen concentrator · oxygen machine rental
                        </p>
                      )}
                      {s.category.slug === 'hospital-bed' && (
                        <p className="text-[11px] text-slate-400 mt-1">
                          hospital bed on rent · patient bed rental · ICU bed on rent
                        </p>
                      )}
                      {s.category.slug === 'wheelchair' && (
                        <p className="text-[11px] text-slate-400 mt-1">
                          wheelchair on rent · wheelchair rental · electric wheelchair on rent
                        </p>
                      )}
                    </div>
                    <Link
                      href={`/category/${s.category.slug}`}
                      className="text-xs font-bold text-teal-700 hover:underline hidden sm:block shrink-0 ml-4"
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {s.products.slice(0, 4).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {s.products.length > 4 && (
                    <div className="mt-4">
                      <Link
                        href={`/category/${s.category.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        See all {s.products.length} {s.category.name} rental options →
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            ))
          )}
          {/* Rent by city — grouped by product */}
          {rentByCityData.length > 0 && (
            <section className="bg-white border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
                  Rent Medical Equipment by City
                </h2>
                <p className="text-xs text-slate-500 mb-8">
                  Select your city to see available models, pricing, and same-day delivery options.
                </p>
                <div className="space-y-8">
                  {rentByCityData.map((cat) => (
                    <div key={cat.id}>
                      <h3 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-500 inline-block" />
                        {cat.name} on Rent
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {rentalCities.map((city) => (
                          <Link
                            key={city.slug}
                            href={`/location/${city.slug}/rent/${cat.slug}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-xs font-semibold text-slate-700 hover:text-teal-800 transition-colors"
                          >
                            {cat.name} in {city.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </main>

        <Footer />
      </div>
    </>
  );
}
