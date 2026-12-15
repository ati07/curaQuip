import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { productRepo, categoryRepo } from '@/lib/repositories';
import { SITE_URL } from '@/app/sitemap';
import ProductPageClient from '@/components/product/ProductPageClient';

export const revalidate = 3600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const products = await productRepo.getAll();
  return products
    .filter((p) => p.status === 'published' && p.slug)
    .map((p) => ({ slug: p.slug }));
}

function truncateAtWord(text: string, max = 130): string {
  if (text.length <= max) return text;
  const sub = text.slice(0, max);
  const lastSpace = sub.lastIndexOf(' ');
  return (lastSpace > 0 ? sub.slice(0, lastSpace) : sub) + '…';
}

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> }
): Promise<Metadata> {
  const { slug } = await params;
  const product = await productRepo.getBySlug(slug);
  if (!product) return { title: 'Product Not Found | Zimedcare' };

  if (product.noIndex) return { robots: { index: false, follow: false } };

  const hasBuy = product.purchase?.enabled && product.purchase?.salePrice > 0;
  const hasRental = product.rental?.enabled && product.rental?.monthly;

  let autoTitle: string;
  if (hasBuy && hasRental) {
    autoTitle = `${product.brand} ${product.name} — Buy, Rent & Repair | Zimedcare`;
  } else if (hasBuy) {
    autoTitle = `Buy ${product.brand} ${product.name} ₹${product.purchase.salePrice.toLocaleString('en-IN')} | Zimedcare`;
  } else if (hasRental) {
    autoTitle = `Rent ${product.brand} ${product.name} ₹${product.rental.monthly?.toLocaleString('en-IN')}/mo | Zimedcare`;
  } else {
    autoTitle = `${product.brand} ${product.name} | Zimedcare`;
  }

  const title = product.seo?.metaTitle || autoTitle;

  const baseDesc = product.shortDescription || product.description || '';
  const pricePart = hasBuy
    ? `Buy at ₹${product.purchase.salePrice.toLocaleString('en-IN')}`
    : hasRental
    ? `Rent from ₹${product.rental.monthly?.toLocaleString('en-IN')}/month`
    : '';
  const autoDesc = baseDesc
    ? `${truncateAtWord(baseDesc)} ${pricePart}. Free delivery across India.`.trim()
    : `${product.name} by ${product.brand}. ${pricePart}. Free delivery & installation across India.`;

  const description = product.seo?.metaDescription || autoDesc;
  const canonical = product.seo?.canonicalUrl || `${SITE_URL}/product/${product.slug}`;
  const ogImage = product.seo?.ogImage || product.images?.[0]?.url || `${SITE_URL}/og-default.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'website',
      url: canonical,
      images: [{ url: ogImage, alt: product.name }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const product = await productRepo.getBySlug(slug);
  if (!product || product.status === 'archived') notFound();

  const [allProducts, allCategories] = await Promise.all([
    productRepo.getAll(),
    categoryRepo.getAll(),
  ]);
  const relatedProducts = allProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.status === 'published')
    .slice(0, 4);
  const productCategory = allCategories.find((c) => c.id === product.categoryId);

  const hasBuy = product.purchase?.enabled && product.purchase?.salePrice > 0;
  const hasRental = product.rental?.enabled;

  const specsAsProperties = Array.isArray(product.specifications)
    ? product.specifications.map((spec) => ({
        '@type': 'PropertyValue',
        name: spec.name,
        value: spec.value,
      }))
    : [];

  const availability = product.inventory.quantity > 0
    ? 'https://schema.org/InStock'
    : 'https://schema.org/PreOrder';
  const priceValidUntil = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
  const seller = { '@type': 'Organization', name: 'Zimedcare Medical' };
  const returnPolicy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'IN',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 7,
    returnFees: 'https://schema.org/FreeReturn',
  };
  const shippingInfo = {
    '@type': 'OfferShippingDetails',
    shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'INR' },
    shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'IN' },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
      transitTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
    },
  };

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    url: `${SITE_URL}/product/${product.slug}`,
    name: product.name,
    image: product.images.map((img) => img.url),
    description: product.shortDescription || product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: product.brand },
    ...(specsAsProperties.length > 0 && { additionalProperty: specsAsProperties }),
    ...(product.rating > 0 && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        bestRating: 5,
        worstRating: 1,
        reviewCount: product.reviewsCount || product.reviews?.length || 1,
      },
    }),
    ...(product.reviews?.length > 0 && {
      review: product.reviews.map((r) => ({
        '@type': 'Review',
        reviewRating: {
          '@type': 'Rating',
          ratingValue: r.rating,
          bestRating: 5,
          worstRating: 1,
        },
        author: { '@type': 'Person', name: r.userName || r.author || 'Customer' },
        datePublished: r.date,
        reviewBody: r.comment,
        ...(r.verifiedBuyer || r.verifiedPurchase ? { verifiedPurchase: true } : {}),
      })),
    }),
    offers: hasBuy && hasRental
      ? [
          {
            '@type': 'Offer',
            name: 'Purchase',
            priceCurrency: 'INR',
            price: product.purchase.salePrice,
            availability,
            seller,
            hasMerchantReturnPolicy: returnPolicy,
            shippingDetails: shippingInfo,
          },
          {
            '@type': 'Offer',
            name: 'Monthly Rental',
            priceCurrency: 'INR',
            price: product.rental.monthly || product.rental.daily,
            availability: 'https://schema.org/InStock',
            priceValidUntil,
            seller,
            hasMerchantReturnPolicy: returnPolicy,
            shippingDetails: shippingInfo,
          },
        ]
      : {
          '@type': 'Offer',
          priceCurrency: 'INR',
          price: hasBuy
            ? product.purchase.salePrice
            : product.rental.monthly || product.rental.daily,
          availability,
          seller,
          ...(hasRental && !hasBuy && { priceValidUntil }),
          hasMerchantReturnPolicy: returnPolicy,
          shippingDetails: shippingInfo,
        },
  };

  const faqPageJsonLd = product.faqs && product.faqs.length > 0
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: product.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Medical Equipment', item: `${SITE_URL}/shop` },
      ...(productCategory ? [{ '@type': 'ListItem', position: 3, name: productCategory.name, item: `${SITE_URL}/category/${productCategory.slug}` }] : []),
      { '@type': 'ListItem', position: productCategory ? 4 : 3, name: product.name, item: `${SITE_URL}/product/${product.slug}` },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      {faqPageJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageJsonLd) }}
        />
      )}
      <ProductPageClient product={product} relatedProducts={relatedProducts} />
    </>
  );
}
