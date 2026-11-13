import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { ShieldCheck, Truck, RotateCcw, PhoneCall } from 'lucide-react';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Buy Medical Equipment Online | Best Price in India | Zimedcare',
  description:
    'Purchase oxygen concentrators, ICU beds, CPAP/BiPAP, wheelchairs & patient monitors at the best prices. Free delivery & certified biomedical installation across India.',
  alternates: { canonical: `${SITE_URL}/buy` },
  openGraph: {
    title: 'Buy Medical Equipment Online | Zimedcare India',
    description:
      'Get certified home medical equipment delivered to your door. Competitive prices, genuine brands, free installation by biomedical engineers.',
    url: `${SITE_URL}/buy`,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buy Medical Equipment | Zimedcare',
    description: 'Certified medical equipment with free delivery & biomedical installation.',
  },
};

const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Certified OEM Products', sub: 'Genuine brands only' },
  { icon: Truck, label: 'Free Doorstep Delivery', sub: 'Pan-India shipping' },
  { icon: PhoneCall, label: 'Biomedical Installation', sub: 'By certified engineers' },
  { icon: RotateCcw, label: '7-Day Return Policy', sub: 'Hassle-free returns' },
];

export default async function BuyPage() {
  const all = await productRepo.getAll();
  const products = all.filter(
    (p) => p.status === 'published' && p.purchase?.enabled && (p.purchase?.salePrice ?? 0) > 0
  );

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Medical Equipment for Purchase | Zimedcare',
    url: `${SITE_URL}/buy`,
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
      { '@type': 'ListItem', position: 2, name: 'Buy Medical Equipment', item: `${SITE_URL}/buy` },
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
          <section className="bg-gradient-to-b from-slate-900 to-slate-800 text-white py-14 sm:py-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-4">
                <Link href="/" className="hover:text-white">Home</Link>
                <span>/</span>
                <span className="text-slate-200 font-semibold">Buy Equipment</span>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight max-w-3xl">
                Buy Medical Equipment Online —{' '}
                <span className="text-teal-400">Certified, Installed & Delivered</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                Purchase hospital-grade oxygen concentrators, ICU beds, CPAP/BiPAP machines, wheelchairs & patient
                monitors. Free delivery and professional biomedical installation across India.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/rent"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors"
                >
                  Prefer to Rent? View Rental Plans →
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
                  Available for Purchase
                </h2>
                <p className="text-xs text-slate-500 mt-1">{products.length} certified products in stock</p>
              </div>
              <Link
                href="/shop?type=buy"
                className="text-xs font-bold text-teal-700 hover:underline hidden sm:block"
              >
                Filter & sort →
              </Link>
            </div>

            {products.length === 0 ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center">
                <p className="text-slate-500 font-medium">No products available for purchase at the moment.</p>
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
