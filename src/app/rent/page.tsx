import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { ShieldCheck, Truck, Sparkles, RotateCcw } from 'lucide-react';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Rent Medical Equipment at Home | From ₹999/Month | Zimedcare',
  description:
    'Rent hospital-grade oxygen concentrators, ICU beds, CPAP/BiPAP, wheelchairs & monitors at home. Daily, monthly & long-term plans. Free delivery & setup across India.',
  alternates: { canonical: `${SITE_URL}/rent` },
  openGraph: {
    title: 'Rent Medical Equipment at Home | Zimedcare India',
    description:
      'Flexible daily, monthly & long-term rental plans for home medical equipment. 7-stage sterilization, free delivery, certified biomedical setup.',
    url: `${SITE_URL}/rent`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rent Medical Equipment | Zimedcare',
    description: 'From ₹999/month. Free delivery & setup. Cancel any time.',
  },
};

const TRUST_BADGES = [
  { icon: ShieldCheck, label: '7-Stage Sterilization', sub: 'Every rental unit' },
  { icon: Truck, label: 'Free Doorstep Delivery', sub: 'Pan-India shipping' },
  { icon: Sparkles, label: 'Flexible Plans', sub: 'Daily, monthly, long-term' },
  { icon: RotateCcw, label: 'Free Pickup on Return', sub: 'No hidden charges' },
];

export default async function RentPage() {
  const all = await productRepo.getAll();
  const products = all.filter(
    (p) => p.status === 'published' && p.rental?.enabled
  );

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Medical Equipment for Rent | Zimedcare',
    url: `${SITE_URL}/rent`,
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
                  Delivered & Set Up at Home
                </span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Hospital-grade oxygen concentrators, ICU beds, CPAP/BiPAP, wheelchairs & monitors available for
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

          {/* Products */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Available for Rent
                </h2>
                <p className="text-xs text-slate-500 mt-1">{products.length} products with rental plans</p>
              </div>
              <Link
                href="/shop?type=rent"
                className="text-xs font-bold text-teal-700 hover:underline hidden sm:block"
              >
                Filter & sort →
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <p className="text-slate-500 font-medium">No rental products available at the moment.</p>
                <Link href="/shop" className="mt-3 inline-block text-sm font-bold text-teal-600 hover:underline">
                  Browse all equipment
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}
