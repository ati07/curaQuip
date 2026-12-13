import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ProductCard from '@/components/product/ProductCard';
import { categoryRepo, productRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import { ShieldCheck, Truck, RotateCcw, PhoneCall } from 'lucide-react';
import type { Category, Product } from '@/types';

export const revalidate = 3600;

interface BuySection {
  category: Category;
  products: Product[];
}

function buildBuySections(categories: Category[], products: Product[]): BuySection[] {
  const purchasable = products.filter(
    (p) => p.status === 'published' && p.purchase?.enabled && (p.purchase?.salePrice ?? 0) > 0
  );
  return categories
    .filter((c) => c.isActive)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((cat) => ({
      category: cat,
      products: purchasable.filter((p) => p.categoryId === cat.id),
    }))
    .filter((s) => s.products.length > 0);
}

export async function generateMetadata(): Promise<Metadata> {
  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildBuySections(allCategories, allProducts);
  const topNames = sections.slice(0, 3).map((s) => s.category.name).join(', ');

  const title = `Buy ${topNames || 'Medical Equipment'} Online | ISO Certified | Zimedcare`;
  const description = `Buy ${topNames || 'medical equipment'} online — ISO 13485 certified, OEM verified. Free doorstep delivery & biomedical installation across India. EMI available.`;

  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/buy` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/buy`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Buy Medical Equipment | Zimedcare',
      description: 'Certified medical equipment with free delivery & biomedical installation.',
    },
  };
}

const TRUST_BADGES = [
  { icon: ShieldCheck, label: 'Certified OEM Products', sub: 'Genuine brands only' },
  { icon: Truck, label: 'Free Doorstep Delivery', sub: 'Pan-India shipping' },
  { icon: PhoneCall, label: 'Biomedical Installation', sub: 'By certified engineers' },
  { icon: RotateCcw, label: '7-Day Return Policy', sub: 'Hassle-free returns' },
];

export default async function BuyPage() {
  const [allCategories, allProducts] = await Promise.all([
    categoryRepo.getAll(),
    productRepo.getAll(),
  ]);
  const sections = buildBuySections(allCategories, allProducts);
  const totalProducts = sections.reduce((sum, s) => sum + s.products.length, 0);

  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Medical Equipment for Purchase | Zimedcare',
    url: `${SITE_URL}/buy`,
    numberOfItems: totalProducts,
    itemListElement: sections
      .flatMap((s) => s.products)
      .slice(0, 20)
      .map((p, i) => ({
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
                <span className="text-teal-400">Certified, Installed &amp; Delivered</span>
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
                {sections.slice(0, 5).map((s) => s.category.name).join(', ')}
                {sections.length > 5 ? ` and ${sections.length - 5} more` : ''} available for purchase.
                Free delivery and professional biomedical installation across India.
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

          {/* Category-grouped buy sections */}
          {sections.length === 0 ? (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
              <p className="text-slate-500 font-medium">No products available for purchase at the moment.</p>
              <Link href="/shop" className="mt-3 inline-block text-sm font-bold text-teal-600 hover:underline">
                Browse all equipment
              </Link>
            </div>
          ) : (
            sections.map((s) => (
              <section key={s.category.id} className="border-t border-slate-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                  <div className="flex items-end justify-between mb-5">
                    <div>
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                        Buy {s.category.name} Online in India
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        {s.products.length} model{s.products.length !== 1 ? 's' : ''} · certified OEM · free delivery
                      </p>
                    </div>
                    <Link
                      href={`/category/${s.category.slug}`}
                      className="text-xs font-bold text-teal-700 hover:underline hidden sm:block shrink-0 ml-4"
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {s.products.slice(0, 4).map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                  {s.products.length > 4 && (
                    <div className="mt-4">
                      <Link
                        href={`/category/${s.category.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
                      >
                        See all {s.products.length} {s.category.name} options →
                      </Link>
                    </div>
                  )}
                </div>
              </section>
            ))
          )}
        </main>

        <Footer />
      </div>
    </>
  );
}
