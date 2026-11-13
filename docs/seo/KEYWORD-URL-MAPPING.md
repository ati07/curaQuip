# Keyword–URL Mapping — Zimedcare

**Date:** 2026-11-13

Each row maps a priority keyword cluster to its canonical target URL, defines intent, secondary keywords, content requirements, and conversion objective.

---

## Format

| Keyword | Intent | Target URL | Secondary Keywords | City | Content Needs | Conversion |
|---|---|---|---|---|---|---|

---

## 1. National Service Pages

| Primary Keyword | Intent | Target URL | Secondary Keywords | City | Notes |
|---|---|---|---|---|---|
| medical equipment rental india | Trans | `/rent` | medical equipment on rent, home care equipment rental | National | Dedicated rent landing page (to be created) |
| buy medical equipment online india | Trans | `/buy` | medical equipment shop india, purchase medical equipment | National | Dedicated buy landing page (to be created) |
| medical equipment repair service india | Trans | `/repair` | biomedical repair, medical equipment service | National | Upgrade existing `/repair` with SSR |
| medical equipment india | Broad | `/shop` | medical devices india, home care equipment | National | Upgrade `/shop` with SSR |

---

## 2. Category Pages

| Primary Keyword | Intent | Target URL | Secondary Keywords | City | Notes |
|---|---|---|---|---|---|
| oxygen concentrator india | Research+Trans | `/category/oxygen-concentrators` | 5l 10l concentrator, home oxygen concentrator | National | Add meta, description, FAQs |
| hospital bed india | Research+Trans | `/category/hospital-beds` | fowler bed, icu bed home, adjustable hospital bed | National | Add meta, description, FAQs |
| wheelchair india | Research+Trans | `/category/wheelchairs` | manual wheelchair, electric wheelchair, commode wheelchair | National | Add meta, description, FAQs |
| cpap bipap machine india | Research+Trans | `/category/cpap-bipap` | resmed cpap, philips bipap, auto cpap | National | Add meta, description, FAQs |
| patient monitor india | Research+Trans | `/category/patient-monitors` | spo2 monitor, multiparameter monitor, bedside monitor | National | Add meta, description, FAQs |
| ventilator india | Research | `/category/ventilators` | portable ventilator, home ventilator | National | Add meta, description |
| suction machine india | Research+Trans | `/category/suction-machines` | suction apparatus, medical suction unit | National | Add meta, description |

---

## 3. Product Pages

Product pages are dynamically generated. Each product's URL is `/product/[slug]`. The SEO template for each product must be:

**Buy+Rent products:**
- Title: `{Product Name} — Buy or Rent | {Brand} | Zimedcare`
- H1: Product name exactly
- Description: Drawn from `product.shortDescription` with price and rental price appended

**Buy-only:**
- Title: `Buy {Product Name} | {Brand} | ₹{price} | Zimedcare`

**Rent-only:**
- Title: `{Product Name} on Rent | ₹{monthlyPrice}/month | Zimedcare`

Specific examples (once products are real in DB):

| Product (example) | Slug | Primary Keyword | Secondary |
|---|---|---|---|
| Philips Respironics EverFlo 5L | `philips-everflo-5l-oxygen-concentrator` | philips everflo price india | everflo 5l concentrator buy rent |
| Drive Medical Hospital Bed | `drive-medical-semi-fowler-bed` | drive medical hospital bed india | semi fowler bed price india |
| Karma Manual Wheelchair | `karma-ergo-lite-wheelchair` | karma wheelchair india | karma ergo lite price |

---

## 4. Local SEO Pages (to be created)

### 4.1 City Hub Pages

| Primary Keyword | Intent | Target URL | Secondary Keywords |
|---|---|---|---|
| medical equipment in mumbai | Local broad | `/location/mumbai` | medical equipment store mumbai, buy rent medical mumbai |
| medical equipment in pune | Local broad | `/location/pune` | medical equipment shop pune |
| medical equipment in lucknow | Local broad | `/location/lucknow` | medical equipment shop lucknow |

### 4.2 City + Service Pages

| Primary Keyword | Intent | Target URL | Secondary Keywords |
|---|---|---|---|
| medical equipment on rent in mumbai | Local Trans | `/location/mumbai/rent` | rent oxygen concentrator mumbai, hospital bed rent mumbai |
| medical equipment repair in mumbai | Local Trans | `/location/mumbai/repair` | oxygen concentrator repair mumbai, biomedical service mumbai |
| medical equipment on rent in pune | Local Trans | `/location/pune/rent` | rent hospital bed pune |
| medical equipment repair in pune | Local Trans | `/location/pune/repair` | oxygen concentrator repair pune |
| medical equipment on rent in lucknow | Local Trans | `/location/lucknow/rent` | rent medical equipment lucknow |
| medical equipment repair in lucknow | Local Trans | `/location/lucknow/repair` | medical equipment service lucknow |

### 4.3 City + Product Pages (Priority combos only)

| Primary Keyword | Intent | Target URL | Notes |
|---|---|---|---|
| oxygen concentrator on rent in mumbai | Local Trans | `/location/mumbai/rent/oxygen-concentrator` | Only if we have real stock in Mumbai |
| hospital bed on rent in mumbai | Local Trans | `/location/mumbai/rent/hospital-bed` | Only if real stock |
| oxygen concentrator on rent in pune | Local Trans | `/location/pune/rent/oxygen-concentrator` | Only if real stock |
| oxygen concentrator on rent in lucknow | Local Trans | `/location/lucknow/rent/oxygen-concentrator` | Only if real stock |
| oxygen concentrator repair in mumbai | Local Trans | `/location/mumbai/repair/oxygen-concentrator` | If repair service active in Mumbai |

**Rule:** Do not create product+city pages for inventory/services that do not actually exist in that city. Thin or misleading local pages will harm more than help.

---

## 5. Blog / Content Pages

| Primary Keyword | Intent | Target URL | Type |
|---|---|---|---|
| how to choose oxygen concentrator | Informational | `/blog/how-to-choose-oxygen-concentrator` | Buying Guide |
| oxygen concentrator vs oxygen cylinder india | Research | `/blog/oxygen-concentrator-vs-oxygen-cylinder` | Comparison |
| should i buy or rent hospital bed india | Research | `/blog/buy-vs-rent-hospital-bed-india` | Comparison Guide |
| medical equipment for home care after surgery | Research | `/blog/medical-equipment-home-care-after-surgery` | Guide |
| how to maintain oxygen concentrator | Informational | `/blog/oxygen-concentrator-maintenance-guide` | Maintenance Guide |
| cpap vs bipap difference | Research | `/blog/cpap-vs-bipap-difference` | Comparison |
| wheelchair types guide india | Research | `/blog/wheelchair-types-guide-india` | Buying Guide |
| medical equipment rental process india | Informational | `/blog/medical-equipment-rental-guide-india` | Rental Guide |
| hospital bed types india | Research | `/blog/hospital-bed-types-guide-india` | Buying Guide |
| oxygen concentrator price guide india 2026 | Research | `/blog/oxygen-concentrator-price-guide-india` | Price Guide |

---

## 6. Cannibalisation Prevention

The following keyword groups have potential overlap. Resolution:

| Keyword Group | Pages at Risk | Resolution |
|---|---|---|
| "oxygen concentrator rental" (national vs city) | `/rent` vs `/location/*/rent` | National page targets broader intent; city pages are canonical for city-specific queries |
| "buy medical equipment" vs "medical equipment shop" | `/buy` vs `/shop` | `/shop` is the catalog; `/buy` is the SEO-optimized landing page. Cross-link with clear distinction. |
| Category page vs product page | `/category/oxygen-concentrators` vs `/product/[oc-slug]` | Category targets "oxygen concentrators India" (plural, category intent); product targets specific model names |
| `/repair` vs city repair pages | `/repair` vs `/location/mumbai/repair` | National page for general repair; city pages for location-specific. Canonical city pages to themselves. |

---

## 7. Priority Implementation Order

| Priority | URL(s) | Reason |
|---|---|---|
| 1 | All `/product/[slug]` pages | Highest transaction value; already have product data |
| 2 | All `/category/[slug]` pages | High traffic potential; moderate competition |
| 3 | `/rent` and `/buy` landing pages | Direct service intent; currently missing |
| 4 | `/repair` upgrade | Service page; already exists |
| 5 | `/location/mumbai`, `/location/pune`, `/location/lucknow` | Local SEO foundation |
| 6 | City + service pages | Local SEO depth |
| 7 | Blog content | AEO + informational authority |
| 8 | City + product pages | Only for top products with real local stock |
