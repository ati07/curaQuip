# SEO Strategy — Zimedcare Medical Equipment Marketplace

**Version:** 1.0  
**Date:** 2026-11-13

---

## 1. Strategic Overview

Zimedcare operates in a niche but high-value vertical: medical equipment for home care and hospitals in India. The platform serves three distinct user intents — Buy, Rent, and Repair — which must each have their own SEO strategy to avoid keyword cannibalization and to match the specific search intent of each audience.

The fundamental constraint is that this is a real, operational business with real products and real customers. All SEO activity must be grounded in actual inventory, real service coverage, and factual information.

---

## 2. Keyword Strategy by Intent

### 2.1 Transactional (Buy) Keywords

Target users who are ready to purchase.

**National:**
- buy oxygen concentrator online India
- hospital bed price India
- buy medical equipment online
- wheelchair price India
- CPAP machine price India
- medical equipment shop online India
- buy BiPAP machine India
- ICU bed for home use price

**Category-level:**
- oxygen concentrators for sale India
- hospital beds for sale
- patient monitoring systems price
- suction machine for home use
- ventilator price India

**Long-tail:**
- buy 5 litre oxygen concentrator online India
- electric hospital bed price India
- lightweight wheelchair price India
- portable oxygen concentrator for travel India

### 2.2 Rental Keywords

Target users who need equipment temporarily — post-surgery recovery, elderly care, short-term home care.

**National:**
- medical equipment on rent India
- oxygen concentrator on rent
- hospital bed on rent
- medical equipment rental near me
- rent medical equipment home care India
- wheelchair on rent
- CPAP machine on rent

**City-level (see Local SEO Strategy):**
- oxygen concentrator on rent in Mumbai
- hospital bed on rent in Pune
- medical equipment on rent in Lucknow

### 2.3 Repair & Service Keywords

Target users whose equipment has broken down or needs maintenance.

**National:**
- medical equipment repair service India
- oxygen concentrator repair
- hospital bed repair service
- CPAP BiPAP service and repair
- biomedical equipment maintenance
- medical equipment AMC India

**City-level:**
- oxygen concentrator repair in Mumbai
- medical equipment repair service Pune
- biomedical technician Lucknow

### 2.4 Informational / Research Keywords

Target users early in the decision journey — these build trust and feed AEO.

- how to choose an oxygen concentrator
- oxygen concentrator vs oxygen cylinder
- hospital bed types comparison
- how long can you rent medical equipment
- what is BiPAP vs CPAP
- medical equipment for home care after surgery
- oxygen concentrator maintenance tips
- how much does a hospital bed cost in India

### 2.5 Navigational Keywords

Users who already know Zimedcare:
- Zimedcare
- Zimedcare medical equipment
- Zimedcare repair

---

## 3. SEO Architecture by Page Type

### 3.1 Homepage (`/`)

**Primary intent:** Brand + discovery  
**Target keywords:** Zimedcare, medical equipment online India, medical equipment rental India  
**SEO Title:** Medical Equipment for Home Care India | Buy, Rent & Repair | Zimedcare  
**Meta Description:** Zimedcare offers certified medical equipment for home care — buy, rent, or repair hospital beds, oxygen concentrators, wheelchairs, CPAP machines and more. Delivery across India.

### 3.2 Product Pages (`/product/[slug]`)

**Primary intent:** Transactional  
**SEO Title template (buy+rent):** `{Name} — Buy or Rent | {Brand} | Zimedcare`  
**SEO Title template (buy only):** `Buy {Name} | {Brand} | ₹{price} | Zimedcare`  
**SEO Title template (rent only):** `{Name} on Rent | ₹{monthlyPrice}/month | Zimedcare`  
**Meta Description template:** `{shortDescription}. Available for purchase at ₹{salePrice} or rent from ₹{monthlyPrice}/month. Free delivery in India. Book now.`

Admin-managed overrides take precedence over templates.

### 3.3 Category Pages (`/category/[slug]`)

**Primary intent:** Category discovery  
**SEO Title template:** `{Category Name} — Buy & Rent Medical Equipment | Zimedcare`  
**Meta Description template:** `Explore {productCount} certified {category name} models available for purchase and rental in India. Compare prices, specifications, and book online.`

### 3.4 Buy Landing Page (`/buy`)

**Primary intent:** Transactional — purchase  
**SEO Title:** Buy Medical Equipment Online India | Hospital Beds, Oxygen Concentrators & More  
**Meta Description:** Shop certified medical equipment online. Buy hospital beds, oxygen concentrators, wheelchairs, CPAP machines and 100+ more devices. Free installation across India.

### 3.5 Rent Landing Page (`/rent`)

**Primary intent:** Transactional — rental  
**SEO Title:** Medical Equipment on Rent in India | Oxygen Concentrators, Hospital Beds & More  
**Meta Description:** Rent certified medical equipment for home care. Daily, monthly, and long-term rentals available. Free delivery, installation, and 24/7 support. Book online.

### 3.6 Repair Landing Page (`/repair`)

**Primary intent:** Service booking  
**SEO Title:** Medical Equipment Repair & Service in India | Doorstep Biomedical Engineers  
**Meta Description:** Book certified medical equipment repair services. Doorstep diagnosis and repair for oxygen concentrators, hospital beds, CPAP/BiPAP, and all home care devices.

### 3.7 Location Pages (`/location/[city]`)

**Primary intent:** Local transactional  
**SEO Title template:** `Medical Equipment in {City} — Buy, Rent & Repair | Zimedcare`  
**Meta Description template:** `Explore medical equipment available for sale, rental, and repair in {City}. Doorstep delivery, free installation, and 24/7 biomedical support.`

### 3.8 Blog/Articles (`/blog/[slug]`)

**Primary intent:** Informational  
**SEO Title:** `{Article Title} | Zimedcare Medical Guide`  
**Meta Description:** From article excerpt / first meaningful paragraph

---

## 4. On-Page SEO Standards

### 4.1 Title Tag Rules
- Max 60 characters (display) / 70 characters (absolute)
- Primary keyword near the start
- Brand suffix `| Zimedcare` on all pages
- No duplicate titles — sitemap validator to check
- Admin override always wins over auto-generated template

### 4.2 Meta Description Rules
- 140–160 characters
- Include primary keyword naturally
- Include a call to action (e.g., "Book now", "Compare prices", "Check availability")
- No duplicate descriptions — flag in admin SEO health panel
- Do not keyword-stuff

### 4.3 H1 Rules
- One H1 per page
- Product pages: product name exactly
- Category pages: category name + context ("Oxygen Concentrators — Buy & Rent")
- Service pages: primary service keyword

### 4.4 Heading Hierarchy
- H1: Page title / product name
- H2: Major sections (Specifications, Features, Rental Options, Reviews, Related Products)
- H3: Subsections within those
- Never skip heading levels

### 4.5 Crawlable Content
All content that should rank must be rendered in server-side HTML. This means:
- Product name, price, description, specifications, features — server-rendered
- Interactive elements (buy/rent switcher, gallery) — can be client components
- Reviews (for social proof signal) — render at least first 5 server-side
- FAQs — always server-rendered for AEO

---

## 5. Internal Linking Strategy

### 5.1 Linking Patterns

| From | To | Anchor Text Example |
|---|---|---|
| Product page | Category | "Explore all Oxygen Concentrators" |
| Product page | Related products | Product name |
| Product page | Repair service | "Book repair for {brand}" |
| Product page | City pages | "Available in Mumbai" |
| Category page | Products | Product name |
| Category page | Buying guide blog | "How to choose {category}" |
| Repair page | Product pages | "Shop {equipment type}" |
| Rent page | Category pages | "Rent {category}" |
| Blog article | Relevant product | Product name |
| Blog article | Category page | Category name |
| City page | Products in city | Product name |
| City page | Rent in city | "Rent in {city}" |
| Homepage | All major categories | Category name |

### 5.2 Rules
- Use descriptive anchor text — never "click here" or "learn more"
- Link to the most relevant canonical URL
- 3–8 internal links per page (product pages can have more via related products)
- Prioritize linking to pages you want to rank higher
- City pages should cross-link to each other (Mumbai → Pune → Lucknow)

---

## 6. Duplicate Content Prevention

### 6.1 Canonical Strategy
- Every public page has a self-referencing canonical URL
- Filter/sort variations of `/shop` (e.g., `?type=rent&brand=Philips`) point canonical to `/shop` or the relevant service page
- Product accessible at both `/product/slug` and any promotional URL canonicalizes to `/product/slug`

### 6.2 Indexing Controls
- Add `noIndex: boolean` to Product schema for products that should not be indexed (drafts, thin pages)
- `/search` page: `noindex, follow`
- `/wishlist` page: `noindex, follow`
- `/account/**`: `noindex, follow`
- `/admin/**`: disallowed in robots.txt + `noindex`
- `/checkout`, `/cart`: `noindex, follow`

### 6.3 Pagination
- If category pages implement pagination in future, use `rel=prev/next` or load-more (not infinite scroll) for crawlability

---

## 7. SEO Health Monitoring

### 7.1 Admin SEO Dashboard
Add to existing admin panel:
- Per-product SEO health: missing title, missing description, duplicate title, missing alt text
- Sitemap status: total URLs, last generated
- Indexing status (integrates with Search Console API if connected)

### 7.2 Search Console Integration
- Submit sitemap to Google Search Console on go-live
- Monitor: Coverage report, Performance, Core Web Vitals, Rich Results
- Alert on: 404 spikes, crawl errors, manual actions

### 7.3 Key Metrics to Track
- Organic sessions (GA4)
- Organic conversions: enquiries, orders, repair bookings
- Average position for target keywords
- Impressions and CTR by page type (product, category, city)
- Featured snippets and AI Overview appearances

---

## 8. Content Freshness Signals

- Product `updatedAt` timestamp is used in sitemap `lastModified` — keep this accurate
- Blog posts should show visible publish and update dates
- Category pages should update `lastModified` when product inventory changes
- Repair page should note last service date or technician count to signal freshness

---

## 9. What We Will NOT Do

- Create thousands of thin city × product × keyword permutation pages
- Generate AI-written product descriptions that are generic and unverifiable
- Add fake reviews or invented specifications
- Create doorway pages targeting minor keyword variations
- Use keyword-stuffed anchor text
- Create separate subdomains for each city
- Rewrite the application UI without a clear SEO/UX reason
