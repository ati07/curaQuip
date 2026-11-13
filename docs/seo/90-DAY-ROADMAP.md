# 90-Day SEO Roadmap — Zimedcare

**Start Date:** 2026-11-13  
**Goal:** Establish foundational SEO infrastructure, begin ranking for target keywords, build local presence in Mumbai, Pune, Lucknow.

---

## Week-by-Week Plan

---

### WEEK 1–2: Foundation (Technical SEO Core)
**Goal:** Get crawlable server-side HTML on every product and category page.

#### Week 1
- [ ] Convert `/product/[slug]/page.tsx` from `'use client'` to Server Component
  - Implement `generateMetadata` with product title/description templates
  - Move Product JSON-LD to server-rendered `<script>` tag
  - Add BreadcrumbList JSON-LD
  - Keep interactive elements (cart, wishlist, gallery tabs) as Client Component islands
- [ ] Convert `/category/[slug]/page.tsx` from `'use client'` to Server Component
  - Implement `generateMetadata`
  - Add Category BreadcrumbList JSON-LD
  - Keep filter UI as Client Component
- [ ] Add SEO fields to `Category` type and admin category form (`metaTitle`, `metaDescription`, `canonicalUrl`, `ogImage`)

#### Week 2
- [ ] Convert `/blog/[slug]/page.tsx` to Server Component + `generateMetadata` + Article JSON-LD
- [ ] Convert `/blog/page.tsx` to Server Component + `generateMetadata`
- [ ] Add `noIndex: boolean` to Product type (admin ProductForm toggle)
- [ ] Fix `robots.ts`: add `Disallow: /search` and `Disallow: /wishlist`
- [ ] Fix `sitemap.ts`: remove `/wishlist` from staticRoutes
- [ ] Add canonical URL to `generateMetadata` on all converted pages
- [ ] Deploy and verify with Google Search Console URL inspection tool

**Milestone 2 Deliverable:** Every product page, category page, and blog post now delivers server-rendered HTML with unique `<title>` and `<meta description>` to Googlebot.

---

### WEEK 3–4: Shop, Repair & FAQ Pages
**Goal:** Complete SSR conversion; add structured data to service pages.

#### Week 3
- [ ] Convert `/shop/page.tsx`: Create server shell with static metadata; keep filter/sort as Client Component
- [ ] Convert `/repair/page.tsx`: Server Component header + Client form; add Service JSON-LD
- [ ] Convert `/faq/page.tsx`: Server Component + FAQPage JSON-LD (pull FAQs from DB)
- [ ] Add `generateMetadata` to `/about`, `/contact` pages

#### Week 4
- [ ] Create `/buy` page — dedicated server-rendered Buy landing page with product listing
  - `generateMetadata` with buy intent keywords
  - Shows all purchasable products (SSR)
  - Links to individual products and category pages
- [ ] Create `/rent` page — dedicated server-rendered Rent landing page
  - `generateMetadata` with rental intent keywords
  - Shows all rentable products
  - Rental pricing highlights
- [ ] Submit updated sitemap to Google Search Console
- [ ] Submit sitemap to Bing Webmaster Tools

**Milestone 2 Deliverable:** All major public pages are server-rendered. `/buy` and `/rent` landing pages live.

---

### WEEK 5–6: Product SEO Depth
**Goal:** Enrich product pages with FAQs and deeper structured data.

#### Week 5
- [ ] Add `faqs: ProductFAQ[]` field to Product type and schema (JSONB, no migration needed)
- [ ] Add FAQ management UI to admin ProductForm (add/edit/delete questions)
- [ ] Update product page to render FAQs server-side + FAQPage JSON-LD
- [ ] Add `safetyInformation` and `usageInstructions` to product detail tabs (already in type, may not display)
- [ ] Audit all product image alt texts — add admin warning for missing alt text

#### Week 6
- [ ] Product SEO audit: run through all published products, check:
  - metaTitle filled (or acceptable auto-generated)
  - metaDescription filled (or acceptable auto-generated)
  - At least 1 image with alt text
  - At least 1 specification
  - Short description present
- [ ] Add Product AdditionalProperty to JSON-LD (specifications as PropertyValue)
- [ ] Add `Product.noIndex` to any thin/incomplete products to prevent indexing until they're ready
- [ ] Verify Product rich results in Google Rich Results Test for 5 products

**Milestone 3 Deliverable:** All live products have crawlable SEO-optimized pages with FAQ structured data.

---

### WEEK 7–8: Category SEO & Internal Linking
**Goal:** Category pages become meaningful SEO landing pages.

#### Week 7
- [ ] Add SEO content to all active categories via admin:
  - Unique `metaTitle` and `metaDescription` for each category
  - `longDescription` (2–3 paragraphs about the category, e.g., "About Oxygen Concentrators")
  - 3–5 FAQs per category
- [ ] Add FAQPage JSON-LD to category pages
- [ ] Update category page template to render `longDescription` server-side above product grid

#### Week 8
- [ ] Implement systematic internal linking:
  - Product → Category (breadcrumb + "View all in [category]" link)
  - Product → Related products (by category)
  - Product → Repair service (by equipment type)
  - Category → Blog buying guide (if article exists)
- [ ] Add "Related Categories" section to category pages
- [ ] Verify breadcrumbs render correctly and BreadcrumbList JSON-LD is valid

**Milestone 3 Deliverable:** Category pages are rich, unique pages targeting category-level keywords with internal link structure.

---

### WEEK 9–10: Local SEO — Mumbai, Pune, Lucknow
**Goal:** City-specific landing pages live and indexed.

#### Week 9
- [ ] Create `src/data/cities.ts` with Mumbai, Pune, Lucknow configs
  - deliveryAreas, popularProducts, repairEquipment, FAQs per city
  - Verify all data is factually accurate for real service coverage
- [ ] Create `/location/[city]/page.tsx` — city hub Server Component
- [ ] Create `/location/[city]/rent/page.tsx` — city rental page
- [ ] Create `/location/[city]/repair/page.tsx` — city repair page
- [ ] Add all city URLs to sitemap

#### Week 10
- [ ] Add LocalBusiness JSON-LD to city hub pages (only for real service areas)
- [ ] Add Service JSON-LD to city repair pages
- [ ] Populate `delivery.serviceableLocations` on products for the 3 cities
- [ ] Cross-link: Product pages → relevant city pages ("Available for rent in Mumbai")
- [ ] Cross-link: City pages ↔ city pages (Mumbai → Pune → Lucknow sidebar links)
- [ ] Set up Google Business Profile (if not already done)

**Milestone 5 Deliverable:** 9 city-specific pages live (3 cities × 3 page types), all server-rendered with structured data.

---

### WEEK 11–12: Blog Content & AEO
**Goal:** First wave of blog content published and indexed.

#### Week 11
- [ ] Convert blog pages to SSR (already planned in Week 3; verify complete)
- [ ] Add Article JSON-LD to blog post pages
- [ ] Add author bio field to blog admin form
- [ ] Publish articles:
  - "Oxygen Concentrator Buying Guide India 2026"
  - "Complete Guide to Renting Medical Equipment in India"
  - "Oxygen Concentrator vs Oxygen Cylinder India"
- [ ] Link from relevant product and category pages to new articles

#### Week 12
- [ ] Publish articles:
  - "Post-Surgery Home Care Equipment Checklist India"
  - "CPAP vs BiPAP: Differences Explained"
- [ ] Add FAQs to `/faq` page via admin — ensure FAQPage JSON-LD covers all categories
- [ ] Implement `llms.txt` at domain root
- [ ] Google Analytics 4: install and configure GA4 with key events (add_to_cart, purchase, repair_booking)

**Milestone 6 Deliverable:** AEO-optimized content published; analytics tracking key conversions.

---

## Key Performance Indicators (End of Day 90)

| Metric | Baseline (Day 0) | Target (Day 90) |
|---|---|---|
| Indexed pages | Unknown (CSR, likely few) | 50+ product pages indexed |
| Search Console impressions | Near zero (CSR pages) | 5,000+ monthly impressions |
| Average position (target keywords) | Not ranking | Top 20 for 10+ target keywords |
| Organic sessions | Baseline from GA4 | 15–30% increase |
| City page impressions | 0 (pages don't exist) | 500+ for Mumbai/Pune/Lucknow |
| Product rich results eligible | 0 | 20+ products passing Rich Results Test |

---

## Dependencies & Blockers

| Task | Dependency | Risk |
|---|---|---|
| Product FAQs | Admin must fill in product FAQ data | Medium — time investment from admin |
| Category SEO content | Admin must write category descriptions | Medium — content effort |
| City pages quality | Real service data for each city | High — do not publish until verified |
| Blog content | Writer must produce factual articles | High — requires operational knowledge |
| Google Search Console | Domain verification | Low — straightforward |
| GA4 events | GA4 Measurement ID | Low — needs account setup |

---

## What This Roadmap Does NOT Include

- Paid search (Google Ads) — out of scope for this organic roadmap
- Link building outreach — separate activity after on-page foundation is solid
- Social media content — separate from SEO
- Performance optimization beyond what's achieved via SSR switch — post-90-day
- Expanding beyond 3 cities — post-90-day
