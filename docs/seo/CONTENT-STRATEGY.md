# Content Strategy — Zimedcare Medical Equipment

**Version:** 1.0  
**Date:** 2026-11-13

---

## 1. Content Goals

1. **SEO:** Drive organic traffic through informational + product content
2. **AEO:** Be cited in AI search answers for medical equipment queries
3. **Trust:** Establish Zimedcare as an authoritative source for medical equipment guidance in India
4. **Conversion:** Convert informational traffic to enquiries, rentals, and purchases

---

## 2. Existing Content Infrastructure

The application has a fully functional blog/CMS:
- `BlogPost` model in Prisma with slug, status, publishedAt, data (JSONB)
- `/admin/blog` admin UI with new/edit/publish workflow
- `/blog` listing page and `/blog/[slug]` detail page
- Blog posts currently `'use client'` — need SSR conversion for SEO value

**Use this existing system.** Do not create another content management approach.

---

## 3. Content Pillars

### Pillar 1: Equipment Buying Guides

Target users in research phase considering a purchase. These become permanent reference pages.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Oxygen Concentrator Buying Guide India 2026 | how to choose oxygen concentrator india | `/blog/oxygen-concentrator-buying-guide-india` |
| Hospital Bed Buying Guide India | hospital bed types india price | `/blog/hospital-bed-buying-guide-india` |
| Wheelchair Buying Guide India | wheelchair types guide india | `/blog/wheelchair-buying-guide-india` |
| CPAP Machine Buying Guide India | how to choose cpap machine india | `/blog/cpap-machine-buying-guide-india` |
| Patient Monitor Buying Guide | patient monitor features india | `/blog/patient-monitor-buying-guide-india` |

### Pillar 2: Rental Guides

Target users who need equipment temporarily. High commercial intent.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Complete Guide to Renting Medical Equipment in India | medical equipment rental guide india | `/blog/medical-equipment-rental-guide-india` |
| How Long Should You Rent Medical Equipment? | how long to rent medical equipment | `/blog/how-long-to-rent-medical-equipment-india` |
| Renting vs Buying Medical Equipment: Which is Better? | rent vs buy medical equipment india | `/blog/rent-vs-buy-medical-equipment-india` |
| Oxygen Concentrator Rental Guide India | oxygen concentrator on rent india | `/blog/oxygen-concentrator-rental-guide-india` |
| Hospital Bed Rental Guide India | hospital bed on rent india | `/blog/hospital-bed-rental-guide-india` |

### Pillar 3: Product Comparisons

Target users choosing between options. High engagement, linkable assets.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Oxygen Concentrator vs Oxygen Cylinder India | oxygen concentrator vs oxygen cylinder | `/blog/oxygen-concentrator-vs-oxygen-cylinder-india` |
| CPAP vs BiPAP: Differences Explained | cpap vs bipap difference india | `/blog/cpap-vs-bipap-difference-india` |
| 5L vs 10L Oxygen Concentrator: Which Do You Need? | 5l vs 10l oxygen concentrator | `/blog/5l-vs-10l-oxygen-concentrator-comparison` |
| Manual vs Electric Wheelchair India | manual vs electric wheelchair india | `/blog/manual-vs-electric-wheelchair-india` |
| Manual vs Electric Hospital Bed | manual vs electric hospital bed india | `/blog/manual-vs-electric-hospital-bed-india` |

### Pillar 4: Maintenance & Repair Guides

Target users whose equipment needs servicing. Drives repair service enquiries.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Oxygen Concentrator Maintenance Guide | oxygen concentrator maintenance tips | `/blog/oxygen-concentrator-maintenance-guide` |
| How to Know If Your Oxygen Concentrator Needs Repair | oxygen concentrator not working symptoms | `/blog/oxygen-concentrator-repair-signs` |
| Medical Equipment Annual Maintenance Checklist | medical equipment amc india | `/blog/medical-equipment-annual-maintenance-checklist` |
| CPAP Machine Cleaning and Maintenance Guide | how to clean cpap machine india | `/blog/cpap-machine-cleaning-maintenance-guide` |

### Pillar 5: Post-Surgery & Home Care Guides

Target caregivers preparing for a family member's return from hospital. High empathy + urgency.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Post-Surgery Home Care Equipment Checklist India | home care equipment after surgery india | `/blog/post-surgery-home-care-equipment-checklist-india` |
| Setting Up a Home ICU: Equipment Guide India | home icu setup india | `/blog/home-icu-setup-equipment-guide-india` |
| Medical Equipment for Elderly Care at Home India | elderly care equipment india | `/blog/medical-equipment-elderly-care-india` |
| Stroke Recovery Equipment Guide India | stroke recovery equipment india | `/blog/stroke-recovery-equipment-guide-india` |

### Pillar 6: Local City Guides

Target city-specific buyers. Supports local SEO.

| Article Title | Primary Keyword | Target URL |
|---|---|---|
| Medical Equipment Rental Guide for Mumbai | medical equipment rental mumbai | `/blog/medical-equipment-rental-guide-mumbai` |
| Medical Equipment Services in Pune: Complete Guide | medical equipment pune | `/blog/medical-equipment-services-guide-pune` |
| Medical Equipment Rental in Lucknow | medical equipment rental lucknow | `/blog/medical-equipment-rental-lucknow` |

---

## 4. Content Quality Standards

### 4.1 Length Guidelines
- Buying guides: 1,500–3,000 words
- Comparison articles: 1,000–2,000 words
- Maintenance guides: 800–1,500 words
- Local city guides: 800–1,200 words
- FAQs: 150–300 words per FAQ, 5–10 FAQs per page

### 4.2 Content Structure (for AEO)
Every article must include:
- **Direct answer in first paragraph** — answer the primary question immediately
- **Clear H2/H3 structure** — use headers that could themselves be search queries
- **Bulleted/numbered lists** where sequential or comparative
- **Comparison tables** where multiple options exist
- **FAQ section** at the end (5–8 questions, with direct 2–4 sentence answers)
- **Internal links** to relevant products and service pages
- **CTA** — link to product, rent, or repair page as appropriate

### 4.3 Medical Content Disclaimer
All content covering health conditions, clinical use, or medical suitability must include:

> *This guide is for general informational purposes about medical equipment. Always consult a qualified medical professional for advice about your specific health needs and equipment requirements.*

### 4.4 E-E-A-T Requirements
- Every article must have a named author
- Author bio should include relevant experience or qualification
- Publication date shown in ISO format (`datePublished`)
- "Last updated" date shown when content is refreshed (`dateModified`)
- Sources cited where statistics or clinical claims are made

### 4.5 Factual Standards
- Prices shown must be real (pulled from actual product data or stated as "approximate range")
- Specifications must match real product data
- City coverage claims must reflect actual service territory
- Do not invent clinical benefits or medical claims

---

## 5. Blog Post Schema

The existing `BlogPost` type uses a JSONB `data` field. The data object should include:

```typescript
interface BlogPostData {
  title: string;
  slug: string;
  excerpt: string;
  content: string;             // HTML or Markdown
  coverImage?: string;
  author: {
    name: string;
    designation?: string;      // e.g., "Biomedical Engineer"
    bio?: string;
  };
  tags: string[];
  category: string;
  seo: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
    ogImage?: string;
    noIndex?: boolean;
  };
  publishedAt: string;         // ISO date string
  updatedAt?: string;          // ISO date string
  faqs?: { question: string; answer: string }[];  // For FAQPage JSON-LD
}
```

The `BlogForm.tsx` admin component should be updated to expose the `author`, `faqs`, `seo.noIndex`, and `updatedAt` fields.

---

## 6. Content Publishing Calendar (First 90 Days)

### Month 1 (Foundation)
Focus on highest-impact, most-searched topics.

| Week | Article | Pillar |
|---|---|---|
| Week 1 | Oxygen Concentrator Buying Guide India 2026 | Buying Guide |
| Week 2 | Complete Guide to Renting Medical Equipment in India | Rental Guide |
| Week 3 | Oxygen Concentrator vs Oxygen Cylinder India | Comparison |
| Week 4 | Post-Surgery Home Care Equipment Checklist India | Home Care |

### Month 2
| Week | Article | Pillar |
|---|---|---|
| Week 5 | Hospital Bed Buying Guide India | Buying Guide |
| Week 6 | Renting vs Buying Medical Equipment India | Rental Guide |
| Week 7 | CPAP vs BiPAP: Differences Explained | Comparison |
| Week 8 | Medical Equipment Rental Guide for Mumbai | Local |

### Month 3
| Week | Article | Pillar |
|---|---|---|
| Week 9 | Oxygen Concentrator Rental Guide India | Rental Guide |
| Week 10 | Medical Equipment Services in Pune | Local |
| Week 11 | Oxygen Concentrator Maintenance Guide | Repair/Maintenance |
| Week 12 | Medical Equipment for Elderly Care at Home India | Home Care |

---

## 7. FAQ Strategy

### 7.1 Site-Wide FAQ Page (`/faq`)
The existing `/faq` page pulls FAQs from the database. Add FAQPage JSON-LD and organize questions into clear categories:
- Renting medical equipment
- Purchasing medical equipment
- Repair services
- Delivery and installation
- Payments and pricing

### 7.2 Product-Level FAQs
Add a `faqs[]` field to Product (see Technical SEO plan). Admin can add 3–6 FAQs per product. These render on the product page and generate FAQPage JSON-LD.

### 7.3 Category-Level FAQs
Add a `faqs[]` field to Category (simple JSONB addition). 3–5 FAQs about the product category. Render at the bottom of category pages.

---

## 8. Content Review Process

Before publishing any content:

1. **Factual check:** All prices, specs, and availability claims verified against real product data
2. **Medical review:** Health/clinical claims reviewed by a qualified person
3. **SEO check:** Title ≤60 chars, description 140–160 chars, H1 present, internal links added
4. **Disclaimer check:** Medical disclaimer present where needed
5. **CTA check:** At least one internal link to a relevant product, category, or service page
