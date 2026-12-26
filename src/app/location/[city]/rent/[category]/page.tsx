import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { getCategoryRentFaqs } from '@/data/categoryFaqs';
import { RENTAL_CITY_SLUGS, RENTAL_CATEGORY_SLUGS } from '@/config/rental';
import { Truck, Phone, ShieldCheck, RotateCcw, ChevronRight, MessageCircle, Sparkles, Wrench, MapPin } from 'lucide-react';
import TrackedLink from '@/components/ui/TrackedLink';

export const revalidate = 3600;
// Only the exact city×category combinations in rental.ts are served.
// Next.js returns 404 automatically for anything else — no runtime guard needed.
export const dynamicParams = false;

export async function generateStaticParams() {
  return RENTAL_CITY_SLUGS.flatMap((city) =>
    RENTAL_CATEGORY_SLUGS.map((category) => ({ city, category }))
  );
}

interface Props {
  params: Promise<{ city: string; category: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { city: citySlug, category: categorySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (
    !city ||
    !RENTAL_CITY_SLUGS.includes(citySlug as typeof RENTAL_CITY_SLUGS[number]) ||
    !RENTAL_CATEGORY_SLUGS.includes(categorySlug as typeof RENTAL_CATEGORY_SLUGS[number])
  ) {
    return {};
  }

  const [category, allProducts] = await Promise.all([
    categoryRepo.getBySlug(categorySlug),
    productRepo.getAll(),
  ]);
  if (!category) return {};

  const rentable = allProducts.filter(
    (p) => p.status === 'published' && p.categoryId === category.id && p.rental?.enabled && p.rental?.monthly
  );
  const minPrice = rentable.length > 0
    ? Math.min(...rentable.map((p) => p.rental!.monthly!))
    : null;
  const priceHint = minPrice ? ` from ₹${minPrice.toLocaleString('en-IN')}/mo` : '';

  const title = `${category.name} on Rent in ${city.name}${priceHint} — Free Delivery & Setup | Zimedcare`;
  const description = `${category.name} on rent in ${city.name}${minPrice ? ` from ₹${minPrice.toLocaleString('en-IN')}/month` : ''}. Free doorstep delivery & biomedical installation. Daily, weekly & monthly plans. 24/7 support. Call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/rent/${category.slug}` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/rent/${category.slug}`, type: 'website' },
  };
}

export default async function CityCategoryRentPage({ params }: Props) {
  const { city: citySlug, category: categorySlug } = await params;

  const city = getCityBySlug(citySlug);
  if (
    !city ||
    !RENTAL_CITY_SLUGS.includes(citySlug as typeof RENTAL_CITY_SLUGS[number]) ||
    !RENTAL_CATEGORY_SLUGS.includes(categorySlug as typeof RENTAL_CATEGORY_SLUGS[number])
  ) {
    notFound();
  }

  const [category, allProducts] = await Promise.all([
    categoryRepo.getBySlug(categorySlug),
    productRepo.getAll(),
  ]);
  if (!category) notFound();

  const rentableProducts = allProducts.filter(
    (p) => p.status === 'published' && p.categoryId === category.id && p.rental?.enabled
  );

  const minPrice = rentableProducts
    .filter((p) => p.rental?.monthly)
    .reduce((min, p) => Math.min(min, p.rental!.monthly!), Infinity);
  const minPriceDisplay = isFinite(minPrice) ? `₹${minPrice.toLocaleString('en-IN')}/month` : null;

  const minDeposit = rentableProducts
    .filter((p) => p.rental?.securityDeposit)
    .reduce<number | null>((min, p) => {
      const d = p.rental!.securityDeposit!;
      return min === null ? d : Math.min(min, d);
    }, null);

  const faqs = getCategoryRentFaqs(categorySlug, city.name, {
    monthly: isFinite(minPrice) ? minPrice : undefined,
    deposit: minDeposit ?? undefined,
  });

  const waMessage = encodeURIComponent(`Hi, I want to rent ${category.name} in ${city.name}.`);
  const waUrl = `https://wa.me/917977336546?text=${waMessage}`;

  // Other cities that also serve this category — for cross-links
  const otherRentalCities = CITIES.filter(
    (c) => c.slug !== citySlug && RENTAL_CITY_SLUGS.includes(c.slug as typeof RENTAL_CITY_SLUGS[number])
  );

  const rentalReturnPolicy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'IN',
    returnPolicyCategory: 'https://schema.org/MerchantReturnUnlimitedWindow',
    returnFees: 'https://schema.org/FreeReturn',
  };
  const freeShipping = {
    '@type': 'OfferShippingDetails',
    shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
      transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
    },
  };

  const serviceJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: `${category.name} Rental in ${city.name}`,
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
      areaServed: { '@type': 'City', name: city.name },
    },
    areaServed: { '@type': 'City', name: city.name },
    description: `${category.name} on rent in ${city.name}. Daily, weekly and monthly plans with free doorstep delivery, biomedical setup, and 24/7 support.`,
    ...(isFinite(minPrice) ? {
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: minPrice,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: minPrice,
          priceCurrency: 'INR',
          unitText: 'per month',
        },
        availability: 'https://schema.org/InStock',
      },
    } : {}),
    hasOfferCatalog: rentableProducts.length > 0 ? {
      '@type': 'OfferCatalog',
      name: `${category.name} Rental Plans`,
      itemListElement: rentableProducts.slice(0, 10).map((p, i) => ({
        '@type': 'Offer',
        position: i + 1,
        itemOffered: {
          '@type': 'Product',
          name: p.name,
          url: `${SITE_URL}/product/${p.slug}`,
          ...(p.images?.[0]?.url ? { image: p.images[0].url } : {}),
          ...(p.shortDescription || p.description ? { description: p.shortDescription || p.description } : {}),
          ...(p.brand ? { brand: { '@type': 'Brand', name: p.brand } } : {}),
          offers: {
            '@type': 'Offer',
            url: `${SITE_URL}/product/${p.slug}`,
            priceCurrency: 'INR',
            ...(p.rental?.monthly ? { price: p.rental.monthly } : {}),
            availability: 'https://schema.org/InStock',
            seller: { '@type': 'Organization', name: 'Zimedcare Medical' },
            hasMerchantReturnPolicy: rentalReturnPolicy,
            shippingDetails: freeShipping,
          },
        },
        priceSpecification: p.rental?.monthly ? {
          '@type': 'UnitPriceSpecification',
          price: p.rental.monthly,
          priceCurrency: 'INR',
          unitText: 'per month',
        } : undefined,
      })),
    } : undefined,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/location/${city.slug}` },
      { '@type': 'ListItem', position: 4, name: `Rent in ${city.name}`, item: `${SITE_URL}/location/${city.slug}/rent` },
      { '@type': 'ListItem', position: 5, name: `${category.name} Rental`, item: `${SITE_URL}/location/${city.slug}/rent/${category.slug}` },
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
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}`} className="hover:text-white">{city.name}</Link>
                <span>/</span>
                <Link href={`/location/${city.slug}/rent`} className="hover:text-white">Rent</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">{category.name}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                {category.name} on Rent in {city.name} —{' '}
                <span className="text-teal-400">Free Delivery &amp; Setup</span>
              </h1>
              {minPriceDisplay && (
                <p className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> From {minPriceDisplay}
                  {minDeposit
                    ? ` · ₹${minDeposit.toLocaleString('en-IN')} refundable deposit`
                    : ' · deposit refundable on return'}
                </p>
              )}
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {city.rentIntro ?? (rentableProducts.length > 0
                  ? `${rentableProducts.length} model${rentableProducts.length !== 1 ? 's' : ''} available for daily, weekly and monthly rental in ${city.name}. Free doorstep delivery, biomedical installation, and 24/7 support included.`
                  : `${category.name} available for daily, weekly and monthly rental in ${city.name}. Free doorstep delivery, biomedical installation, and 24/7 support included.`)}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_category_hero', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Phone className="w-4 h-4" /> Call to Rent
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_rent_category_hero', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white text-xs font-bold transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp Us
                </TrackedLink>
                <Link
                  href={`/location/${city.slug}/repair/${categorySlug}`}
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
                  { icon: Truck, label: 'Free Delivery', sub: city.rentDeliveryTime ?? `Same-day in ${city.name}` },
                  { icon: ShieldCheck, label: '7-Stage Sterilization', sub: 'Hospital-grade hygiene' },
                  { icon: Phone, label: '24/7 Support', sub: 'On-call biomedical team' },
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

          {/* Product grid */}
          {rentableProducts.length > 0 ? (
            <section className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex items-end justify-between mb-5">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {category.name} Models Available on Rent in {city.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      {rentableProducts.length} model{rentableProducts.length !== 1 ? 's' : ''} · daily, weekly &amp; monthly plans · free delivery
                    </p>
                  </div>
                  <Link
                    href={`/category/${categorySlug}`}
                    className="text-xs font-bold text-teal-700 hover:underline hidden sm:block shrink-0 ml-4"
                  >
                    View all →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {rentableProducts.slice(0, 8).map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>
                {rentableProducts.length > 8 && (
                  <div className="mt-4 text-center">
                    <Link
                      href={`/category/${categorySlug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      See all {rentableProducts.length} {category.name} rental options →
                    </Link>
                  </div>
                )}
              </div>
            </section>
          ) : (
            <section className="border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 text-center">
                <p className="text-slate-500 text-sm mb-4">
                  Contact us to check current {category.name} rental availability in {city.name}.
                </p>
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_category_no_stock', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors"
                >
                  <Phone className="w-4 h-4" /> Call {city.phone}
                </TrackedLink>
              </div>
            </section>
          )}

          {/* Coverage areas */}
          {city.coverageAreas.length > 0 && (
            <section className="bg-white border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="flex items-start gap-3 mb-4">
                  <MapPin className="w-5 h-5 text-teal-600 mt-0.5 shrink-0" />
                  <div>
                    <h2 className="text-lg font-black text-slate-900">
                      {category.name} Rental Delivery Across {city.name}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      We deliver, install, and collect from all major {city.name} localities.
                    </p>
                  </div>
                </div>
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

          {/* How it works */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-8 text-center">
                How {category.name} Rental Works in {city.name}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { step: '1', title: 'Choose & Book', desc: 'Pick daily, weekly, or monthly. No long-term lock-in.' },
                  { step: '2', title: 'Free Doorstep Delivery', desc: `Our van delivers, assembles, and demos the equipment at your home in ${city.name}.` },
                  { step: '3', title: '24/7 Support Included', desc: 'On-call biomedical engineer for the entire rental period.' },
                  { step: '4', title: 'Return When Done', desc: 'We collect, sterilise, and process your deposit refund promptly.' },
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
              <div className="mt-10 text-center">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_category_how_it_works', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-sm transition-colors shadow-md"
                >
                  <Phone className="w-4 h-4" /> Call to Rent: {city.phone}
                </TrackedLink>
              </div>
            </div>
          </section>

          {/* FAQs */}
          {faqs.length > 0 && (
            <section className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-xl font-black text-slate-900 mb-6">
                {category.name} Rental FAQs — {city.name}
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

          {/* Rent same equipment in other cities */}
          {otherRentalCities.length > 0 && (
            <section className="bg-slate-50 border-t border-slate-100">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <h2 className="text-base font-black text-slate-900 mb-4">
                  Rent {category.name} in Other Cities
                </h2>
                <div className="flex flex-wrap gap-2">
                  {otherRentalCities.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/location/${c.slug}/rent/${categorySlug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white border border-slate-200 hover:border-teal-400 hover:bg-teal-50 text-sm font-semibold text-slate-700 hover:text-teal-800 transition-colors"
                    >
                      {category.name} on Rent in {c.name}
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* CTA + More services */}
          <section className="bg-slate-900 text-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
              <h2 className="text-xl font-black mb-2">Ready to Rent {category.name} in {city.name}?</h2>
              <p className="text-sm text-slate-300 mb-6 max-w-xl">
                Free delivery · biomedical setup · 24/7 support · deposit refund on return.
              </p>
              <div className="flex flex-wrap gap-3 mb-8">
                <TrackedLink
                  href={`tel:${city.phone}`}
                  event="phone_click"
                  params={{ source: 'city_rent_category_cta', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </TrackedLink>
                <TrackedLink
                  href={waUrl}
                  target="_blank"
                  rel="nofollow noopener noreferrer"
                  event="whatsapp_click"
                  params={{ source: 'city_rent_category_cta', city: city.slug, category: categorySlug }}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#25D366] hover:bg-[#1ebe59] text-white font-bold text-sm transition-colors"
                >
                  <MessageCircle className="w-4 h-4" /> WhatsApp
                </TrackedLink>
              </div>
              <div className="border-t border-slate-700 pt-6">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-4">More Services in {city.name}</p>
                <div className="flex flex-wrap gap-3">
                  <Link href={`/location/${city.slug}/rent`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-slate-200 transition-colors">
                    All Equipment Rentals
                  </Link>
                  <Link href={`/location/${city.slug}/repair/${categorySlug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-slate-200 transition-colors">
                    <Wrench className="w-3.5 h-3.5" /> {category.name} Repair
                  </Link>
                  <Link href={`/category/${categorySlug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-slate-200 transition-colors">
                    All {category.name} Options
                  </Link>
                  <Link href="/rent" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-slate-200 transition-colors">
                    Rent Hub →
                  </Link>
                  <Link href={`/location/${city.slug}`} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm font-semibold text-slate-200 transition-colors">
                    {city.name} Overview
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
