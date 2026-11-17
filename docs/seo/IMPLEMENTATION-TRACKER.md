# SEO Implementation Tracker — Zimedcare

**Last Updated:** 2026-11-18  
**Status Key:** 🔴 Not Started | 🟡 In Progress | 🟢 Complete | ⏭️ Skipped/Deferred

---

## Milestone 1: Audit ✅

| Task | Status | Notes |
|---|---|---|
| Inspect existing repository | 🟢 Complete | 2026-11-13 |
| Analyze rendering strategy | 🟢 Complete | All public pages were `'use client'` — critical issue identified |
| Audit existing SEO implementation | 🟢 Complete | robots.ts, sitemap.ts, layout.tsx, structured data |
| Analyze product and category schema | 🟢 Complete | SEOMetadata field existed on Product only |
| Identify technical issues | 🟢 Complete | See CURRENT-SEO-AUDIT.md |
| Create CURRENT-SEO-AUDIT.md | 🟢 Complete | docs/seo/CURRENT-SEO-AUDIT.md |
| Create SEO-STRATEGY.md | 🟢 Complete | docs/seo/SEO-STRATEGY.md |
| Create AEO-STRATEGY.md | 🟢 Complete | docs/seo/AEO-STRATEGY.md |
| Create KEYWORD-RESEARCH.md | 🟢 Complete | docs/seo/KEYWORD-RESEARCH.md |
| Create KEYWORD-URL-MAPPING.md | 🟢 Complete | docs/seo/KEYWORD-URL-MAPPING.md |
| Create TECHNICAL-SEO-IMPLEMENTATION.md | 🟢 Complete | docs/seo/TECHNICAL-SEO-IMPLEMENTATION.md |
| Create LOCAL-SEO-STRATEGY.md | 🟢 Complete | docs/seo/LOCAL-SEO-STRATEGY.md |
| Create COMPETITOR-ANALYSIS.md | 🟢 Complete | docs/seo/COMPETITOR-ANALYSIS.md |
| Create CONTENT-STRATEGY.md | 🟢 Complete | docs/seo/CONTENT-STRATEGY.md |
| Create 90-DAY-ROADMAP.md | 🟢 Complete | docs/seo/90-DAY-ROADMAP.md |

---

## Milestone 2: SEO Foundation ✅

Commit: `1f9d780` — deployed to production 2026-11-13

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert product page to Server Component | 🟢 Complete | `src/app/product/[slug]/page.tsx` | |
| Add `generateMetadata` to product page | 🟢 Complete | `src/app/product/[slug]/page.tsx` | Auto-title: buy/rent/both variants; admin override wins |
| Move Product JSON-LD to server side | 🟢 Complete | `src/app/product/[slug]/page.tsx` | |
| Add BreadcrumbList JSON-LD to product page | 🟢 Complete | `src/app/product/[slug]/page.tsx` | |
| Add `generateStaticParams` to product page | 🟢 Complete | `src/app/product/[slug]/page.tsx` | 18 products pre-built as SSG |
| Convert category page to Server Component | 🟢 Complete | `src/app/category/[slug]/page.tsx` | |
| Add `generateMetadata` to category page | 🟢 Complete | `src/app/category/[slug]/page.tsx` | Admin SEO override + auto-template |
| Add BreadcrumbList JSON-LD to category page | 🟢 Complete | `src/app/category/[slug]/page.tsx` | |
| Add `generateStaticParams` to category page | 🟢 Complete | `src/app/category/[slug]/page.tsx` | All active categories pre-built |
| Add SEO fields to Category type | 🟢 Complete | `src/types/index.ts` | `seo?: SEOMetadata` |
| Convert blog post page to Server Component | 🟢 Complete | `src/app/blog/[slug]/page.tsx` | Fully server, no client island needed |
| Add `generateMetadata` to blog post | 🟢 Complete | `src/app/blog/[slug]/page.tsx` | |
| Add Article JSON-LD to blog posts | 🟢 Complete | `src/app/blog/[slug]/page.tsx` | |
| Add BreadcrumbList JSON-LD to blog posts | 🟢 Complete | `src/app/blog/[slug]/page.tsx` | |
| Convert blog listing to Server Component | 🟢 Complete | `src/app/blog/page.tsx` | Interactive tag/search in `BlogListClient.tsx` |
| Fix robots.ts: add /search and /wishlist | 🟢 Complete | `src/app/robots.ts` | |
| Fix sitemap: remove /wishlist | 🟢 Complete | `src/app/sitemap.ts` | |
| Add `noIndex` to Product type + admin | 🟢 Complete | `src/types/index.ts` + ProductForm | Checkbox in admin SEO section |
| Canonical URLs in all `generateMetadata` | 🟢 Complete | All converted pages | `alternates.canonical` on every page |
| ISR `revalidate = 3600` on all data pages | 🟢 Complete | product, category, blog pages | |

---

## Milestone 3: Product & Category SEO Depth ✅

Commit: `6ff7b0d` — deployed to production 2026-11-13

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Add `ProductFAQ` type | 🟢 Complete | `src/types/index.ts` | `{ id, question, answer }` |
| Add `faqs?: ProductFAQ[]` to Product type | 🟢 Complete | `src/types/index.ts` | |
| Add FAQ management to admin ProductForm | 🟢 Complete | `src/components/admin/ProductForm.tsx` | Add/remove questions inline |
| Add image alt text warning badge in admin | 🟢 Complete | `src/components/admin/ProductForm.tsx` | Amber badge on thumbnails missing alt |
| Add meta char-count hints in admin | 🟢 Complete | `src/components/admin/ProductForm.tsx` | Amber warning at 65/160 chars |
| FAQPage JSON-LD on product server page | 🟢 Complete | `src/app/product/[slug]/page.tsx` | Conditional (only if product.faqs exists) |
| Product AdditionalProperty in JSON-LD | 🟢 Complete | `src/app/product/[slug]/page.tsx` | Specs rendered as PropertyValue |
| Visible FAQ accordion on product page | 🟢 Complete | `src/components/product/ProductPageClient.tsx` | |
| Add `longDescription?: string` to Category | 🟢 Complete | `src/types/index.ts` | |
| Add `faqs?: ProductFAQ[]` to Category | 🟢 Complete | `src/types/index.ts` | |
| Add longDescription + SEO + FAQs to category admin | 🟢 Complete | `src/app/admin/categories/page.tsx` | Full management in modal |
| FAQPage JSON-LD on category server page | 🟢 Complete | `src/app/category/[slug]/page.tsx` | |
| Render category longDescription server-side | 🟢 Complete | `src/components/category/CategoryPageClient.tsx` | |
| Visible FAQ accordion on category page | 🟢 Complete | `src/components/category/CategoryPageClient.tsx` | |
| Convert /faq to Server Component + FAQPage JSON-LD | 🟢 Complete | `src/app/faq/page.tsx` | Pulled forward from Milestone 6; interactive state in `FAQPageClient.tsx` |

---

## Milestone 4: Buy, Rent & Repair Pages ✅

Commit: `b70116f` — deployed to production 2026-11-13

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert /repair to Server Component shell | 🟢 Complete | `src/app/repair/page.tsx` | Interactive form in `RepairPageClient.tsx` |
| Add `generateMetadata` to /repair | 🟢 Complete | `src/app/repair/page.tsx` | |
| Add Service JSON-LD to /repair | 🟢 Complete | `src/app/repair/page.tsx` | Includes OfferCatalog with 2 service tiers |
| Add BreadcrumbList JSON-LD to /repair | 🟢 Complete | `src/app/repair/page.tsx` | |
| Create `/repair/brand/[brand]` pages | 🟢 Complete | `src/app/repair/brand/[brand]/page.tsx` | Brand-specific repair pages with gallery viewer + repair form |
| Add `generateStaticParams` to brand repair page | 🟢 Complete | `src/app/repair/brand/[brand]/page.tsx` | Pre-renders all brand pages at build; ISR 1hr |
| Add Service + BreadcrumbList JSON-LD to brand page | 🟢 Complete | `src/app/repair/brand/[brand]/page.tsx` | Brand-scoped OfferCatalog with 4 service types |
| Add brand repair pages to sitemap | 🟢 Complete | `src/app/sitemap.ts` | Dynamic from DB; priority 0.75; weekly changefreq |
| Convert /shop to Server Component shell | 🟢 Complete | `src/app/shop/page.tsx` | Filter/sort in `ShopPageClient.tsx` |
| Add `generateMetadata` to /shop | 🟢 Complete | `src/app/shop/page.tsx` | Static metadata + canonical |
| Create /buy landing page | 🟢 Complete | `src/app/buy/page.tsx` | ISR, server-rendered; ItemList JSON-LD |
| Create /rent landing page | 🟢 Complete | `src/app/rent/page.tsx` | ISR, server-rendered; ItemList JSON-LD |
| Add /buy and /rent to sitemap | 🟢 Complete | `src/app/sitemap.ts` | |

---

## Milestone 4b: Static Pages Metadata ✅

Commit: `b9ac881` — deployed to production 2026-11-13

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert /about to Server Component + `generateMetadata` | 🟢 Complete | `src/app/about/page.tsx` | Added Organization JSON-LD; fixed stale `/products` link |
| Convert /contact to Server Component + `generateMetadata` | 🟢 Complete | `src/app/contact/page.tsx` | Interactive form in `ContactPageClient.tsx` |

---

## Milestone 5: Local SEO 🔴

**Blocker:** Do not create city pages until real service coverage data is confirmed. Fake cities = NAP inconsistency = penalty risk.

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Confirm real service cities with operations team | 🔴 Not Started | — | **Prerequisite for all below** |
| Create `src/data/cities.ts` config | 🔴 Not Started | `src/data/cities.ts` | deliveryAreas, popularProducts, FAQs per city |
| Create `/location/[city]/page.tsx` | 🔴 Not Started | New page | City hub — Server Component |
| Create `/location/[city]/rent/page.tsx` | 🔴 Not Started | New page | |
| Create `/location/[city]/repair/page.tsx` | 🔴 Not Started | New page | |
| Add LocalBusiness JSON-LD to city hub pages | 🔴 Not Started | City hub page | Only for real service areas |
| Add Service JSON-LD to city repair pages | 🔴 Not Started | City repair page | |
| Add city URLs to sitemap | 🔴 Not Started | `src/app/sitemap.ts` | |
| Populate `serviceableLocations` on products | 🔴 Not Started | Admin + products | Requires real data per product |
| Cross-link products → city pages | 🔴 Not Started | product page template | |
| Set up Google Business Profile | 🔴 Not Started | Google (external) | Needed for local pack ranking |

---

## Milestone 6: AEO & Content 🟡

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert /faq to Server Component + FAQPage JSON-LD | 🟢 Complete | `src/app/faq/page.tsx` | Done early in Milestone 3 |
| Add author bio field to blog admin form | 🔴 Not Started | BlogForm.tsx | Improves E-E-A-T signals |
| Add `updatedAt` to BlogPost display | 🔴 Not Started | blog post page | Shows freshness to Googlebot |
| Create `/llms.txt` route | 🟢 Complete | `src/app/llms.txt/route.ts` | Static route; company summary + all key page links |
| Publish: "Oxygen Concentrator Buying Guide India 2026" | 🔴 Not Started | Admin CMS | Content task |
| Publish: "Complete Guide to Renting Medical Equipment" | 🔴 Not Started | Admin CMS | Content task |
| Publish: "Oxygen Concentrator vs Oxygen Cylinder India" | 🔴 Not Started | Admin CMS | Content task |
| Publish: "Post-Surgery Home Care Equipment Checklist" | 🔴 Not Started | Admin CMS | Content task |
| Publish: "CPAP vs BiPAP: Differences Explained" | 🔴 Not Started | Admin CMS | Content task |

---

## Milestone 7: Performance & Monitoring 🔴

External actions and verification tasks — these are the ones that **actually show results** in Search Console.

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Install GA4 via `next/script` | 🔴 Not Started | `src/app/layout.tsx` | Needs GA4 Measurement ID from user |
| Configure GA4 events (cart, purchase, repair) | 🔴 Not Started | Client components | `add_to_cart`, `purchase`, `repair_booking_submit` |
| Submit sitemap to Google Search Console | 🔴 Not Started | External | Do immediately — sitemap is live at `/sitemap.xml` |
| Submit sitemap to Bing Webmaster Tools | 🔴 Not Started | External | |
| Verify domain in Google Search Console | 🔴 Not Started | External | DNS TXT record via Vercel |
| Run Lighthouse on product, category, /buy, /rent, /repair | 🔴 Not Started | External | Post-SSR switch — LCP should be significantly better |
| Run Rich Results Test on 5 products | 🔴 Not Started | External | Verify Product + FAQPage JSON-LD valid |
| Run Rich Results Test on /repair | 🔴 Not Started | External | Verify Service JSON-LD |
| Run Rich Results Test on /faq | 🔴 Not Started | External | Verify FAQPage JSON-LD |
| Run Core Web Vitals check | 🔴 Not Started | External | |
| Admin SEO health dashboard | 🔴 Not Started | Admin | Low priority — nice-to-have |

---

## What's Done vs. What's Left — Summary

### ✅ Completed (all code merged to `main`, deployed to Vercel)

| Area | What was done |
|---|---|
| Product pages | Server Component, `generateMetadata`, Product + BreadcrumbList + FAQPage JSON-LD, ISR, `generateStaticParams` |
| Category pages | Server Component, `generateMetadata`, BreadcrumbList + FAQPage JSON-LD, longDescription, ISR |
| Blog pages | Server Component, `generateMetadata`, Article + BreadcrumbList JSON-LD, ISR |
| /faq | Server Component, static metadata, FAQPage JSON-LD for all active FAQs |
| /repair | Server Component shell, `generateMetadata`, Service + BreadcrumbList JSON-LD |
| /shop | Server Component shell, `generateMetadata`, canonical |
| /buy | New page, ISR, `generateMetadata`, ItemList + BreadcrumbList JSON-LD |
| /rent | New page, ISR, `generateMetadata`, ItemList + BreadcrumbList JSON-LD |
| Sitemap | /buy and /rent added; /wishlist removed |
| Robots | /search and /wishlist disallowed |
| Admin | Product FAQ management, noIndex toggle, meta char-count hints, alt-text badge |
| Admin | Category longDescription, SEO meta fields, FAQ management |

### 🔴 Not Started (prioritised)

| Priority | Task | Effort |
|---|---|---|
| **P1** | Submit sitemap to Google Search Console | 10 min (external) |
| **P1** | Verify domain in Search Console (DNS TXT via Vercel) | 15 min (external) |
| **P1** | Run Rich Results Test on products + /repair + /faq | 30 min (external) |
| ~~**P2**~~ | ~~Add `generateMetadata` to /about and /contact~~ | ~~Done~~ |
| **P2** | GA4 install + events | 2 hours (code, needs Measurement ID) |
| ~~**P2**~~ | ~~Create `/llms.txt` route~~ | ~~Done~~ |
| **P3** | Author bio + `updatedAt` on blog admin | 2–3 hours (code) |
| **P3** | Blog content publishing (5 articles) | Days (content) |
| **P4** | Local SEO city pages | Needs real city data first |

---

## Change Log

| Date | Milestone | Commit | Notes |
|---|---|---|---|
| 2026-11-13 | Milestone 1 | — | Full repository audit + 11 SEO docs created |
| 2026-11-13 | Milestone 2 | `1f9d780` | Product, category, blog SSR + metadata + JSON-LD |
| 2026-11-13 | Milestone 3 | `6ff7b0d` | FAQPage AEO, admin controls, /faq SSR |
| 2026-11-13 | Milestone 4 | `b70116f` | /repair + /shop metadata, /buy + /rent new pages |
| 2026-11-13 | Milestone 4b | `b9ac881` | /about + /contact metadata + Organization JSON-LD + /llms.txt |

---

## Notes

- **City pages (M5):** Do not create until operations confirms which cities Zimedcare actually services. Fake NAP data = ranking penalty.
- **Blog content (M6):** All articles must be medically reviewed before publishing. No AI-generated health claims without clinical review.
- **GA4 (M7):** Requires a GA4 Measurement ID (`G-XXXXXXXXXX`). Once provided, install is 30 minutes.
- **Search Console (M7):** Domain is already deployed on Vercel — DNS TXT verification is the fastest method. Do this first; it unblocks index monitoring for everything else.
