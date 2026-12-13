import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { MapPin, Phone, Wrench, Sparkles, ShoppingBag, Clock, ChevronRight, MessageCircle } from 'lucide-react';
import TrackedLink from '@/components/ui/TrackedLink';
import type { Category, Product } from '@/types';

interface CategoryGroup {
  category: Category;
  products: Product[];
}

function buildCategoryGroups(categories: Category[], products: Product[]): CategoryGroup[] {
  const published = products.filter((p) => p.status === 'published');
  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((cat) => ({
      category: cat,
      products: published.filter((p) => p.categoryId === cat.id),
    }))
    .filter((g) => g.products.length > 0);
}

export const revalidate = 3600;

export async function generateStaticParams() {
  return CITIES.map((c) => ({ city: c.slug }));
}

interface Props {
  params: Promise<{ city: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) return {};

  const title = `Medical Equipment in ${city.name} — Rent from ₹2,499/mo | Buy & Repair | Zimedcare`;
  const description = `Rent, buy or repair medical equipment in ${city.name}. Oxygen concentrators, hospital beds, CPAP/BiPAP & wheelchairs from ₹2,499/mo. 2-hour delivery. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}`, type: 'website' },
  };
}

export default async function CityPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) notFound();

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const categoryGroups = buildCategoryGroups(allCategories, allProducts);

  const localBusinessJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    name: `Zimedcare Medical — ${city.name}`,
    image: `${SITE_URL}/logo.png`,
    '@id': `${SITE_URL}/location/${city.slug}`,
    url: `${SITE_URL}/location/${city.slug}`,
    telephone: city.phone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: city.streetAddress,
      addressLocality: city.addressLocality,
      addressRegion: city.state,
      postalCode: city.postalCode,
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: city.geo.lat,
      longitude: city.geo.lng,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '21:00',
    },
    areaServed: { '@type': 'City', name: city.name },
    priceRange: '₹₹',
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Medical Equipment Services',
      itemListElement: [
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Medical Equipment Rental in ${city.name}` } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Medical Equipment Repair in ${city.name}` } },
        { '@type': 'Offer', itemOffered: { '@type': 'Service', name: `Medical Equipment Buy in ${city.name}` } },
      ],
    },
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: city.faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
    ],
  };

  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(city.address)}`;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href="/location" className="hover:text-white">Locations</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">{city.name}</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-4">
                <MapPin className="w-3.5 h-3.5" />
                {city.badge} · {city.area}, {city.state}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Medical Equipment in {city.name} —{' '}
                <span className="text-teal-400">Rent, Buy & Repair</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP machines, wheelchairs &
                patient monitors to your doorstep in {city.name}. Free biomedical installation, 2-hour express
                delivery, and 24/7 support.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/location/${city.slug}/rent`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Sparkles className="w-4 h-4" /> Rent Equipment in {city.name}
                </Link>
                <Link
                  href={`/location/${city.slug}/repair`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  <Wrench className="w-4 h-4" /> Book Repair in {city.name}
                </Link>
                <TrackedLink
                  href={`https://wa.me/917977336546?text=${encodeURIComponent(`Hi, I need medical equipment in ${city.name}.`)}`}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Us
                </TrackedLink>
              </div>
            </div>
          </section>

          {/* Services */}
          <section className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <h2 className="text-lg font-black text-slate-900 mb-6">Our Services in {city.name}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link
                  href={`/location/${city.slug}/repair`}
                  className="group flex flex-col p-5 rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-lg transition-[border-color,box-shadow] bg-white"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center mb-3">
                    <Wrench className="w-5 h-5 text-teal-700" />
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Repair & Service
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Doorstep repair for all medical equipment brands. From ₹499 inspection.
                  </p>
                  <span className="mt-3 text-xs font-bold text-teal-700 flex items-center gap-1">
                    Book repair <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </Link>

                <Link
                  href={`/location/${city.slug}/rent`}
                  className="group flex flex-col p-5 rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-lg transition-[border-color,box-shadow] bg-white"
                >
                  <div className="w-10 h-10 rounded-xl bg-sky-50 flex items-center justify-center mb-3">
                    <Sparkles className="w-5 h-5 text-sky-700" />
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Rent Equipment
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Daily, weekly & monthly rental plans. Free delivery & setup in {city.name}.
                  </p>
                  <span className="mt-3 text-xs font-bold text-teal-700 flex items-center gap-1">
                    View rental plans <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </Link>

                <Link
                  href={`/location/${city.slug}/buy`}
                  className="group flex flex-col p-5 rounded-2xl border border-slate-200 hover:border-teal-500/50 hover:shadow-lg transition-[border-color,box-shadow] bg-white"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center mb-3">
                    <ShoppingBag className="w-5 h-5 text-amber-700" />
                  </div>
                  <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                    Buy Equipment
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Purchase certified medical equipment with free delivery to {city.name}.
                  </p>
                  <span className="mt-3 text-xs font-bold text-teal-700 flex items-center gap-1">
                    Shop now <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              </div>
            </div>
          </section>

          {/* Category-grouped sections targeting buy + rent keywords */}
          {categoryGroups.map((g) => (
            <section key={g.category.id} className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex items-end justify-between mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Buy or Rent {g.category.name} in {city.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {g.products.length} model{g.products.length !== 1 ? 's' : ''} · free delivery to {city.name}
                    </p>
                  </div>
                  <Link
                    href={`/category/${g.category.slug}`}
                    className="text-xs font-bold text-teal-700 hover:underline hidden sm:block shrink-0 ml-4"
                  >
                    View all →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {g.products.slice(0, 4).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {g.products.length > 4 && (
                  <div className="mt-4">
                    <Link
                      href={`/category/${g.category.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
                    >
                      See all {g.products.length} {g.category.name} options →
                    </Link>
                  </div>
                )}
              </div>
            </section>
          ))}

          {/* Address + Coverage */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Address card */}
                <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-4">
                  <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
                    <MapPin className="w-4 h-4" />
                    {city.badge} — {city.name}
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">{city.address}</p>
                  <div className="flex items-center gap-2 text-sm text-slate-200">
                    <Phone className="w-4 h-4 text-teal-400 shrink-0" />
                    <TrackedLink href={`tel:${city.phone}`} event="phone_click" params={{ source: 'city_address_card', city: city.slug }} className="hover:text-teal-400 transition-colors font-semibold">
                      {city.phone}
                    </TrackedLink>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Clock className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                    Mon–Sat, 9 AM – 9 PM · 24/7 emergency line
                  </div>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-colors mt-2"
                  >
                    <MapPin className="w-3.5 h-3.5" /> Get Directions
                  </a>
                </div>

                {/* Coverage areas */}
                <div className="space-y-4">
                  <h3 className="text-base font-black text-slate-900">
                    Areas we cover in {city.name}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {city.coverageAreas.map((area) => (
                      <span
                        key={area}
                        className="px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-xs font-semibold"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Don&apos;t see your area? Call us at {city.phone} — we service most pin codes in and around {city.name}.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <span className="text-xs font-semibold text-slate-700">Popular equipment:</span>
                    {city.popularEquipment.map((eq) => (
                      <span key={eq} className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                        {eq}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="text-xl font-black text-slate-900 mb-6">
              Medical Equipment FAQs — {city.name}
            </h2>
            <div className="space-y-3">
              {city.faqs.map((faq, i) => (
                <details
                  key={i}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden"
                >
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

          {/* Other cities */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">
                Other Zimedcare Locations
              </h3>
              <div className="flex flex-wrap gap-3">
                {CITIES.filter((c) => c.slug !== city.slug).map((c) => (
                  <Link
                    key={c.slug}
                    href={`/location/${c.slug}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-teal-600" />
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
