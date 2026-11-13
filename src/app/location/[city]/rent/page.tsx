import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { Sparkles, ShieldCheck, Truck, PhoneCall, RotateCcw, ChevronRight } from 'lucide-react';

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

  const title = `Rent Medical Equipment in ${city.name} | Home Delivery | Zimedcare`;
  const description = `Rent oxygen concentrators, hospital beds, CPAP/BiPAP & wheelchairs in ${city.name}. Daily, weekly & monthly plans. Free delivery & biomedical setup. Call ${city.phone}.`;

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

  const all = await productRepo.getAll();
  const products = all.filter((p) => p.status === 'published' && p.rental?.enabled);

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
    description: `Rent hospital-grade medical equipment in ${city.name} with free delivery, biomedical installation, and 24/7 support.`,
  };

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Medical Equipment for Rent in ${city.name}`,
    url: `${SITE_URL}/location/${city.slug}/rent`,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 20).map((p, i) => ({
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
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Rent in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/rent` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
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
                <Link href={`/location/${city.slug}`} className="hover:text-white">{city.name}</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">Rent</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Rent Medical Equipment in {city.name} —{' '}
                <span className="text-teal-400">Free Delivery & Setup</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Hospital-grade oxygen concentrators, beds, CPAP/BiPAP & wheelchairs for rent in {city.name}.
                Daily, weekly & monthly plans with free biomedical installation.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={`/location/${city.slug}/repair`}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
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

          {/* Products */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Equipment Available for Rent in {city.name}
                </h2>
                <p className="text-xs text-slate-500 mt-1">{products.length} products · daily, weekly & monthly plans</p>
              </div>
              <Link href="/rent" className="text-xs font-bold text-teal-700 hover:underline hidden sm:block">
                View all rental plans →
              </Link>
            </div>
            {products.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <p className="text-slate-500 font-medium">Rental catalog loading…</p>
                <Link href="/rent" className="mt-3 inline-block text-sm font-bold text-teal-600 hover:underline">
                  Browse all rental equipment
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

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
                <a
                  href={`tel:${city.phone}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors shadow-md"
                >
                  <PhoneCall className="w-4 h-4" /> Call to Rent: {city.phone}
                </a>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
