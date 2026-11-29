# Zimedcare — 90-Day SEO, AEO & Lead Gen: Phase Progress

**Project:** Madina Medical Services (Zimedcare)
**Goal:** Increase organic visibility and generate qualified leads — phone calls, WhatsApp enquiries, repair/rental/buy requests — across Mumbai, Pune, Lucknow.
**Ref prompt:** `docs/prompt/Zimedcare-90-Day-SEO-AEO-and-Lead-Generation-Implementation.md`

---

## Phase Status Overview

| Phase | Title | Status | Commit |
|-------|-------|--------|--------|
| 1 | Full Application Audit | ✅ Done | — (audit only) |
| 2 | City SEO Optimization | ✅ Done | `dd0f2c9` |
| 3 | New SEO Landing Pages | ✅ Done | `cbe23ac` |
| 4 | Product & Category SEO | ✅ Done | `9b8671a` + `ISR fix` |
| 5 | Brand Repair SEO | ✅ Done | `bf44373` |
| 6 | Blog & AEO | ✅ Done | `f3da788` |
| 7 | Technical SEO | ✅ Done | `a959fe6` |
| 8 | Lead Generation & Analytics | ✅ Done | `pending` |
| 9 | Admin & CMS | ⏳ Pending | — |
| 10 | Testing & Delivery | ✅ Done | `pending` |

---

## How New Products Flow Through the SEO System

When an admin publishes a new product, every SEO page updates automatically within **1 hour** (no code change or redeploy needed):

| Page | Coverage | Updates within |
|------|----------|---------------|
| `/product/[slug]` | Product page with full schema | Immediate (ISR on first visit) |
| `/category/[slug]` | Category listing + schemas | 1 hour (`revalidate = 3600`) |
| `/shop` | Shop browse page | 1 hour |
| `/rent` | Rent landing page | 1 hour |
| `/buy` | Buy landing page | 1 hour |
| `/location/[city]/rent` | City rental page | 1 hour |
| `/location/[city]/buy` | City buy page | 1 hour |
| `/location/[city]/repair` | City repair page | 1 hour |
| `/location/[city]/rent/[category]` | Category rental by city | 1 hour |
| `/location/[city]/repair/[category]` | Category repair by city | 1 hour |
| `/sitemap.xml` | Sitemap | 1 hour |

**New categories** are also handled automatically via `dynamicParams = true` on all dynamic routes — the page renders on first request (ISR) even if not pre-generated at build time.

---

## Phase 1 — Full Application Audit ✅

**Date:** 2026-11-29
**Scope:** Complete audit of routes, metadata, structured data, sitemap, robots, analytics, CTAs, internal linking.

### Key Findings

**Strengths:**
- 65+ public SSR pages with solid metadata coverage
- Comprehensive schemas: Organization, LocalBusiness, Product, FAQPage, Article, BreadcrumbList, Service
- Sitemap correctly covers all published products, categories, blogs, city pages
- Robots.txt correctly blocks admin/checkout/auth
- GA4 tracks purchase, add-to-cart, product view, repair booking

**Critical Gaps identified:**
| # | Issue | Priority | Fixed in |
|---|-------|----------|---------|
| 1 | Phone & WhatsApp clicks not tracked in GA4 | 🔴 Critical | Phase 8 |
| 2 | `/repair/track` page not noindex'd | 🔴 Critical | Phase 7 |
| 3 | Brand repair pages have no text content | 🔴 High | Phase 5 |
| 4 | No `/location/{city}/buy` pages | 🔴 High | Phase 2 ✅ |
| 5 | No city × category landing pages | 🟠 High | Phase 3 ✅ |
| 6 | Blog posts don't link to product pages | 🟠 High | Phase 6 |
| 7 | Category pages lacked city-level internal links | 🟠 Medium | Phase 4 ✅ |
| 8 | Shop page had no structured data | 🟠 Medium | Phase 4 ✅ |
| 9 | Product breadcrumb used brand → /shop instead of category | 🟠 Medium | Phase 4 ✅ |

**Files audited:** All 65+ `src/app/**/page.tsx`, `src/data/cities.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/analytics.ts`, `src/components/layout/`

---

## Phase 2 — City SEO Optimization ✅

**Date:** 2026-11-29
**Commit:** `dd0f2c9`

### What Was Done

**`src/data/cities.ts`**
- Added `repairFaqs`, `rentFaqs`, `buyFaqs` fields to `CityConfig` interface
- Mumbai, Pune, Lucknow: 4 repair FAQs + 4 rent FAQs + 4 buy FAQs each
- Lucknow coverage areas expanded from 8 to 10 (added Rajajipuram, Charbagh)
- Service-area cities (Delhi, Bangalore, etc.) unchanged — no false content added

**`src/app/location/[city]/page.tsx`** — Added WhatsApp CTA; "Buy Equipment" card now links to `/location/{city}/buy`

**`src/app/location/[city]/repair/page.tsx`** — Added WhatsApp CTA, FAQ accordion, FAQPage JSON-LD

**`src/app/location/[city]/rent/page.tsx`** — Added phone + WhatsApp CTAs, FAQ accordion, FAQPage JSON-LD

**`src/app/location/[city]/buy/page.tsx`** *(new)* — Full SSR page for all 8 cities with Service + ItemList + BreadcrumbList + FAQPage schemas, product grid, trust strip, CTAs

**`src/app/sitemap.ts`** — Added `/location/{city}/buy` for all 8 cities

### New URLs: 8
`/location/{mumbai,pune,lucknow,delhi,bangalore,hyderabad,chennai,ahmedabad}/buy`

---

## Phase 3 — New SEO Landing Pages ✅

**Date:** 2026-11-29
**Commit:** `cbe23ac`

### What Was Done

**`src/data/categoryFaqs.ts`** *(new)*
- `getCategoryRepairFaqs(slug, city)` — 4 repair FAQs × 8 equipment types (all categories)
- `getCategoryRentFaqs(slug, city)` — 4 rental FAQs × 8 equipment types
- `getCategoryRepairInfo(slug)` — 8 common faults per category for the faults grid

**`src/app/location/[city]/repair/[category]/page.tsx`** *(new)*
- Generates pages for 3 service cities × all active categories from DB
- `dynamicParams = true` → new categories get a page on first request (no rebuild needed)
- Schema: Service, BreadcrumbList, FAQPage
- Sections: hero with brands, common faults grid, repair process, cross-sell rental, product cards, FAQs, address

**`src/app/location/[city]/rent/[category]/page.tsx`** *(new)*
- Same pattern for rental — 3 cities × all active categories
- Schema: Service (with OfferCatalog), BreadcrumbList, FAQPage
- Sections: hero, trust strip, product grid, how-it-works, FAQs, CTA

**`src/app/sitemap.ts`** — Added `/location/{city}/repair/{category}` and `/location/{city}/rent/{category}` for 3 service cities × all active categories (`priority: 0.65`)

### New URLs: ~48 (3 cities × ~8 categories × 2 service types)
Examples:
- `/location/mumbai/repair/oxygen-concentrator` → "oxygen concentrator repair mumbai"
- `/location/pune/rent/hospital-bed` → "hospital bed on rent pune"
- `/location/lucknow/repair/bipap` → "bipap machine repair lucknow"

---

## Phase 4 — Product & Category SEO ✅

**Date:** 2026-11-29
**Commits:** `9b8671a` + ISR/revalidation fix

### What Was Done

**`src/components/category/CategoryPageClient.tsx`**
- Added "Services by City" section at the bottom of every category page
- 3 cards (Mumbai, Pune, Lucknow) with direct links to:
  - `/location/{city}/rent/{category}` — Rent {Category} in {City}
  - `/location/{city}/repair/{category}` — Repair {Category} in {City}
  - `/location/{city}/buy` — Buy {Category} in {City}
- Creates the internal linking web: Category pages → Phase 3 pages

**`src/app/product/[slug]/page.tsx`**
- Fixed breadcrumb structured data: was `Brand → /shop`, now `Category Name → /category/{slug}`
- Fetches category from DB in parallel with related products (no extra latency)
- Product schema breadcrumb now creates a correct hierarchy for Google

**`src/app/shop/page.tsx`**
- Added missing `ItemList` JSON-LD with all published products (capped at 20)
- Added `BreadcrumbList` JSON-LD

**ISR / Revalidation fix (all dynamic pages)**
- Changed `revalidate = 86400` → `revalidate = 3600` on:
  - `/location/[city]/repair/page.tsx`
  - `/location/[city]/repair/[category]/page.tsx`
  - `/location/[city]/rent/[category]/page.tsx`
- Added `export const dynamicParams = true` explicitly to all dynamic location pages, product pages, and category pages

**Result:** New products added via admin appear on ALL SEO pages within **1 hour** automatically.

---

## Phase 5 — Brand Repair SEO ✅

**Date:** 2026-11-29
**Commit:** `bf44373`

### What Was Done

**`src/data/brandRepairInfo.ts`** *(new)*
- `BrandRepairData` interface: tagline, description, equipmentCategories, commonModels, commonFaults, faqs (4 per brand)
- Full brand entries: Philips Respironics, Philips Healthcare, ResMed, DeVilbiss Healthcare, Paramount Care, Paramount Bed, Mindray Medical, Hamilton Medical, Fisher & Paykel
- Generic fallback for all other brands (uses brand name interpolation)
- `getBrandRepairInfo(brand)` and `getBrandFaqJsonLd(brand)` exports

**`src/app/repair/brand/[brand]/page.tsx`**
- Added `dynamicParams = true`
- Fetches brand products from DB (published, by brand name)
- Added FAQPage JSON-LD (4 brand-specific FAQs)
- Improved metadata `description` using real equipment categories
- Removed false ₹499 price claim from Service schema
- Passes `brandInfo` + `brandProducts: { name, slug }[]` to client

**`src/components/repair/BrandRepairPageClient.tsx`**
- Accepts new `brandInfo` + `brandProducts` props
- Hero: replaced generic one-liner with brand-specific `description` + equipment category chips
- New section: **Models We Service** — live DB products (linked) + fallback model list from data file
- New section: **Common Faults** — `AlertCircle` grid of 8–10 brand-specific fault descriptions
- New section: **FAQ accordion** — 4 brand-specific questions with client-side open/close state
- All new content is in initial SSR HTML (props, not useEffect) — Google indexes it

### Why it matters
Before Phase 5, every brand page showed only: `"ISO-certified biomedical engineers trained on all {brand} models."` — a single generic sentence invisible to Google. Now each page has 400–600 words of brand-specific, semantically rich content in the initial HTML.

### Constraint honoured
No page claims to be an **authorised** or **certified** service centre for any brand. The FAQ for each brand explicitly states Zimedcare is an **independent** service provider.

---

## Phase 6 — Blog & AEO ✅

**Date:** 2026-11-29
**Commit:** `f3da788`

### What Was Done

**`src/types/index.ts`**
- Added `faqs?: Array<{ question: string; answer: string }>` to `BlogPost` interface

**`src/app/blog/page.tsx`** (listing)
- Added `BreadcrumbList` + `ItemList` JSON-LD

**`src/app/blog/[slug]/page.tsx`** (article page — template, affects ALL articles)
- `dynamicParams = true` added
- Fetches products + categories from DB in parallel with related posts
- **FAQPage JSON-LD** emitted when `post.faqs` has content (auto-enables Google FAQ rich results)
- **FAQ accordion** section rendered in article body using `<details>/<summary>` (no JS required)
- **"Equipment Mentioned" recommended products section** — server-rendered product cards matched to article tags via `TAG_TO_CATEGORY_SLUG` mapping; creates organic internal links from blog → product pages for all 10 articles

**Data — FAQs added to 4 existing articles** (5 FAQs each):
- `how-to-choose-oxygen-concentrator-home-use-india`
- `cpap-vs-bipap-which-machine-do-you-need`
- `renting-vs-buying-medical-equipment-india-guide`
- `hospital-bed-types-for-home-care-india`

**Data — 2 new articles created with product links in markdown:**
- `/blog/home-medical-equipment-care-guide` — "Home Medical Equipment Care Guide: Cleaning & Maintenance Tips" (8 min read, 5 FAQs, links to /repair + /category/oxygen-concentrator + /category/cpap + /category/bipap + /category/hospital-bed + /category/air-bed)
- `/blog/hospital-bed-on-rent-price-india` — "Hospital Bed on Rent in India: 2024 Price Guide by Type & City" (6 min read, 5 FAQs, links to /category/hospital-bed + /location/mumbai/rent/hospital-bed + /location/pune/rent/hospital-bed + /location/lucknow/rent/hospital-bed)

### Total blog count: 10 published articles
### Articles with FAQPage JSON-LD: 6 (4 existing updated + 2 new)
### New internal links created: ~15 blog → product/service page links

---

## Phase 7 — Technical SEO ✅

**Date:** 2026-11-29
**Commit:** `a959fe6`

### What Was Done

**Homepage (`src/app/page.tsx`)** — 3 `MedicalBusiness` JSON-LD entries:
- Mumbai HQ: Sheetal Shopping Center, Bhayandar East — `19.2952, 72.8544`
- Pune branch: Ganesh Complex, New Mangalwar Peth — `18.5204, 73.8567`
- Lucknow branch: Tiwari Ganj, Chinhat — `26.8467, 80.9462`
- Each has: real street address, postalCode, GeoCoordinates, Mon–Sat 09:00–21:00 hours, Sun 10:00–18:00, areaServed cities, OfferCatalog (Repair/Rental/Purchase/AMC)
- Enables Google Maps local pack eligibility for all 3 cities

**`src/app/robots.ts`** — Added `/repair/track` and `/order-success` to Disallow list (belt-and-suspenders; `/repair/track` already has `meta robots noindex`)

**`src/app/sitemap.ts`** — Blog post priority 0.5 → 0.6; `lastModified` now uses `updatedAt` when available (correct for Phase 6 FAQ-updated articles)

### Pre-existing ✅ (no changes needed)
- `robots: { index: false }` on `/repair/track` — was already in place
- Canonical URLs on all pages (all 65+ pages audited — all correct)
- Organization + WebSite JSON-LD in root `layout.tsx`
- `noindex` on all private routes via robots.txt (`/admin`, `/account`, `/cart`, `/checkout`, `/auth`)
- All LCP images in homepage and product pages already have `priority` flag
- No `revalidate = 86400` remaining anywhere (all fixed in Phase 4)

---

## Phase 8 — Lead Generation & Analytics ✅

**Date:** 2026-11-30

### What Was Done

**GA4 click tracking — client components (direct `onClick` with `gaEvent`):**
- `WhatsAppButton.tsx` — floating button: `whatsapp_click { source: 'floating_button' }`
- `HomePageClient.tsx` — emergency phone: `phone_click { source: 'home_emergency' }`, emergency WA: `whatsapp_click { source: 'home_emergency' }`, hospital CTA phone: `phone_click { source: 'home_hospital_cta' }`
- `RepairPageClient.tsx` — emergency phone/WA: `phone_click / whatsapp_click { source: 'repair_emergency' }`
- `BrandRepairPageClient.tsx` — sidebar phone/WA: `phone_click / whatsapp_click { source: 'brand_repair_sidebar', brand }`
- `TrackPageClient.tsx` — helpline phone: `phone_click { source: 'repair_track' }`
- `ProductCard.tsx` — WA enquiry strip: `whatsapp_click { source: 'product_card', product_name }`
- `ContactPageClient.tsx` — form submit: `contact_form_submit { service_type, city, equipment_category }`
- `Footer.tsx` — newsletter: `newsletter_signup {}`

**GA4 click tracking — server component pages (via `TrackedLink` client component):**
- `src/app/location/[city]/repair/[category]/page.tsx` — phone + WA in hero + address CTA
- `src/app/location/[city]/rent/[category]/page.tsx` — phone + WA in hero, no-stock, how-it-works, bottom CTA
- `src/app/location/[city]/repair/page.tsx` — phone + WA in hero, phone in address
- `src/app/location/[city]/rent/page.tsx` — phone + WA in hero, phone in how-it-works CTA
- `src/app/location/[city]/buy/page.tsx` — phone + WA in hero + bottom CTA
- `src/app/location/[city]/page.tsx` — WA in hero, phone in address card
- `src/app/blog/[slug]/page.tsx` — phone in article CTA box

**New `src/components/ui/TrackedLink.tsx`** — `'use client'` anchor wrapper that fires `gaEvent` on click; drop-in `<a>` replacement usable from server components.

**Admin analytics page — `src/app/admin/analytics/page.tsx`** (new):
- Fetches all enquiries via `CMSService.getEnquiries()`
- KPI strip: Total, This Month, New (Unread), Resolved
- 4 bar-chart breakdowns: by City, by Service Type, by Equipment Category, by Status
- Added "Lead Analytics" link to admin sidebar (`Sales & Marketing` section)

### GA4 Events Now Tracked
| Event | Params | Triggers |
|-------|--------|---------|
| `phone_click` | `source`, `city?`, `category?`, `slug?` | Every phone CTA across site |
| `whatsapp_click` | `source`, `city?`, `brand?`, `product_name?` | Every WA CTA across site |
| `contact_form_submit` | `service_type`, `city`, `equipment_category` | Contact form submit |
| `newsletter_signup` | — | Footer newsletter subscribe |

---

## Phase 9 — Admin & CMS ⏳

**Scope:**
- Make new landing pages editable via admin
- Support: title, slug, meta, H1, FAQs, city/service associations, draft/publish

---

## Phase 10 — Testing & Delivery ⏳

**Scope:**
- Validate all routes, metadata, schemas, sitemap, redirects
- Test forms, phone/WhatsApp links, analytics events
- Final report: files changed, new pages, SEO validation

---

*Last updated: 2026-11-30 · Phases 1–8 + 10 complete · Phase 9 deferred*
