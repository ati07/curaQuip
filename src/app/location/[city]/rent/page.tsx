import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { Sparkles, ShieldCheck, Truck, PhoneCall, RotateCcw, ChevronRight, MessageCircle } from 'lucide-react';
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

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) return {};

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildRentSections(allCategories, allProducts);
  const topNames = sections.slice(0, 4).map((s) => s.category.name).join(', ');

  const title = `Rent Medical Equipment in ${city.name} — From ₹2,499/mo | Zimedcare`;
  const description = `${topNames || 'Oxygen concentrators, hospital beds, CPAP/BiPAP'} on rent in ${city.name} from ₹2,499/mo. Same-day delivery, 7-stage sterilization, no long-term lock-in. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/rent` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/rent`, type: 'website' },
  };
}

const HOW_IT_WORKS = [
  { step: '1', title: 'Choose equipment & plan', desc: 'Pick daily, weekly, or monthly. No long-term lock-in.' },
  { step: '2', title: 'Free doorstep delivery', desc: 'Our van delivers, assembles, and demos the equipment at your home.' },
  { step: '3', title: '24/7 support included', desc: 'On-call biomedical engineer for the entire rental period.' },
  { step: '4', title: 'Return when done', desc: 'We collect, sterilize, and process your deposit refund promptly.' },
];

export default async function CityRentPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) notFound();

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildRentSections(allCategories, allProducts);
  const totalProducts = sections.reduce((sum, s) => sum + s.products.length, 0);
  const rentFaqs = city.rentFaqs ?? [];
  const waMessage = encodeURIComponent(`Hi, I want to rent medical equipment in ${city.name}.`);
  const waUrl = `https://wa.me/917977336546?text=${waMessage}`;

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Medical Equipment Rental in ${city.name}`,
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
    description: `${sections.map((s) => s.category.name).join(', ')} on rent in ${city.name}. Free delivery, biomedical setup, 24/7 support.`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Equipment Rental Plans',
      itemListElement: sections.map((s, i) => ({
        '@type': 'Offer',
        position: i + 1,
        itemOffered: { '@type': 'Service', name: `${s.category.name} on Rent in ${city.name}` },
      })),
    },
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Medical Equipment for Rent in ${city.name}`,
    url: `${SITE_URL}/location/${city.slug}/rent`,
    numberOfItems: totalProducts,
    itemListElement: sections.flatMap((s) =>
      s.products.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: `${SITE_URL}/product/${p.slug}`,
        name: p.name,
      }))
    ).slice(0, 20),
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Rent in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/rent` },
    ],
  };

  const faqJsonLd = rentFaqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: rentFaqs.map((f) => ({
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
                <span className="text-slate-200 font-semibold">Rent</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Rent {city.popularEquipment.slice(0, 2).join(' & ')} &amp; More in {city.name} —{' '}
                <span className="text-teal-400">From ₹999/mo</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {sections.slice(0, 5).map((s) => s.category.name).join(', ')}
                {sections.length > 5 ? ` and ${sections.length - 5} more` : ''} on rent in {city.name}.
                Same-day delivery, 7-stage sterilization, no long-term lock-in.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <PhoneCall className="w-4 h-4" /> Call to Rent
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_rent_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Us
                </TrackedLink>
                <Link
                  href={`/location/${city.slug}/repair`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  Need repair instead? <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* Trust strip */}
          <div className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: Truck, label: 'Free Delivery', sub: `Same-day in ${city.name}` },
                  { icon: ShieldCheck, label: '7-Stage Sterilization', sub: 'Hospital-grade hygiene' },
                  { icon: PhoneCall, label: '24/7 Support', sub: 'On-call biomedical team' },
                  { icon: RotateCcw, label: 'Easy Returns', sub: 'Deposit refund on pickup' },
                ].map(({ icon: Icon, label, sub }) => (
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
          {sections.map((s) => (
            <section key={s.category.id} className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex items-end justify-between mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {s.category.name} on Rent in {city.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {s.products.length} model{s.products.length !== 1 ? 's' : ''} · daily, weekly &amp; monthly plans · free delivery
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
                  <div className="mt-4 text-center">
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
          ))}

          {/* Coverage Areas */}
          {city.coverageAreas.length > 0 && (
            <section className="bg-white border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <h2 className="text-lg font-black text-slate-900 mb-1">
                  Medical Equipment Rental Delivery Across {city.name}
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  We deliver, install, and service rental equipment in all major {city.name} localities.
                </p>
                <div className="flex flex-wrap gap-2">
                  {city.coverageAreas.map((area) => (
                    <span key={area} className="px-3 py-1.5 rounded-full text-xs font-semibold bg-teal-50 border border-teal-100 text-teal-800">
                      {area}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* FAQs */}
          {rentFaqs.length > 0 && (
            <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-6">
                Medical Equipment Rental FAQs — {city.name}
              </h2>
              <div className="space-y-3">
                {rentFaqs.map((faq, i) => (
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

          {/* How it works */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-8 text-center">
                How Renting Works in {city.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {HOW_IT_WORKS.map((s) => (
                  <div key={s.step} className="text-center">
                    <div className="w-10 h-10 rounded-full bg-teal-600 text-white font-black text-sm flex items-center justify-center mx-auto mb-3">
                      {s.step}
                    </div>
                    <div className="font-bold text-sm text-slate-900 mb-1">{s.title}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-10 text-center">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_cta', city: city.slug }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors shadow-md"
                >
                  <PhoneCall className="w-4 h-4" /> Call to Rent: {city.phone}
                </TrackedLink>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
