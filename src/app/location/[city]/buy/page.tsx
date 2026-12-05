import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { ShoppingBag, ShieldCheck, Truck, PhoneCall, ChevronRight, MessageCircle, BadgeCheck } from 'lucide-react';
import TrackedLink from '@/components/ui/TrackedLink';
import type { Category, Product } from '@/types';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }));
}

interface Props {
  params: Promise<{ city: string }>;
}

interface BuySection {
  category: Category;
  products: Product[];
}

function buildBuySections(categories: Category[], products: Product[]): BuySection[] {
  const buyable = products.filter(
    (p) => p.status === 'published' && p.purchase?.enabled && (p.purchase?.salePrice ?? 0) > 0,
  );
  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((cat) => ({
      category: cat,
      products: buyable.filter((p) => p.categoryId === cat.id),
    }))
    .filter((s) => s.products.length > 0);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) return {};

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildBuySections(allCategories, allProducts);
  const topNames = sections.slice(0, 3).map((s) => s.category.name).join(', ');

  const title = `Buy Medical Equipment in ${city.name} — ${topNames} & More | Zimedcare`;
  const description = `Buy certified ${topNames} and more in ${city.name}. Free doorstep delivery, biomedical installation & manufacturer warranty. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/buy` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/buy`, type: 'website' },
  };
}

const WHY_BUY = [
  { icon: BadgeCheck, label: 'Certified Equipment', sub: 'OEM units, genuine parts only' },
  { icon: Truck, label: 'Free Home Delivery', sub: 'Delivered & installed at your door' },
  { icon: ShieldCheck, label: 'Manufacturer Warranty', sub: '1–3 years on all products' },
  { icon: PhoneCall, label: 'Post-Sale Support', sub: 'AMC & repair available' },
];

export default async function CityBuyPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) notFound();

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildBuySections(allCategories, allProducts);
  const totalProducts = sections.reduce((sum, s) => sum + s.products.length, 0);
  const buyFaqs = city.buyFaqs ?? [];
  const waMessage = encodeURIComponent(`Hi, I want to buy medical equipment in ${city.name}.`);
  const waUrl = `https://wa.me/917977336546?text=${waMessage}`;

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Buy Medical Equipment in ${city.name}`,
    provider: {
      '@type': 'MedicalBusiness',
      name: 'Zimedcare Medical',
      url: SITE_URL,
      telephone: city.phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: city.streetAddress,
        addressLocality: city.addressLocality,
        addressRegion: city.state,
        postalCode: city.postalCode,
        addressCountry: 'IN',
      },
    },
    areaServed: { '@type': 'City', name: city.name },
    description: `Buy certified ${sections.map((s) => s.category.name).join(', ')} in ${city.name}. Free delivery and biomedical installation. Manufacturer warranty included.`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Medical Equipment for Purchase',
      itemListElement: sections.map((s, i) => ({
        '@type': 'Offer',
        position: i + 1,
        itemOffered: { '@type': 'Service', name: `${s.category.name} for Sale in ${city.name}` },
      })),
    },
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Medical Equipment to Buy in ${city.name}`,
    url: `${SITE_URL}/location/${city.slug}/buy`,
    numberOfItems: totalProducts,
    itemListElement: sections
      .flatMap((s) =>
        s.products.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE_URL}/product/${p.slug}`,
          name: p.name,
        })),
      )
      .slice(0, 20),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Buy in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/buy` },
    ],
  };

  const faqJsonLd = buyFaqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: buyFaqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  } : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}`} className="hover:text-white">{city.name}</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">Buy</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-semibold mb-4">
                <ShoppingBag className="w-3.5 h-3.5" />
                Certified Medical Equipment · {city.name}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Buy Medical Equipment in {city.name} —{' '}
                <span className="text-teal-400">Free Delivery &amp; Warranty</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {sections.slice(0, 5).map((s) => s.category.name).join(', ')}
                {sections.length > 5 ? ` and ${sections.length - 5} more` : ''} available to buy in {city.name}.
                Free doorstep delivery, professional biomedical installation, and manufacturer warranty on every order.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_buy_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <PhoneCall className="w-4 h-4" /> Call to Order
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_buy_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Us
                </TrackedLink>
                <Link
                  href={`/location/${city.slug}/rent`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  Prefer to rent instead? <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Trust strip */}
          <div className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {WHY_BUY.map(({ icon: Icon, label, sub }) => (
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

          {/* Category-grouped product sections */}
          {sections.map((s) => (
            <section key={s.category.id} className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex items-end justify-between mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Buy {s.category.name} in {city.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {s.products.length} model{s.products.length !== 1 ? 's' : ''} · free delivery to {city.name} · manufacturer warranty
                    </p>
                  </div>
                  <Link
                    href={`/category/${s.category.slug}`}
                    className="text-xs font-bold text-teal-700 hover:underline hidden sm:block shrink-0 ml-4"
                  >
                    View all →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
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
                      <ShoppingBag className="w-3.5 h-3.5" />
                      See all {s.products.length} {s.category.name} options →
                    </Link>
                  </div>
                )}
              </div>
            </section>
          ))}

          {/* FAQs */}
          {buyFaqs.length > 0 && (
            <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-6">
                Buying Medical Equipment in {city.name} — FAQs
              </h2>
              <div className="space-y-3">
                {buyFaqs.map((faq, i) => (
                  <details key={i} className="group bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none font-semibold text-sm text-slate-900 hover:text-teal-700 transition-colors">
                      {faq.question}
                      <ChevronRight className="w-4 h-4 text-slate-400 group-open:rotate-90 transition-transform shrink-0" />
                    </summary>
                    <div className="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.answer}
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )}

          {/* CTA banner */}
          <section className="bg-slate-900 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black mb-2">
                  Need help choosing the right equipment?
                </h2>
                <p className="text-sm text-slate-300 max-w-lg">
                  Our biomedical team in {city.name} will help you select the right device for your condition, budget, and care plan.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_buy_cta', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors"
                >
                  <PhoneCall className="w-4 h-4" /> {city.phone}
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_buy_cta', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </TrackedLink>
              </div>
            </div>
          </section>

          {/* Other city services */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">
                More Services in {city.name}
              </h3>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={`/location/${city.slug}/rent`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors"
                >
                  Rent Equipment in {city.name}
                </Link>
                <Link
                  href={`/location/${city.slug}/repair`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors"
                >
                  Repair Equipment in {city.name}
                </Link>
                <Link
                  href={`/location/${city.slug}`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors"
                >
                  All Services in {city.name}
                </Link>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
