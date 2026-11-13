import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { SITE_URL } from '@/app/sitemap';
import { CITIES, getCityBySlug } from '@/data/cities';
import { Wrench, MapPin, Phone, Clock, ShieldCheck, ChevronRight, CheckCircle2 } from 'lucide-react';

export const revalidate = 86400;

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

  const title = `Medical Equipment Repair in ${city.name} | Doorstep Service | Zimedcare`;
  const description = `Doorstep repair for oxygen concentrators, CPAP/BiPAP, hospital beds & all medical equipment in ${city.name}. Certified biomedical engineers. Book online or call ${city.phone}.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/location/${city.slug}/repair` },
    openGraph: { title, description, url: `${SITE_URL}/location/${city.slug}/repair`, type: 'website' },
  };
}

const SERVICE_TIERS = [
  {
    name: 'Doorstep Inspection',
    price: '₹499',
    desc: 'Biomedical engineer visits your home, diagnoses the fault, and provides a repair estimate.',
    features: ['On-site diagnosis', 'Written fault report', 'Repair cost estimate', 'No hidden charges'],
  },
  {
    name: 'Full Repair & Calibration',
    price: '₹1,299',
    desc: 'Complete repair, part replacement, and calibration by a certified biomedical engineer.',
    features: ['Parts + labour included', 'Post-repair calibration', '90-day service warranty', 'OEM spare parts'],
  },
];

export default async function CityRepairPage({ params }: Props) {
  const { city: citySlug } = await params;
  const city = getCityBySlug(citySlug);
  if (!city) notFound();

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
    description: `Certified doorstep repair for all medical equipment brands in ${city.name}. CPAP, BiPAP, oxygen concentrators, hospital beds, patient monitors and more.`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Repair Service Tiers',
      itemListElement: [
        {
          '@type': 'Offer',
          name: 'Doorstep Inspection',
          price: '499',
          priceCurrency: 'INR',
          description: 'On-site diagnosis and fault report.',
        },
        {
          '@type': 'Offer',
          name: 'Full Repair & Calibration',
          price: '1299',
          priceCurrency: 'INR',
          description: 'Complete repair with 90-day warranty.',
        },
      ],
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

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
                Our certified biomedical engineers visit your home in {city.name} to diagnose and repair
                oxygen concentrators, CPAP/BiPAP, hospital beds, patient monitors, and all medical equipment brands.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/repair"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-sm font-bold transition-colors shadow-lg"
                >
                  <Wrench className="w-4 h-4" /> Book Repair in {city.name}
                </Link>
                <a
                  href={`tel:${city.phone}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold border border-white/20 transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </a>
              </div>
            </div>
          </section>

          {/* Service tiers */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <h2 className="text-xl font-black text-slate-900 mb-6">Repair Plans in {city.name}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-3xl">
              {SERVICE_TIERS.map((tier) => (
                <div key={tier.name} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                  <div>
                    <div className="text-base font-black text-slate-900">{tier.name}</div>
                    <div className="text-2xl font-black text-teal-700 mt-1">{tier.price}</div>
                    <p className="text-xs text-slate-500 mt-2 leading-relaxed">{tier.desc}</p>
                  </div>
                  <ul className="space-y-2">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/repair"
                    className="block w-full text-center py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors"
                  >
                    Book {tier.name} <ChevronRight className="inline w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Equipment we repair */}
          <section className="bg-white border-t border-slate-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
              <h2 className="text-lg font-black text-slate-900 mb-6">
                Equipment We Repair in {city.name}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[
                  'Oxygen Concentrators', 'CPAP Machines', 'BiPAP Machines',
                  'Hospital Beds', 'Patient Monitors', 'Infusion Pumps',
                  'Suction Machines', 'Nebulizers', 'Ventilators',
                  'Air Mattresses', 'Wheelchairs', 'Pulse Oximeters',
                ].map((eq) => (
                  <div key={eq} className="flex items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-700">{eq}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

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
                <a
                  href={`tel:${city.phone}`}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-sm font-bold transition-colors"
                >
                  <Phone className="w-4 h-4" /> {city.phone}
                </a>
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
