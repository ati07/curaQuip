# SEO Implementation Tracker — Zimedcare

**Last Updated:** 2026-11-13  
**Status Key:** 🔴 Not Started | 🟡 In Progress | 🟢 Complete | ⏭️ Skipped/Deferred

---

## Milestone 1: Audit ✅

| Task | Status | Notes |
|---|---|---|
| Inspect existing repository | 🟢 Complete | 2026-11-13 |
| Analyze rendering strategy | 🟢 Complete | All public pages are 'use client' — critical issue |
| Audit existing SEO implementation | 🟢 Complete | robots.ts, sitemap.ts, layout.tsx, structured data |
| Analyze product and category schema | 🟢 Complete | SEOMetadata field exists on Product |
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
| Present findings for approval | 🟢 Complete | Awaiting user approval to begin implementation |

---

## Milestone 2: SEO Foundation

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert product page to Server Component | 🔴 Not Started | `src/app/product/[slug]/page.tsx` | P0 — highest priority |
| Add generateMetadata to product page | 🔴 Not Started | `src/app/product/[slug]/page.tsx` | Requires SSR conversion |
| Move Product JSON-LD to server side | 🔴 Not Started | `src/app/product/[slug]/page.tsx` | Currently client-side |
| Add BreadcrumbList JSON-LD to product page | 🔴 Not Started | `src/app/product/[slug]/page.tsx` | |
| Convert category page to Server Component | 🔴 Not Started | `src/app/category/[slug]/page.tsx` | P0 |
| Add generateMetadata to category page | 🔴 Not Started | `src/app/category/[slug]/page.tsx` | |
| Add SEO fields to Category type | 🔴 Not Started | `src/types/index.ts` | Add seo?: SEOMetadata |
| Add SEO fields to category admin form | 🔴 Not Started | Admin category form | |
| Convert blog post page to Server Component | 🔴 Not Started | `src/app/blog/[slug]/page.tsx` | |
| Add generateMetadata to blog post | 🔴 Not Started | `src/app/blog/[slug]/page.tsx` | |
| Add Article JSON-LD to blog posts | 🔴 Not Started | `src/app/blog/[slug]/page.tsx` | |
| Convert blog listing to Server Component | 🔴 Not Started | `src/app/blog/page.tsx` | |
| Fix robots.ts: add /search and /wishlist | 🔴 Not Started | `src/app/robots.ts` | |
| Fix sitemap: remove /wishlist | 🔴 Not Started | `src/app/sitemap.ts` | |
| Add noIndex to Product type + admin | 🔴 Not Started | `src/types/index.ts` | |
| Canonical URLs in all generateMetadata | 🔴 Not Started | All page files | |

---

## Milestone 3: Product & Category SEO Depth

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Add faqs field to Product type | 🔴 Not Started | `src/types/index.ts` | |
| Add FAQ management to admin ProductForm | 🔴 Not Started | ProductForm.tsx | |
| Render product FAQs server-side + FAQPage JSON-LD | 🔴 Not Started | product page | |
| Add Product AdditionalProperty to JSON-LD | 🔴 Not Started | product page | specs as PropertyValue |
| Audit and fix product image alt texts | 🔴 Not Started | Admin + products | |
| Add image alt text warning in admin | 🔴 Not Started | Admin SEO panel | |
| Add longDescription to Category type | 🔴 Not Started | `src/types/index.ts` | |
| Add FAQs to Category type | 🔴 Not Started | `src/types/index.ts` | |
| FAQPage JSON-LD on category pages | 🔴 Not Started | category page | |
| Render category longDescription server-side | 🔴 Not Started | category page | |

---

## Milestone 4: Buy, Rent & Repair Pages

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Create /buy landing page | 🔴 Not Started | `src/app/buy/page.tsx` | New page |
| Create /rent landing page | 🔴 Not Started | `src/app/rent/page.tsx` | New page |
| Convert /repair to Server Component | 🔴 Not Started | `src/app/repair/page.tsx` | |
| Add generateMetadata to /repair | 🔴 Not Started | `src/app/repair/page.tsx` | |
| Add Service JSON-LD to /repair | 🔴 Not Started | `src/app/repair/page.tsx` | |
| Convert /shop to Server Component shell | 🔴 Not Started | `src/app/shop/page.tsx` | |
| Add generateMetadata to /shop | 🔴 Not Started | `src/app/shop/page.tsx` | |
| Add /buy and /rent to sitemap | 🔴 Not Started | `src/app/sitemap.ts` | |

---

## Milestone 5: Local SEO

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Create src/data/cities.ts config | 🔴 Not Started | `src/data/cities.ts` | New file |
| Create /location/[city]/page.tsx | 🔴 Not Started | New page | Hub page |
| Create /location/[city]/rent/page.tsx | 🔴 Not Started | New page | |
| Create /location/[city]/repair/page.tsx | 🔴 Not Started | New page | |
| Add LocalBusiness JSON-LD to city pages | 🔴 Not Started | City hub page | |
| Add Service JSON-LD to city repair pages | 🔴 Not Started | City repair page | |
| Add city URLs to sitemap | 🔴 Not Started | `src/app/sitemap.ts` | |
| Populate serviceableLocations on products | 🔴 Not Started | Admin + products | Requires real data |
| Cross-link products to city pages | 🔴 Not Started | product page template | |
| Set up Google Business Profile | 🔴 Not Started | Google | External task |

---

## Milestone 6: AEO & Content

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Convert /faq to Server Component + FAQPage JSON-LD | 🔴 Not Started | `src/app/faq/page.tsx` | |
| Add author bio field to blog admin form | 🔴 Not Started | BlogForm.tsx | |
| Add updatedAt/faqs to BlogPost data schema | 🔴 Not Started | types + admin | |
| Create /llms.txt | 🔴 Not Started | `src/app/llms.txt/route.ts` | |
| Publish blog article: OC Buying Guide | 🔴 Not Started | Admin | Content task |
| Publish blog article: Rental Guide | 🔴 Not Started | Admin | Content task |
| Publish blog article: OC vs Oxygen Cylinder | 🔴 Not Started | Admin | Content task |
| Publish blog article: Post-Surgery Checklist | 🔴 Not Started | Admin | Content task |
| Publish blog article: CPAP vs BiPAP | 🔴 Not Started | Admin | Content task |

---

## Milestone 7: Performance & Monitoring

| Task | Status | File(s) | Notes |
|---|---|---|---|
| Install GA4 via next/script | 🔴 Not Started | layout.tsx | Needs GA4 Measurement ID |
| Configure GA4 events (cart, purchase, repair) | 🔴 Not Started | Client components | |
| Submit sitemap to Google Search Console | 🔴 Not Started | External | |
| Submit sitemap to Bing Webmaster Tools | 🔴 Not Started | External | |
| Run Lighthouse on 5 key pages | 🔴 Not Started | External | Post-SSR switch |
| Run Rich Results Test on 5 products | 🔴 Not Started | External | Post structured data |
| Run Core Web Vitals check | 🔴 Not Started | External | |
| Admin SEO health dashboard | 🔴 Not Started | Admin | Low priority |

---

## Change Log

| Date | Change | Author |
|---|---|---|
| 2026-11-13 | Audit complete, all documentation created | SEO Review |

---

## Notes

- **Before any code change:** Get user approval on the audit findings and implementation plan
- **City pages:** Do not create city pages until service coverage is confirmed as real
- **Blog content:** All articles must be factually reviewed before publishing
- **Never** add fake data, fake locations, or fake reviews
