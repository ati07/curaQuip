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
| 3 | New SEO Landing Pages | 🔄 In Progress | — |
| 4 | Product & Category SEO | ⏳ Pending | — |
| 5 | Brand Repair SEO | ⏳ Pending | — |
| 6 | Blog & AEO | ⏳ Pending | — |
| 7 | Technical SEO | ⏳ Pending | — |
| 8 | Lead Generation & Analytics | ⏳ Pending | — |
| 9 | Admin & CMS | ⏳ Pending | — |
| 10 | Testing & Delivery | ⏳ Pending | — |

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

**Critical Gaps:**
| # | Issue | Priority |
|---|-------|----------|
| 1 | Phone & WhatsApp clicks not tracked in GA4 | 🔴 Critical |
| 2 | `/repair/track` page not noindex'd | 🔴 Critical |
| 3 | Brand repair pages have no text content | 🔴 High |
| 4 | No `/location/{city}/buy` pages | 🔴 High |
| 5 | No "rent vs buy" comparison pages | 🟠 High |
| 6 | Blog posts don't link to product pages | 🟠 High |
| 7 | Contact form not tracked in GA4 | 🟠 Medium |
| 8 | No "How it Works" page | 🟠 Medium |

**Files audited:** All 65+ `src/app/**/page.tsx`, `src/data/cities.ts`, `src/app/sitemap.ts`, `src/app/robots.ts`, `src/lib/analytics.ts`, `src/components/layout/`

---

## Phase 2 — City SEO Optimization ✅

**Date:** 2026-11-29
**Commit:** `dd0f2c9`

### What Was Done

**`src/data/cities.ts`**
- Added `repairFaqs`, `rentFaqs`, `buyFaqs` fields to `CityConfig` interface
- Mumbai: 4 repair FAQs + 4 rent FAQs + 4 buy FAQs
- Pune: 4 repair FAQs + 4 rent FAQs + 4 buy FAQs
- Lucknow: 4 repair FAQs + 4 rent FAQs + 4 buy FAQs
- Lucknow coverage areas expanded from 8 to 10 (added Rajajipuram, Charbagh)
- Service-area cities (Delhi, Bangalore, etc.) unchanged — no false content added

**`src/app/location/[city]/page.tsx`** (city main page)
- Added WhatsApp CTA button in hero section
- "Buy Equipment" service card now links to `/location/{city}/buy` (was `/shop?type=buy`)

**`src/app/location/[city]/repair/page.tsx`** (city repair page)
- Added WhatsApp CTA alongside phone CTA in hero
- Added FAQ section at bottom with city-specific repair questions
- Added FAQPage JSON-LD schema (injected only when repairFaqs exist)
- Imported `ChevronRight`, `MessageCircle` icons

**`src/app/location/[city]/rent/page.tsx`** (city rent page)
- Added phone + WhatsApp CTAs in hero section
- Added FAQ section with city-specific rental questions
- Added FAQPage JSON-LD schema (injected only when rentFaqs exist)
- Imported `MessageCircle` icon

**`src/app/location/[city]/buy/page.tsx`** *(new file)*
- Full SSR page generated for all 8 cities via `generateStaticParams`
- Metadata: unique title + description per city using live product data
- Schemas: Service, ItemList, BreadcrumbList, FAQPage
- Trust strip: Certified Equipment, Free Delivery, Warranty, Post-Sale Support
- Product grid: category-grouped, up to 4 products per category
- FAQ accordion with city-specific buy questions
- CTA banner with phone + WhatsApp
- Internal links back to rent/repair/city pages

**`src/app/sitemap.ts`**
- Added `/location/{city}/buy` for all 8 cities (`priority: 0.6`)

### New URLs Created (8 total)
- `/location/mumbai/buy`
- `/location/pune/buy`
- `/location/lucknow/buy`
- `/location/delhi/buy`
- `/location/bangalore/buy`
- `/location/hyderabad/buy`
- `/location/chennai/buy`
- `/location/ahmedabad/buy`

---

## Phase 3 — New SEO Landing Pages 🔄

**Date:** 2026-11-29 (in progress)
**Scope:** City + category + service combo pages for high-intent hyperlocal keywords.

### Target Pages (proposed)
Only pages for real services in Mumbai, Pune, Lucknow:

| URL | Keyword target | Priority |
|-----|---------------|----------|
| `/mumbai/oxygen-concentrator-repair` | oxygen concentrator repair mumbai | 🔴 High |
| `/mumbai/oxygen-concentrator-rental` | oxygen concentrator on rent mumbai | 🔴 High |
| `/pune/oxygen-concentrator-repair` | oxygen concentrator repair pune | 🔴 High |
| `/lucknow/oxygen-concentrator-repair` | oxygen concentrator repair lucknow | 🟠 Medium |
| `/mumbai/bipap-machine-repair` | bipap machine repair mumbai | 🟠 Medium |
| `/pune/bipap-machine-rental` | bipap on rent pune | 🟠 Medium |
| `/lucknow/hospital-bed-rental` | hospital bed on rent lucknow | 🟠 Medium |
| `/lucknow/cpap-machine-rental` | cpap on rent lucknow | 🟡 Low |
| `/pune/hospital-bed-repair` | hospital bed repair pune | 🟡 Low |
| `/lucknow/nebulizer-repair` | nebulizer repair lucknow | 🟡 Low |

*(Updated as pages are created)*

---

## Phase 4 — Product & Category SEO ⏳

**Scope:**
- Enrich product descriptions, specifications, FAQs
- Improve category page content for top 8 categories
- Review `/shop` vs `/buy` overlap
- Accurate Product structured data

**Priority categories:** Oxygen Concentrators, BiPAP, CPAP, Hospital Beds, Portable Ventilators, Suction Machines, Air Beds, Nebulizers

---

## Phase 5 — Brand Repair SEO ⏳

**Scope:**
- Enrich `/repair/brand/[brand]` pages with text content
- Add common faults, models serviced, turnaround times
- Target brands: Philips, ResMed, DeVilbiss, BMC, Inogen, Nidek, Longfian

---

## Phase 6 — Blog & AEO ⏳

**Scope:**
- Ensure all articles have Article schema, author info, FAQ schema
- Internal links from blog → product pages
- Plan new articles: repair guides, comparison guides, buying guides

**Planned articles:**
- "Oxygen concentrator buying guide for India"
- "BiPAP vs CPAP — which is right for you?"
- "Hospital bed rental vs purchase: cost comparison"
- "How to care for medical equipment at home"

---

## Phase 7 — Technical SEO ⏳

**Scope:**
- Add `robots: { index: false }` to `/repair/track`
- Verify canonical URLs on all pages
- Sitemap accuracy check
- Breadcrumb schema on homepage
- Core Web Vitals / image optimization

---

## Phase 8 — Lead Generation & Analytics ⏳

**Scope:**
- Track phone link clicks with GA4 `gaEvent('phone_click', ...)`
- Track WhatsApp button clicks with GA4 `gaEvent('whatsapp_click', ...)`
- Track contact form submissions
- Track newsletter signups
- Admin analytics view: leads by city/service/page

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

*Last updated: 2026-11-29*
