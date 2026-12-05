import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { Wrench, MapPin, Phone, Clock, ShieldCheck, ChevronRight, MessageCircle } from 'lucide-react';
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

interface EquipmentSection {
  category: Category;
  brands: string[];
}

function buildEquipmentSections(categories: Category[], products: Product[]): EquipmentSection[] {
  const published = products.filter((p) => p.status === 'published');
  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((cat) => {
      const catProducts = published.filter((p) => p.categoryId === cat.id);
      const brands = [...new Set(catProducts.map((p) => p.brand).filter(Boolean))];
      return { category: cat, brands };
    })
    .filter((s) => s.brands.length > 0);
}

function repairDescription(categoryName: string, city: string, brands: string[]): string {
  const topBrands = brands.slice(0, 4).join(', ');
  const extra = brands.length > 4 ? ` and ${brands.length - 4} more brands` : '';
  const isOxygen = categoryName.toLowerCase().includes('oxygen');

  if (isOxygen) {
    return `Our certified biomedical engineers repair stationary and portable ${categoryName} in ${city}. Portable Oxygen Concentrator Repair & Services in ${city} are available on priority with same-day response for critical patients. We service ${topBrands}${extra} and handle compressor failure, sieve bed replacement, flow sensor faults, alarm errors, and PCB issues. All repairs come with a service warranty.`;
  }

  return `Our certified biomedical engineers repair ${categoryName} in ${city}. We service ${topBrands}${extra} and handle all common faults — component replacement, calibration, electrical diagnosis, and performance testing. Doorstep repair available with same-day response for critical equipment.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) return {};

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildEquipmentSections(allCategories, allProducts);
  const topNames = sections.slice(0, 4).map((s) => s.category.name).join(', ');

  const title = `Medical Equipment Repair in ${city.name} — ${sections.slice(0, 2).map((s) => s.category.name).join(', ')} & More | Zimedcare`;
  const description = `Medical equipment repair in ${city.name} — ${topNames} and more. Portable oxygen concentrator repair & services, doorstep visits by certified biomedical engineers. Oxygen concentrator repair & machine rentals in ${city.name}. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/repair` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/repair`, type: 'website' },
  };
}

export default async function CityRepairPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) notFound();

  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildEquipmentSections(allCategories, allProducts);
  const hasOxygen = sections.some((s) => s.category.name.toLowerCase().includes('oxygen'));

  const repairFaqs = city.repairFaqs ?? [];
  const waMessage = encodeURIComponent(`Hi, I need medical equipment repair in ${city.name}.`);
  const waUrl = `https://wa.me/917977336546?text=${waMessage}`;

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `Medical Equipment Repair in ${city.name}`,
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
    description: `Doorstep repair for ${sections.map((s) => s.category.name).join(', ')} in ${city.name}. Certified biomedical engineers. Oxygen concentrator repair & machine rentals available.`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Repair Services',
      itemListElement: sections.map((s, i) => ({
        '@type': 'Offer',
        position: i + 1,
        itemOffered: { '@type': 'Service', name: `${s.category.name} Repair in ${city.name}` },
      })),
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Repair in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/repair` },
    ],
  };

  const faqJsonLd = repairFaqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: repairFaqs.map((f) => ({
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
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}`} className="hover:text-white">{city.name}</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">Repair</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-4">
                <Wrench className="w-3.5 h-3.5" />
                Certified Biomedical Engineers · {city.name}
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Medical Equipment Repair in {city.name} —{' '}
                <span className="text-teal-400">At Your Doorstep</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Our certified biomedical engineers visit your home in {city.name} to repair{' '}
                {sections.slice(0, 5).map((s) => s.category.name).join(', ')}
                {sections.length > 5 ? `, and ${sections.length - 5} more equipment types` : ''}.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/repair"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors shadow-lg"
                >
                  <Wrench className="w-4 h-4" /> Book Repair in {city.name}
                </Link>
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_repair_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/20 transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_repair_hero', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-sm font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Us
                </TrackedLink>
              </div>
            </div>
          </section>

          {/* Dynamic equipment repair sections */}
          {sections.length > 0 && (
            <section className="bg-white border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {sections.map((s) => {
                    const isOxygen = s.category.name.toLowerCase().includes('oxygen');
                    return (
                      <div
                        key={s.category.id}
                        className="rounded-2xl border border-slate-100 bg-slate-50 p-6 flex flex-col"
                      >
                        <h2 className="text-lg sm:text-xl font-black text-slate-900 mb-2">
                          {s.category.name} Repair in {city.name}
                        </h2>
                        <p className="text-sm text-slate-600 leading-relaxed mb-4 flex-1">
                          {repairDescription(s.category.name, city.name, s.brands)}
                        </p>
                        {s.brands.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mb-4">
                            {s.brands.map((brand) => (
                              <span
                                key={brand}
                                className="px-2 py-1 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-600"
                              >
                                {brand}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          <Link
                            href="/repair"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold transition-colors"
                          >
                            <Wrench className="w-3.5 h-3.5" /> Book Repair
                          </Link>
                          {isOxygen && (
                            <Link
                              href={`/location/${city.slug}/rent`}
                              className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline underline-offset-2"
                            >
                              Need a concentrator while yours is repaired? Rent in {city.name} →
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* Cross-sell: O2 Repair + Rentals (only shown when oxygen category exists) */}
          {hasOxygen && (
            <section className="bg-teal-900 text-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <h2 className="text-xl sm:text-2xl font-black mb-3">
                  Oxygen Concentrator Repair &amp; Machine Rentals in {city.name}
                </h2>
                <p className="text-sm text-teal-200 max-w-2xl mb-6">
                  While your concentrator is under repair, we can arrange a rental unit so your care is never
                  interrupted. Rent a 5L or 10L oxygen concentrator in {city.name} from ₹999/month with
                  same-day delivery.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/repair"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-bold transition-colors"
                  >
                    <Wrench className="w-4 h-4" /> Book Repair
                  </Link>
                  <Link
                    href={`/location/${city.slug}/rent`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/20 transition-colors"
                  >
                    Rent a Concentrator in {city.name}
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Trust signals */}
          <section className="bg-slate-50 border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Doorstep Service', sub: 'We come to you' },
                  { label: '24-hr Response', sub: 'Emergency same-day' },
                  { label: 'Certified Engineers', sub: 'Biomedical trained' },
                  { label: 'All Brands Covered', sub: 'No model exclusions' },
                ].map((t) => (
                  <div key={t.label} className="flex items-start gap-3 p-4 rounded-xl bg-white border border-slate-100">
                    <ShieldCheck className="w-5 h-5 text-teal-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{t.label}</p>
                      <p className="text-xs text-slate-500">{t.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* FAQs */}
          {repairFaqs.length > 0 && (
            <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-6">
                Medical Equipment Repair FAQs — {city.name}
              </h2>
              <div className="space-y-3">
                {repairFaqs.map((faq, i) => (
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

          {/* Address */}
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
                  params={{ source: 'city_repair_address', city: city.slug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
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
        </main>

        <Footer />
      </div>
    </>
  );
}
