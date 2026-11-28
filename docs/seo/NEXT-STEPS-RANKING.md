# SEO Next Steps — Ranking Higher on Google

Last updated: 2026-11-15

## What's already done
- Technical SEO (metadata, JSON-LD, sitemap, GSC verified)
- City pages: Mumbai, Pune, Lucknow, Delhi, Bangalore, Hyderabad, Chennai, Ahmedabad
- Blog articles: 3 published (oxygen concentrator, CPAP vs BiPAP, rent vs buy)
- GA4 tracking + ecommerce events
- E-E-A-T: author bios, updatedAt, BlogPosting JSON-LD
- Product JSON-LD (Product, AggregateRating, Offer, FAQPage, BreadcrumbList) on /product/[slug]
- Category pages: ItemList JSON-LD added (each product listed with price + availability)
- Organization + WebSite (SiteLinks SearchBox) JSON-LD in root layout
- Ahrefs analytics tracking

---

## Remaining steps (priority order)

### 🟢 Priority 1 — Google Business Profile (1 hour, free, HIGHEST ROI)
- Go to business.google.com and create a listing for Zimedcare
- Category: "Medical Equipment Supplier"
- Phone: +91 7977336546, Email: info@zimedcare.com
- Add service areas: Mumbai, Pune, Lucknow
- Upload photos of equipment/office
- **Why:** Unlocks the Google Map Pack (3 local results shown above all organic results). Cannot appear there without GBP.

### 🔴 Priority 2 — Backlinks via free directory listings (2 hours, free)

**What is a backlink?** Another website linking to zimedcare.com. Google treats each link as a vote of trust. More votes from credible sites = higher ranking.

**NAP rule:** Keep Name, Address, Phone *identical* across every listing. Google cross-references these. Use: `Zimedcare Medical`, `+91 7977336546`, same address format everywhere.

#### Already listed ✓
- Justdial
- Sulekha
- IndiaMart
- TradeIndia
- Practo

#### High priority — do these next (15 min each, free)
- **Bing Places** (bingplaces.com) — Microsoft's GBP equivalent
- **Facebook Business Page** — high authority, shows in Google results
- **LinkedIn Company Page** — very high domain authority

#### Medical & healthcare specific
- **Lybrate** (lybrate.com) — medical supplier listings
- **1mg** — lists medical equipment suppliers
- **MedicalExpo India** — B2B medical equipment directory
- **ExportersIndia** — medical equipment category

#### India general directories
- **Yellowpages India** (yellowpages.in)
- **Hotfrog India** (hotfrog.in)
- **Cylex India** (cylex.in)
- **Asklaila** (asklaila.com)
- **Bizzduniya** — SME-focused

#### City-specific
- **MumbaiYellowPages** — for HQ
- **PuneYellowPages** — for Pune branch

#### Review platforms (also boost trust signals)
- **Trustpilot** — Google trusts it heavily
- **Google Reviews** — via GBP ✓

**Why:** Backlinks are the #1 ranking factor. Even 5–10 quality links jump rankings 20–30 positions.

### ✅ Priority 3 — More city pages *(done)*
Added Delhi, Bangalore, Hyderabad, Chennai, Ahmedabad in commit 9b06cac.

### ✅ Priority 4 — Product schema on product pages *(done)*
Product JSON-LD (Product, AggregateRating, Offer, FAQPage, BreadcrumbList) already on /product/[slug].
Category pages now also have ItemList JSON-LD listing all products with price + availability.

### 🟢 Priority 5 — Regular blog publishing (ongoing)
- Target: 1 article every 2 weeks
- High-value topics with real search volume:
  - "hospital bed on rent Mumbai"
  - "nebulizer machine rent India"
  - "suction machine for home use"
  - "wheelchair rental near me"
  - "pulse oximeter India buying guide"
  - "post-surgery home equipment checklist"
  - "hospital bed types for home care"
  - Common Oxygen Concentrator Problems and How to Identify Them: done
  - How Often Should You Service an Oxygen Concentrator?
  - Oxygen Concentrator Repair vs Replacement: Which Is Better?: done
  - Why Is My Oxygen Concentrator Not Producing Enough Oxygen?
  - How to Maintain an Oxygen Concentrator at Home
- **Why:** Topical authority — Google ranks sites that consistently publish relevant content.

### 🟢 Priority 6 — Page speed / Core Web Vitals
- Run site through PageSpeed Insights (pagespeed.web.dev)
- Fix any LCP, CLS, or FID issues flagged
- Already improved once (commit 84ddfb2) — monitor after new content is added

---

## Realistic timeline

| Milestone | Expected timeframe |
|---|---|
| Site indexed by Google | Already done (verify with site:zimedcare.com) |
| First keyword impressions in GSC | 2–4 weeks after publishing |
| Top 10 for local/niche keywords | 2–3 months with backlinks + GBP |
| Top 3 for target keywords | 4–6 months |
| Top 1 for competitive keywords | 6–12 months |

---

## Notes
- GBP + directory listings are the fastest path — do these before any code work.
- City pages and product schema are ready to build whenever — just ask Claude.
- Blog consistency matters more than volume — 1 quality article/2 weeks beats 10 articles once.
