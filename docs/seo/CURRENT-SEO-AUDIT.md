# Current SEO Audit — Zimedcare Medical Equipment Marketplace

**Audit Date:** 2026-11-13  
**Auditor:** SEO/AEO Implementation Review  
**Application Status:** Production (live on Vercel at zimedcare.com)

---

## 1. Application Architecture

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (React 19, App Router) |
| Styling | Tailwind CSS 4 |
| Database | PostgreSQL via Neon (serverless) |
| ORM | Prisma 6 |
| Deployment | Vercel |
| Storage | Vercel Blob |
| Payments | Razorpay |
| Auth | Custom JWT (jose) |

**Schema pattern:** Hybrid — indexed scalar columns for filtering + a `data` JSONB column holding the full typed domain object. All major tables follow this pattern.

---

## 2. URL Structure

| URL Pattern | Page Type |
|---|---|
| `/` | Homepage |
| `/shop` | All products catalog |
| `/product/[slug]` | Individual product page |
| `/category/[slug]` | Category listing page |
| `/repair` | Repair service booking |
| `/blog` | Blog listing |
| `/blog/[slug]` | Blog post detail |
| `/search` | Search results |
| `/about`, `/contact`, `/faq` | Static info pages |
| `/terms`, `/privacy`, `/shipping`, `/returns` | Legal/policy pages |
| `/account/**` | Authenticated user pages |
| `/admin/**` | Admin dashboard |
| `/auth/**` | Authentication pages |

**Missing URL patterns (SEO opportunity):**
- `/buy` — dedicated Buy landing page (currently just `/shop?type=buy`)
- `/rent` — dedicated Rent landing page (currently just `/shop?type=rent`)
- `/location/[city]` — city-specific landing pages (none exist)
- `/location/[city]/[service]` — city + service pages (none exist)
- `/location/[city]/[product-slug]` — city + product pages (none exist)

---

## 3. Rendering Strategy — CRITICAL SEO ISSUE

**Every major public-facing page is `'use client'`.**

| Page | Rendering | generateMetadata | JSON-LD |
|---|---|---|---|
| `/` (homepage) | Client-side only | ❌ None | ❌ None |
| `/product/[slug]` | Client-side only | ❌ None | ⚠️ Client-side only |
| `/category/[slug]` | Client-side only | ❌ None | ❌ None |
| `/shop` | Client-side only | ❌ None | ❌ None |
| `/repair` | Client-side only | ❌ None | ❌ None |
| `/blog/[slug]` | Client-side only | ❌ None | ❌ None |
| `/blog` (listing) | Client-side only | ❌ None | ❌ None |
| `/faq` | Client-side only | ❌ None | ❌ None |

**Impact:** Google crawls JavaScript pages in a secondary wave, with significant delays and inconsistency. The product names, descriptions, prices, and specifications — which are the entire SEO value of this platform — are invisible in the first crawl pass. No page receives individualized `<title>` tags or `<meta description>` tags because `generateMetadata` is not implemented anywhere beyond the root layout.

**Root `layout.tsx` does have:**
- Static `metadata` export with default title template `%s | Zimedcare Medical`
- Organization JSON-LD (correct)
- WebSite JSON-LD with SearchAction (correct)
- Twitter card and Open Graph (generic/static only)

This means every product page, every category page, and every blog post currently shares the same generic title and meta description in search results.

---

## 4. Existing SEO Implementation — What Works

### 4.1 Sitemap (`/sitemap.ts`)
- Dynamic, server-side generated
- Includes products (filtered: not draft/archived), categories (filtered: active), blog posts (filtered: published), and static routes
- Revalidates every 3600 seconds (1 hour) — appropriate
- Priority and changeFrequency set
- Uses `NEXT_PUBLIC_SITE_URL` env variable correctly
- **Missing:** location pages, buy/rent service pages, separate sitemap indexes

### 4.2 Robots.txt (`/robots.ts`)
- Properly disallows `/admin`, `/account`, `/checkout`, `/cart`, `/auth`, `/signin`, `/signup`, `/api`
- References the sitemap
- **Missing:** disallow of `/search` (search result pages should not be indexed), `/wishlist`

### 4.3 Structured Data (JSON-LD)
- **Organization** — in root layout, correct
- **WebSite with SearchAction** — in root layout, correct
- **Product** — in product page component, but client-side only (not in `<head>` at SSR time)
- **Missing:** BreadcrumbList, LocalBusiness, Service, FAQPage, Article, AggregateRating at page level

### 4.4 Product SEO Fields
The `Product` type has a dedicated `seo: SEOMetadata` field:
```typescript
interface SEOMetadata {
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  ogImage?: string;
}
```
The admin `ProductForm.tsx` exposes fields for `metaTitle` and `metaDescription`. This is a solid foundation — the data model supports per-product SEO overrides. However, since the product page doesn't use `generateMetadata`, these fields are never served to crawlers.

### 4.5 URL Slugs
Both products (`/product/[slug]`) and categories (`/category/[slug]`) use clean, slug-based URLs. The `slug` field has a `@unique` constraint in the Prisma schema.

### 4.6 Admin Dashboard
Has dedicated management UIs for: products, categories, blog posts, FAQs, banners, settings — a complete CMS foundation. SEO metadata fields exist in the product form.

---

## 5. Missing SEO Infrastructure

### 5.1 No `generateMetadata` on Dynamic Pages
**Priority: CRITICAL**

None of the dynamic routes (`/product/[slug]`, `/category/[slug]`, `/blog/[slug]`) export a `generateMetadata` function. This is a fundamental Next.js App Router SEO requirement.

Every product, category, and blog page gets the fallback title: `Zimedcare Medical - Medical Equipment Repair,Sales & Rentals`.

### 5.2 No Server-Side Rendering for Public Pages
**Priority: CRITICAL**

The `'use client'` directive on key pages means that on first crawl, the HTML delivered to Googlebot contains no product name, no description, no price, no specifications — only the loading spinner skeleton. This is the single most damaging SEO issue in the codebase.

**Solution path:** Convert product and category pages to Server Components with `generateMetadata`. Interactive elements (cart buttons, wishlist, reviews form, gallery, tabs) can remain as Client Components but should be isolated as leaf components, with the crawlable content rendered on the server.

### 5.3 No Canonical URLs in Page Metadata
**Priority: HIGH**

The `SEOMetadata` type supports `canonicalUrl` but it is never rendered. The root layout does not set a canonical tag. Products accessible at multiple URLs (e.g. via category filter params) have no canonical signal.

### 5.4 No Category SEO Fields
**Priority: HIGH**

The `Category` type and Prisma `Category` model have no SEO fields (no metaTitle, no metaDescription, no canonicalUrl). Category pages cannot receive unique metadata without either adding SEO fields to the category schema or generating metadata from the category name/description.

### 5.5 No Dedicated Buy/Rent/Repair Landing Pages for SEO
**Priority: HIGH**

Currently:
- "Buy" filtering is done via `/shop?type=buy` — query param URLs are not crawled reliably
- "Rent" filtering is done via `/shop?type=rent` — same problem
- Repair exists as `/repair` — but is fully client-side with no metadata

Dedicated server-rendered pages at `/buy`, `/rent-equipment`, and an upgraded `/repair` with metadata are needed.

### 5.6 No Location/City Pages
**Priority: HIGH**

No city-specific landing pages exist for Mumbai, Pune, or Lucknow. This is the entire Local SEO gap. The `Product.delivery.serviceableLocations` field exists in the type definition but is not consistently populated or used for filtering.

### 5.7 FAQPage JSON-LD Missing
**Priority: MEDIUM**

The application has a `Faq` model in the database and a `/faq` page. There is no FAQPage structured data markup. This is a quick AEO win.

### 5.8 BreadcrumbList JSON-LD Missing
**Priority: MEDIUM**

Breadcrumbs are rendered visually on product and category pages but are not expressed as BreadcrumbList JSON-LD. This loses rich result eligibility.

### 5.9 Image SEO Gaps
**Priority: MEDIUM**

- Product images use Vercel Blob URLs with generated identifiers — no descriptive filenames
- Alt text is stored in `ProductImage.alt` but many entries may be empty
- No WebP/AVIF conversion pipeline (images are stored as-is)
- No `priority` on above-the-fold images in product galleries

### 5.10 Blog Posts Are Fully Client-Side
**Priority: MEDIUM**

The blog (`/blog/[slug]`) is `'use client'`. Blog posts are the primary vehicle for AEO and informational keyword rankings. Currently, all article content is invisible to crawlers in the first pass. No Article JSON-LD is rendered.

### 5.11 Search Page Not Excluded from Indexing
**Priority: LOW**

`/search` appears in the sitemap `staticRoutes` and is not disallowed in robots.txt. Search result pages should not be indexed as they create duplicate/thin content.

### 5.12 Wishlist Page in Sitemap
**Priority: LOW**

`/wishlist` is in `staticRoutes` in sitemap.ts. This is an authenticated user page that should not be indexed.

---

## 6. Product SEO Opportunities

The Product type already contains all needed data:

| Data Available | SEO Use |
|---|---|
| `name` | H1, title template |
| `brand` | Schema brand, title prefix |
| `sku` | Schema identifier |
| `shortDescription` | Meta description fallback |
| `description` | Page body, AEO content |
| `features[]` | Feature list markup, AEO bullets |
| `specifications[]` | Spec table, schema additionalProperty |
| `images[].alt` | Image alt text |
| `rental` pricing | Rental page content |
| `purchase.salePrice` | Schema Offer price |
| `delivery.serviceableLocations` | City-specific relevance |
| `warranty` | Schema warranty |
| `reviews[]` | AggregateRating schema |
| `seo.metaTitle` | Manual SEO title override |
| `seo.metaDescription` | Manual description override |
| `seo.canonicalUrl` | Canonical URL |
| `seo.ogImage` | Open Graph image |

**What is missing from the Product schema for full SEO:**
- `noIndex: boolean` — to allow hiding draft/thin products from indexing
- Manufacturer field (separate from brand)
- Product condition (`new` / `refurbished`)

---

## 7. Category SEO Opportunities

The `Category` type has:
- `name`, `slug`, `description`, `image`
- `subCategories: string[]`
- `productCount`

**Missing for SEO:**
- `seo: { metaTitle, metaDescription, canonicalUrl, ogImage }` — same as Product
- `longDescription` — for richer category page content
- `faqs: { question, answer }[]` — per-category FAQs

---

## 8. Technical SEO Score (Estimated)

| Factor | Current Status | Score |
|---|---|---|
| Server-rendered crawlable HTML | ❌ Client-side only | 0/10 |
| Unique page titles | ❌ All pages same title | 1/10 |
| Unique meta descriptions | ❌ All pages same description | 1/10 |
| Canonical URLs | ❌ Not implemented | 0/10 |
| XML Sitemap | ✅ Dynamic, well-structured | 7/10 |
| robots.txt | ✅ Mostly correct (minor gaps) | 7/10 |
| Structured data — Organization | ✅ Correct | 9/10 |
| Structured data — Product | ⚠️ Client-side, not crawlable | 3/10 |
| Structured data — Breadcrumb | ❌ Missing | 0/10 |
| Structured data — FAQ | ❌ Missing | 0/10 |
| Structured data — Article | ❌ Missing | 0/10 |
| Image alt text | ⚠️ Field exists, fill rate unknown | 4/10 |
| Mobile responsiveness | ✅ Tailwind responsive design | 8/10 |
| HTTPS | ✅ Vercel enforces HTTPS | 10/10 |
| Core Web Vitals (LCP) | ⚠️ CSR = slower LCP | 4/10 |
| Local SEO pages | ❌ None exist | 0/10 |
| Buy/Rent dedicated pages | ❌ None exist | 0/10 |

**Overall:** Approximately 3/10 — fundamentally limited by client-side rendering of all key content pages.

---

## 9. Priority Findings Summary

### P0 — Blocking (fix before anything else)
1. Convert `/product/[slug]` to Server Component with `generateMetadata`
2. Convert `/category/[slug]` to Server Component with `generateMetadata`
3. Convert `/blog/[slug]` to Server Component with `generateMetadata`
4. Add `generateMetadata` to `/shop`, `/repair`, `/blog` listing pages
5. Add canonical URL rendering to all pages

### P1 — High Value, Quick Wins
6. Add `noIndex` field to Product for draft/thin product control
7. Add SEO fields to Category schema
8. Implement BreadcrumbList JSON-LD on product + category pages
9. Add FAQPage JSON-LD to `/faq` page
10. Create dedicated `/buy` and `/rent` server-rendered landing pages
11. Fix robots.txt: disallow `/search` and `/wishlist`
12. Remove `/wishlist` from sitemap

### P2 — Strategic (Local SEO)
13. Build location page system: `/location/[city]`, `/location/[city]/rent`, `/location/[city]/repair`
14. Populate `delivery.serviceableLocations` on products
15. Build product+city landing pages for top products in Mumbai/Pune/Lucknow

### P3 — Content & AEO
16. Add FAQs to product pages (admin-managed, with FAQPage JSON-LD)
17. Improve repair page with Service JSON-LD
18. Add Article JSON-LD to blog posts
19. Implement LocalBusiness JSON-LD for serviceable cities
20. Build educational blog content calendar (buying guides, repair guides)

---

## 11. Production Catalog Reality Check (from live DB)

**Verified 2026-11-13 against production Neon DB.**

### 11.1 Real Catalog
- **18 products** (all published) — almost entirely **respiratory equipment**
- **9 categories** (many empty — Hospital Bed, Air Bed, Suction Machine, Portable Ventilator, Tubes, Mask have no products yet)

**Active product categories:**
| Category | Products |
|---|---|
| Oxygen Concentrator | BMC SO1 5B, Nidek NEO 5L, Nidek UNO 10L, Longfian JAY-5AW, Philips EverFlo 5L, DeVilbiss 5L, DeVilbiss 10L, Inogen ROVE 6 |
| CPAP | BMC G2S, BMC GII, ResMed AirStart 10, ResMed AirSense 10 AutoSet |
| BiPAP | BMC Y-Series (×2), BMC G2S B30VT, ResMed Lumis 100, ResMed Lumis 150 |
| Other | 1 generic "Oxygen Concentrator" (appears to be a service/repair listing) |

**Implications for keyword strategy:**
- Focus ALL product SEO on oxygen concentrators, CPAP, BiPAP
- Do not target hospital beds, wheelchairs until actual products are added
- Rental keywords most relevant for CPAP, BiPAP, and some OC models (EverFlo, DeVilbiss have monthly pricing, no buy price)

### 11.2 Data Quality Issues Found

| Product Slug | SEO Issue |
|---|---|
| `neo-5` | `metaTitle` contains a feature bullet list (wrong usage) |
| `airstart-10-cpap` | `shortDescription` says "BMC Mask" — wrong product data |
| `oxygen-concentrator` | `metaTitle` is keyword-stuffed repair queries — harmful |
| `devilbiss-oxygen-concentrator-10-l` | Same `metaDescription` as `drive-devilbiss-5l` — duplicate |
| `neu-10-l`, `y-series-bpap-system`, `y-series-bipap-system`, `lumis-150-bipap-vpap-st`, `g2s-b30vt` | Empty `shortDescription` and/or `metaDescription` |
| All 18 products | `delivery.serviceableLocations: []` — no city data whatsoever |
| Most products | `metaTitle` is just the product name — no brand, no intent, not formatted for SERP |

### 11.3 What Works in Production Data
- All products have at least one image with an alt text (product name level)
- Most products have specifications (`specs count` ≥ 2 for most)
- Rental and purchase pricing is populated on most products
- Slugs are clean and usable

---

## 12. What to Preserve

- Existing slug structure (`/product/[slug]`, `/category/[slug]`) — do not change
- Existing `Product.seo` data model — extend, do not replace
- Existing admin ProductForm SEO fields — add more fields, do not remove
- Existing sitemap — extend with new URL types, do not replace
- Existing robots.txt — make minor additions only
- All existing interactive functionality (cart, wishlist, reviews, rental calculator)
- All existing authentication flows
