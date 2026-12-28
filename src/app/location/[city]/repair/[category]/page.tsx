import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { getCategoryRepairFaqs, getCategoryRepairInfo } from '@/data/categoryFaqs';
import { REPAIR_CITY_SLUGS } from '@/config/rental';
import { Wrench, Phone, ShieldCheck, Clock, ChevronRight, MessageCircle, MapPin } from 'lucide-react';
import TrackedLink from '@/components/ui/TrackedLink';

export const revalidate = 3600;
export const dynamicParams = false;

export async function generateStaticParams() {
  const categories = await categoryRepo.getAll();
  const activeCats = categories.filter((c) => c.isActive && c.slug);
  return REPAIR_CITY_SLUGS.flatMap((city) =>
    activeCats.map((c) => ({ city, category: c.slug }))
  );
}

interface Props {
  params: Promise<{ city: string; category: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug, category: categorySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city || !REPAIR_CITY_SLUGS.includes(citySlug as typeof REPAIR_CITY_SLUGS[number])) return {};

  const category = await categoryRepo.getBySlug(categorySlug);
  if (!category) return {};

  const title = `${category.name} Repair in ${city.name} — Doorstep Biomedical Service | Zimedcare`;
  const description = `${category.name} repair in ${city.name} at your doorstep. Certified biomedical engineers, free diagnostic, all brands covered. Same-day response for urgent cases. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/repair/${category.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/repair/${category.slug}`, type: 'website' },
  };
}

export default async function CityCategoryRepairPage({ params }: Props) {
  const { city: citySlug, category: categorySlug } = await params;

  const city = getCityBySlug(citySlug);
  if (!city || !REPAIR_CITY_SLUGS.includes(citySlug as typeof REPAIR_CITY_SLUGS[number])) notFound();

  const [category, allProducts] = await Promise.all([
    categoryRepo.getBySlug(categorySlug),
    productRepo.getAll(),
  ]);
  if (!category) notFound();

  const categoryProducts = allProducts.filter(
    (p) => p.status === 'published' && p.categoryId === category.id
  );
  const brands = [...new Set(categoryProducts.map((p) => p.brand).filter(Boolean))] as string[];
  const rentableProducts = categoryProducts.filter((p) => p.rental?.enabled);

  const repairInfo = getCategoryRepairInfo(categorySlug);
  const faqs = getCategoryRepairFaqs(categorySlug, city.name);

  const waMessage = encodeURIComponent(`Hi, I need ${category.name} repair in ${city.name}.`);
  const waUrl = `https://wa.me/917977336546?text=${waMessage}`;

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `${category.name} Repair in ${city.name}`,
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
    description: `Doorstep ${category.name} repair in ${city.name} by certified biomedical engineers. All brands covered. Free diagnostic. Same-day response available.`,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Repair in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/repair` },
      { '@type': 'ListItem', position: 5, name: `${category.name} Repair`, item: `${SITE_URL}/location/${city.slug}/repair/${category.slug}` },
    ],
  };

  const faqJsonLd = faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  } : null;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-teal-900 to-slate-900 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}`} className="hover:text-white">{city.name}</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}/repair`} className="hover:text-white">Repair</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">{category.name}</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-4">
                <Wrench className="w-3.5 h-3.5" />
                Certified Biomedical Engineers · {city.name}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                {category.name} Repair in {city.name} —{' '}
                <span className="text-teal-400">At Your Doorstep</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Our certified biomedical engineers visit your home in {city.name} to diagnose and repair your {category.name}.
                Free diagnostic · transparent pricing · all brands covered · 90-day service warranty.
              </p>
              {brands.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {brands.map((b) => (
                    <span key={b} className="px-2.5 py-1 rounded-md bg-white/10 text-xs font-semibold text-slate-200 border border-white/10">
                      {b}
                    </span>
                  ))}
                </div>
              )}
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/repair"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors shadow-lg"
                >
                  <Wrench className="w-4 h-4" /> Book {category.name} Repair
                </Link>
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_repair_category_hero', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/20 transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_repair_category_hero', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </TrackedLink>
              </div>
            </div>
          </section>

          {/* Trust strip */}
          <div className="bg-white border-b border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { icon: Wrench, label: 'Free Diagnostic', sub: 'No charge for assessment' },
                  { icon: ShieldCheck, label: 'All Brands Covered', sub: 'No model exclusions' },
                  { icon: Clock, label: 'Same-Day Response', sub: 'Emergency visits available' },
                  { icon: ShieldCheck, label: '90-Day Warranty', sub: 'On all repair work' },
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

          {/* Common Faults */}
          {repairInfo.faults.length > 0 && (
            <section className="bg-white border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 mb-2">
                  Common {category.name} Faults We Repair in {city.name}
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  Our biomedical engineers are experienced with all these faults and more.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {repairInfo.faults.map((fault) => (
                    <div key={fault} className="flex items-start gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="w-5 h-5 rounded-full bg-teal-100 flex items-center justify-center shrink-0 mt-0.5">
                        <Wrench className="w-3 h-3 text-teal-700" />
                      </div>
                      <span className="text-sm text-slate-700 font-medium">{fault}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-xs text-slate-500">
                  Don&apos;t see your fault listed? Call us — our engineers have seen it all.
                </p>
              </div>
            </section>
          )}

          {/* Repair process */}
          <section className="border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-8 text-center">
                How {category.name} Repair Works in {city.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { step: '1', title: 'Book Online or Call', desc: 'Fill the repair form or call us. We confirm your slot within 30 minutes.' },
                  { step: '2', title: 'Engineer Visits Your Home', desc: `Our biomedical engineer visits you in ${city.name}. No need to transport equipment.` },
                  { step: '3', title: 'Free Diagnostic & Quote', desc: 'We diagnose the fault and give you a transparent, no-obligation quote.' },
                  { step: '4', title: 'Repair with 90-Day Warranty', desc: 'Once approved, we repair on-site or take the unit if parts are needed. Completed within 24–48 hours.' },
                ].map((s) => (
                  <div key={s.step} className="text-center">
                    <div className="w-10 h-10 rounded-full bg-teal-600 text-white font-black text-sm flex items-center justify-center mx-auto mb-3">
                      {s.step}
                    </div>
                    <div className="font-bold text-sm text-slate-900 mb-1">{s.title}</div>
                    <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
              <div className="mt-8 text-center">
                <Link
                  href="/repair"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors shadow-md"
                >
                  <Wrench className="w-4 h-4" /> Book {category.name} Repair in {city.name}
                </Link>
              </div>
            </div>
          </section>

          {/* Cross-sell: Rent while repair is in progress */}
          {repairInfo.crossSellHint === 'rent' && rentableProducts.length > 0 && (
            <section className="bg-teal-900 text-white border-t border-teal-800">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <h2 className="text-lg sm:text-xl font-black mb-2">
                  Need a {category.name} While Yours Is Being Repaired?
                </h2>
                <p className="text-sm text-teal-200 max-w-2xl mb-5">
                  Don&apos;t let a repair delay interrupt your care. Rent a {category.name} from us in {city.name}
                  with same-day delivery — available from ₹{rentableProducts[0]?.rental?.daily ?? 999}/day.
                </p>
                <Link
                  href={`/location/${city.slug}/rent/${categorySlug}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-bold transition-colors"
                >
                  Rent a {category.name} in {city.name} <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </section>
          )}

          {/* Products in this category */}
          {categoryProducts.length > 0 && (
            <section className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <h2 className="text-xl font-black text-slate-900 mb-1">
                  {category.name} Models We Service in {city.name}
                </h2>
                <p className="text-sm text-slate-500 mb-6">
                  We repair all these models and more — plus any brand not listed below.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {categoryProducts.slice(0, 4).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {categoryProducts.length > 4 && (
                  <div className="mt-4 text-center">
                    <Link
                      href={`/category/${categorySlug}`}
                      className="text-xs font-bold text-teal-700 hover:underline"
                    >
                      See all {categoryProducts.length} {category.name} models →
                    </Link>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* FAQs */}
          {faqs.length > 0 && (
            <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-6">
                {category.name} Repair FAQs — {city.name}
              </h2>
              <div className="space-y-3">
                {faqs.map((faq, i) => (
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

          {/* Address / CTA */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="bg-slate-900 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider">
                  <MapPin className="w-4 h-4" />
                  Service Center — {city.name}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{city.address}</p>
                <div className="flex items-center gap-2 text-sm text-slate-200">
                  <Clock className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>Mon–Sat, 9 AM – 9 PM · 24/7 emergency line</span>
                </div>
              </div>
              <div className="flex flex-col gap-3 shrink-0">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_repair_category_cta', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_repair_category_cta', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </TrackedLink>
                <Link
                  href="/repair"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-600 hover:border-slate-400 text-slate-200 text-sm font-bold transition-colors"
                >
                  Book Online
                </Link>
              </div>
            </div>
          </section>

          {/* More services nav */}
          <section className="border-t border-slate-100 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-4">
                More Services in {city.name}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href={`/location/${city.slug}/repair`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 transition-colors">
                  All Repair Services
                </Link>
                <Link href={`/location/${city.slug}/rent`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 transition-colors">
                  Equipment Rental
                </Link>
                <Link href={`/location/${city.slug}/buy`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 transition-colors">
                  Buy Equipment
                </Link>
                <Link href={`/location/${city.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold text-slate-700 transition-colors">
                  {city.name} Overview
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
