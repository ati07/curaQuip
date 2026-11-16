import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { SITE_URL } from '@/app/sitemap';
import { CITIES } from '@/data/cities';
import { MapPin, Wrench, Sparkles } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Medical Equipment Delivery Locations | Zimedcare India',
  description:
    'Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP, and wheelchairs across India. Find your city for doorstep rental, repair, and purchase service.',
  alternates: { canonical: `${SITE_URL}/location` },
  openGraph: {
    title: 'Zimedcare Service Locations Across India',
    description:
      'Doorstep medical equipment rental, repair, and sales in Mumbai, Pune, Delhi, Bangalore, Hyderabad, Chennai, Ahmedabad & Lucknow.',
    url: `${SITE_URL}/location`,
    type: 'website',
  },
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Locations', item: `${SITE_URL}/location` },
  ],
};

const itemListJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Zimedcare Service Locations',
  url: `${SITE_URL}/location`,
  numberOfItems: CITIES.length,
  itemListElement: CITIES.map((c, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: `Zimedcare ${c.name}`,
    url: `${SITE_URL}/location/${c.slug}`,
  })),
};

export default function LocationsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />

      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />

        <main className="flex-1">
          {/* Hero */}
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">Locations</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-4">
                <MapPin className="w-3.5 h-3.5" />
                {CITIES.length} cities across India
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Medical Equipment Delivery —{' '}
                <span className="text-teal-400">Across India</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Zimedcare delivers oxygen concentrators, hospital beds, CPAP/BiPAP machines, and wheelchairs to your
                doorstep. Find your city for same-day rental, repair, or purchase.
              </p>
            </div>
          </section>

          {/* City grid */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <h2 className="text-xl font-black text-slate-900 mb-8">Select Your City</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {CITIES.map((city) => (
                <Link
                  key={city.slug}
                  href={`/location/${city.slug}`}
                  className="group flex flex-col p-5 rounded-2xl border border-slate-200 bg-white hover:border-teal-500/50 hover:shadow-lg transition-[border-color,box-shadow]"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-teal-700" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 group-hover:text-teal-700 transition-colors">
                        {city.name}
                      </div>
                      <div className="text-[11px] text-slate-500">{city.state}</div>
                    </div>
                    <span className="ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-700 border border-teal-200">
                      {city.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-4 flex-1">
                    {city.area} · {city.coverageAreas.slice(0, 3).join(', ')}&hellip;
                  </p>
                  <div className="flex gap-3">
                    <Link
                      href={`/location/${city.slug}/rent`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 text-xs font-bold text-teal-700 hover:underline"
                    >
                      <Sparkles className="w-3 h-3" /> Rent
                    </Link>
                    <Link
                      href={`/location/${city.slug}/repair`}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1 text-xs font-bold text-slate-600 hover:underline"
                    >
                      <Wrench className="w-3 h-3" /> Repair
                    </Link>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}
