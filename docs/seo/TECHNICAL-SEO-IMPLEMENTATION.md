# Technical SEO Implementation Plan — Zimedcare

**Version:** 1.0  
**Date:** 2026-11-13

---

## 1. Rendering Strategy

### 1.1 The Problem

Every major public-facing page is a `'use client'` component. This means:
- No server-side HTML is delivered for product names, descriptions, prices
- `generateMetadata` cannot be called on `'use client'` pages
- Google's first crawl sees loading skeletons, not content
- Zero unique `<title>` or `<meta description>` tags per page

### 1.2 The Solution: Server Component Shell + Client Interaction Islands

The correct pattern for Next.js App Router SEO is:

1. The page file (e.g., `/product/[slug]/page.tsx`) is a **Server Component** — it fetches data from the DB, calls `generateMetadata`, renders the crawlable HTML shell
2. Interactive sub-components (gallery, buy/rent switcher, reviews form, cart buttons) are isolated as `'use client'` components receiving props
3. The server shell wraps everything in `<main>` with the product name as H1, specs table, description, breadcrumbs — all server-rendered

**Before:**
```tsx
// page.tsx
'use client';
export default function ProductPage({ params }) {
  const [product, setProduct] = useState(null);
  useEffect(() => { load... }, []);
  return <div>{product?.name}</div>; // invisible to crawlers
}
```

**After:**
```tsx
// page.tsx (Server Component — no 'use client')
export async function generateMetadata({ params }) {
  const product = await productRepo.getBySlug(params.slug);
  return {
    title: product.seo.metaTitle || `${product.name} | ${product.brand} | Zimedcare`,
    description: product.seo.metaDescription || product.shortDescription,
    // ...
  };
}
export default async function ProductPage({ params }) {
  const product = await productRepo.getBySlug(params.slug);
  return (
    <>
      <script type="application/ld+json" ... />
      <main>
        <h1>{product.name}</h1>
        <p>{product.shortDescription}</p>
        <SpecsTable specs={product.specifications} /> {/* Server Component */}
        <ProductPurchaseWidget product={product} /> {/* 'use client' */}
      </main>
    </>
  );
}
```

### 1.3 Pages to Convert

| Page | Current | Target | Complexity |
|---|---|---|---|
| `/product/[slug]` | `'use client'` | Server Component + Client islands | Medium |
| `/category/[slug]` | `'use client'` | Server Component + Client filter islands | Medium |
| `/blog/[slug]` | `'use client'` | Server Component | Low |
| `/blog` listing | `'use client'` | Server Component | Low |
| `/repair` | `'use client'` | Server Component header + Client form | Medium |
| `/shop` | `'use client'` | Server Component header + Client filter | High |
| `/faq` | `'use client'` | Server Component | Low |

### 1.4 Data Access for Server Components

Existing `repositories.ts` exports `productRepo`, `categoryRepo`, `blogRepo` etc. These use Prisma directly and can be called from Server Components. No API routes needed for page rendering.

```typescript
// src/lib/repositories.ts — already exists, works in Server Components
import { productRepo } from '@/lib/repositories';
const product = await productRepo.getBySlug(slug);
```

### 1.5 ISR Configuration

For pages that render database content:
- Product pages: `revalidate = 3600` (1 hour) — balance freshness vs performance
- Category pages: `revalidate = 3600`
- Blog posts: `revalidate = 86400` (24 hours)
- City pages: `revalidate = 3600`

---

## 2. Metadata Implementation

### 2.1 Product Page `generateMetadata`

```typescript
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await productRepo.getBySlug(slug);
  
  if (!product) return { title: 'Product Not Found | Zimedcare' };
  
  const title = product.seo?.metaTitle || buildProductTitle(product);
  const description = product.seo?.metaDescription || buildProductDescription(product);
  const canonical = product.seo?.canonicalUrl || `${SITE_URL}/product/${product.slug}`;
  const ogImage = product.seo?.ogImage || product.images[0]?.url || `${SITE_URL}/logo.png`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'website',
      images: [{ url: ogImage, alt: product.name }],
    },
  };
}

function buildProductTitle(product: Product): string {
  if (product.rental.enabled && product.purchase.enabled) {
    return `${product.name} — Buy or Rent | ${product.brand} | Zimedcare`;
  }
  if (product.purchase.enabled) {
    return `Buy ${product.name} | ${product.brand} | ₹${product.purchase.salePrice.toLocaleString('en-IN')} | Zimedcare`;
  }
  return `${product.name} on Rent | ₹${product.rental.monthly?.toLocaleString('en-IN')}/month | Zimedcare`;
}
```

### 2.2 Category Page `generateMetadata`

```typescript
export async function generateMetadata({ params }): Promise<Metadata> {
  const category = await categoryRepo.getBySlug(params.slug);
  if (!category) return { title: 'Category Not Found | Zimedcare' };
  
  // Use admin-set SEO if available; fall back to template
  const title = category.seo?.metaTitle || 
    `${category.name} — Buy & Rent Medical Equipment | Zimedcare`;
  const description = category.seo?.metaDescription || 
    `Explore certified ${category.name.toLowerCase()} models for purchase and rental. Compare prices, specifications, and book online. Free delivery across India.`;
  
  return { title, description, alternates: { canonical: `${SITE_URL}/category/${category.slug}` } };
}
```

---

## 3. Structured Data Implementation

### 3.1 Product JSON-LD (Server-Side)

Move from the client component to the server page:

```typescript
// In server component page.tsx
const productJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: product.name,
  description: product.shortDescription || product.description,
  sku: product.sku,
  brand: { '@type': 'Brand', name: product.brand },
  image: product.images.map(img => img.url),
  offers: {
    '@type': 'AggregateOffer',
    priceCurrency: 'INR',
    lowPrice: Math.min(product.purchase.salePrice || Infinity, product.rental.monthly || Infinity),
    highPrice: product.purchase.mrp || product.purchase.salePrice,
    offerCount: 1,
    availability: product.inventory.quantity > 0 
      ? 'https://schema.org/InStock' 
      : 'https://schema.org/PreOrder',
  },
  additionalProperty: product.specifications.map(spec => ({
    '@type': 'PropertyValue',
    name: spec.name,
    value: spec.value,
  })),
  ...(product.rating > 0 && product.reviews.length > 0 ? {
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: product.rating,
      reviewCount: product.reviews.length,
    }
  } : {}),
};
```

### 3.2 BreadcrumbList JSON-LD

```typescript
const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Catalog', item: `${SITE_URL}/shop` },
    { '@type': 'ListItem', position: 3, name: product.brand, item: `${SITE_URL}/shop?brand=${product.brand}` },
    { '@type': 'ListItem', position: 4, name: product.name, item: `${SITE_URL}/product/${product.slug}` },
  ],
};
```

### 3.3 FAQPage JSON-LD

For product pages with product FAQs (requires FAQ field on Product — see schema changes):

```typescript
const faqJsonLd = product.faqs?.length ? {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: product.faqs.map(faq => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
} : null;
```

### 3.4 Service JSON-LD (Repair Page)

```typescript
const serviceJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: 'Medical Equipment Repair & Maintenance',
  serviceType: 'Biomedical Equipment Repair',
  provider: {
    '@type': 'Organization',
    name: 'Zimedcare',
    telephone: '+917977336546',
  },
  areaServed: ['Mumbai', 'Pune', 'Lucknow'],
  description: 'Doorstep biomedical repair services for oxygen concentrators, hospital beds, CPAP/BiPAP, patient monitors and more.',
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Repair Services',
  },
};
```

---

## 4. Sitemap Improvements

### 4.1 Add Missing URL Types

Extend `sitemap.ts` to include:
- `/buy` and `/rent` pages (once created)
- `/repair` page (move from static to its own entry with correct priority)
- City hub pages: `/location/[city]`
- City service pages: `/location/[city]/rent`, `/location/[city]/repair`

### 4.2 Separate Sitemap Indexes (future, when >50K URLs)

Currently not needed. When city × product pages are added and total URLs exceed 50,000, split into:
- `/sitemap-products.xml`
- `/sitemap-categories.xml`
- `/sitemap-locations.xml`
- `/sitemap-blog.xml`
- `/sitemap-static.xml`

### 4.3 Fix: Remove Non-Indexable URLs from Sitemap

Remove from `staticRoutes`:
- `/wishlist` — authenticated user page, should not be indexed

---

## 5. Robots.txt Improvements

Current robots.txt is mostly correct. Add:

```
Disallow: /search      # search result pages = thin content
Disallow: /wishlist    # authenticated user page
```

Also add `Disallow: /api/` explicitly (currently implied by `/api`).

---

## 6. Canonical URL Implementation

### 6.1 Self-Referencing Canonical on All Public Pages

Every page needs `alternates: { canonical: fullUrl }` in its `generateMetadata`:

```typescript
// In any page's generateMetadata
return {
  ...
  alternates: {
    canonical: `${SITE_URL}/product/${slug}`,
  },
};
```

### 6.2 Shop Page Filter Canonicals

The `/shop` page with query parameters (`?type=rent`, `?brand=Philips`, etc.) should canonical to `/shop` or the relevant service page:
- `/shop?type=rent` → canonical: `/rent`
- `/shop?type=buy` → canonical: `/buy`
- `/shop?category=X` → canonical: `/category/X`
- `/shop?brand=X` → canonical: `/shop` (not crawlable filter combinations)

---

## 7. Image SEO

### 7.1 Alt Text Audit

The `ProductImage.alt` field exists. Audit will reveal how many are empty. Admin UI should:
- Show warning when image alt text is empty
- Show alt text field prominently in the product image management section

### 7.2 Next.js Image Component

Already using `next/image`. Ensure:
- `priority` prop is set on the first/primary product image (above the fold)
- `sizes` prop is set correctly for responsive layout
- `loading="lazy"` is the default for below-fold images (Next.js default)

```tsx
<Image
  src={primaryImage.url}
  alt={primaryImage.alt || product.name}
  priority  // above the fold — always priority
  sizes="(max-width: 768px) 100vw, 50vw"
/>
```

### 7.3 Image Naming

Vercel Blob stores images with generated names. We cannot rename stored images without re-uploading. For new uploads, the admin upload flow could prefix the filename with a product-slug-based prefix. This is a low-priority improvement.

---

## 8. Schema Changes Required

### 8.1 Add SEO Fields to Category

**Migration:** Add `seo` field to Category's `data` JSONB. No structural Prisma migration needed since Category uses JSONB. Update the TypeScript `Category` type:

```typescript
interface Category {
  // existing fields...
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    ogImage?: string;
  };
  longDescription?: string;
}
```

Update admin category form to expose these fields.

### 8.2 Add `noIndex` to Product

```typescript
interface Product {
  // existing fields...
  noIndex?: boolean;  // defaults to false; set to true for draft/thin products
}
```

In `generateMetadata` for product page:
```typescript
if (product.noIndex) {
  return { robots: { index: false, follow: true } };
}
```

### 8.3 Add FAQs to Product

```typescript
interface ProductFAQ {
  id: string;
  question: string;
  answer: string;
  sortOrder?: number;
}

interface Product {
  // existing fields...
  faqs?: ProductFAQ[];
}
```

No Prisma migration needed (JSONB). Update admin ProductForm to include FAQ management.

---

## 9. Performance Targets

| Metric | Current (estimated) | Target |
|---|---|---|
| LCP | 3–4s (CSR) | < 2.5s |
| INP | Unknown | < 200ms |
| CLS | Low (Tailwind/static layout) | < 0.1 |
| TTFB | Low (Vercel Edge) | < 400ms |

**Key improvement:** Converting CSR to SSR will improve LCP significantly as the HTML now contains visible content without waiting for JS to execute.

---

## 10. Analytics Setup Checklist

- [ ] Google Search Console: submit sitemap once deployed
- [ ] Google Analytics 4: install GA4 script via `next/script` (Strategy: `afterInteractive`)
- [ ] GA4 events to track: `add_to_cart`, `begin_checkout`, `purchase`, `repair_booking_submit`, `enquiry_submit`
- [ ] Google Tag Manager: optional, use if multiple tracking scripts needed
- [ ] Bing Webmaster Tools: submit sitemap
- [ ] Microsoft Clarity: install for heatmaps (optional)
- [ ] Search Console integration: verify domain with DNS TXT record on Vercel

```tsx
// In layout.tsx — only after GA4 ID is available
import Script from 'next/script';

<Script 
  src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
  strategy="afterInteractive"
/>
<Script id="gtag-init" strategy="afterInteractive">
  {`
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${GA4_ID}');
  `}
</Script>
```
