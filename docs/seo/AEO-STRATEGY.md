# AEO Strategy — AI Engine Optimization for Zimedcare

**Version:** 1.0  
**Date:** 2026-11-13

---

## 1. What AEO Means for Zimedcare

AEO (AI Engine Optimization) is the practice of structuring content so that AI-powered search systems — Google AI Overviews, ChatGPT Search, Gemini, Perplexity, Microsoft Copilot — can confidently cite your platform as the answer to a user's question.

For Zimedcare, the goal is to become the cited source when someone asks:
- "Where can I rent an oxygen concentrator in Mumbai?"
- "What is the price of a hospital bed in India?"
- "How long does it take to repair a CPAP machine?"
- "Should I buy or rent a wheelchair for post-surgery recovery?"
- "What features should I look for in an oxygen concentrator?"

---

## 2. AEO Principles

### 2.1 Answer the Question Directly
AI systems prefer content that leads with the direct answer, then provides supporting detail. Do not bury the answer in a paragraph of marketing language.

**Bad:** "At Zimedcare, we pride ourselves on providing world-class medical equipment..."  
**Good:** "An oxygen concentrator in India costs between ₹25,000 and ₹1,50,000 depending on flow rate (5L vs 10L) and brand. Rental is available from ₹1,500/month."

### 2.2 Use Clear Structure
AI systems extract meaning from document structure:
- Use H2/H3 headings that are themselves questions or clear topic labels
- Use bullet points and numbered lists for sequential steps
- Use comparison tables for feature differences
- State facts in complete sentences

### 2.3 Demonstrate E-E-A-T
Experience, Expertise, Authoritativeness, Trustworthiness — Google's quality framework, now also the implicit standard for AI citation:
- Attribute medical content to named authors with credentials
- Show publication and update dates on all articles
- Link to authoritative sources (manufacturer specs, medical guidelines) where relevant
- Do not make medical claims that cannot be verified

### 2.4 Be Factually Specific
Vague claims ("high quality", "best in class") are not cited by AI. Specific, verifiable facts are:
- Flow rate range: 1–5 LPM
- Weight: 6.8 kg
- Purity: ≥93%
- Warranty: 2 years
- Price: ₹32,000

---

## 3. Content Types for AEO

### 3.1 Product FAQ Sections

Every product page should include an FAQ section answering the most common questions about that specific product. These should be rendered server-side and marked up with FAQPage JSON-LD.

**Example for Oxygen Concentrator:**
- Q: What is the oxygen purity of this concentrator?
- Q: Is this oxygen concentrator suitable for home use?
- Q: How much does it cost to rent this oxygen concentrator per month?
- Q: Does this model come with a warranty?
- Q: Can I use this concentrator during a power cut?

FAQ answers must be factual and drawn from real product specifications. Do not invent answers.

### 3.2 Category FAQ Sections

Category pages should answer questions about the category, not the specific product:
- Q: What types of oxygen concentrators are available in India?
- Q: What is the difference between a 5L and 10L oxygen concentrator?
- Q: How do I choose the right oxygen concentrator for home care?

### 3.3 Service FAQs (Repair Page)

- Q: How long does medical equipment repair take?
- Q: What does a doorstep repair service include?
- Q: Is there a warranty on repaired equipment?
- Q: What medical equipment do you repair?

### 3.4 Buying Guides (Blog)

Comprehensive guides that AI systems can extract clear answers from:
- "Complete Guide to Renting Medical Equipment in India" — covers rental process, pricing, what's included, how to return
- "How to Choose an Oxygen Concentrator for Home Use" — covers flow rate, purity, power consumption, brands
- "Hospital Bed Buying Guide India" — manual vs electric, weight capacity, mattress, price ranges
- "CPAP vs BiPAP: Which is Right for You" — clinical differences, use cases, price comparison (note: consult your doctor)
- "Medical Equipment Maintenance Checklist" — practical guide

### 3.5 Comparison Pages

AI systems frequently answer "X vs Y" questions. Create comparison content:
- Oxygen Concentrator vs Oxygen Cylinder
- Renting vs Buying a Hospital Bed
- Manual vs Electric Wheelchair

---

## 4. Structured Data for AEO

### 4.1 FAQPage
Add to: product pages, category pages, repair page, FAQ page, buying guide blog posts.

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "How much does it cost to rent an oxygen concentrator?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Rental starts at ₹1,500 per month for a 5L concentrator and ₹2,500 per month for a 10L model. A refundable security deposit of ₹4,000 is required."
      }
    }
  ]
}
```

### 4.2 Product with AdditionalProperty
Specifications expressed as AdditionalProperty are machine-readable and cited in AI answers about product specs.

```json
{
  "@type": "Product",
  "additionalProperty": [
    { "@type": "PropertyValue", "name": "Flow Rate", "value": "1–5 LPM" },
    { "@type": "PropertyValue", "name": "Oxygen Purity", "value": "≥93%" }
  ]
}
```

### 4.3 Service
Repair page should include Service schema:

```json
{
  "@context": "https://schema.org",
  "@type": "Service",
  "name": "Medical Equipment Repair",
  "provider": { "@type": "Organization", "name": "Zimedcare" },
  "areaServed": ["Mumbai", "Pune", "Lucknow"],
  "serviceType": "Biomedical Equipment Repair"
}
```

### 4.4 Article
Blog posts should include Article JSON-LD with author, datePublished, dateModified.

---

## 5. llms.txt

A `/llms.txt` file at the domain root is an emerging convention (proposed by Anthropic, adopted by some sites) that tells AI crawlers what content is available and how to use it. It is not a formal standard and does not guarantee citation, but costs nothing to implement.

```
# Zimedcare — Medical Equipment Marketplace
> Medical equipment sales, rental, and repair services across India.

## Products
- /product/* — Individual product pages with specifications and pricing
- /category/* — Category listing pages

## Services
- /buy — Purchase medical equipment online
- /rent — Rent medical equipment for home care
- /repair — Book doorstep repair services

## Content
- /blog — Medical equipment guides and articles
- /faq — Frequently asked questions
```

---

## 6. E-E-A-T Signals to Build

| Signal | How to Implement |
|---|---|
| Author credentials | Add author bio + designation on blog posts |
| Publication dates | Show on all blog articles |
| Update dates | Show "Last updated" on products + articles |
| Contact info | Prominent phone, email, city coverage on key pages |
| Physical presence signals | Real phone number already present (+91 7977336546) |
| Customer reviews | Real reviews displayed with verified purchase badge |
| Certifications | ISO 13485 reference on product/repair pages |
| Return policy | Prominent display on product pages |
| Transparent pricing | No "call for price" — actual prices visible |

---

## 7. AI Citation Measurement

AI search platforms (ChatGPT, Perplexity, Gemini) do not currently provide citation analytics. Practical approaches:

- Monitor **GA4 referral traffic** from: perplexity.ai, chat.openai.com, gemini.google.com
- Monitor **Google AI Overviews** appearances via Search Console (shown in SERP feature filters)
- Set up **branded query monitoring** in Search Console to see impression growth for "Zimedcare" queries from AI-referred users
- Use **Perplexity.ai** manually to test: "where to rent oxygen concentrator in Mumbai" — observe if Zimedcare is cited

---

## 8. Content Quality Standards for AI Citation

For every piece of content to be published:

1. **Factual accuracy:** Every claim must be verifiable from real product data or authoritative medical sources
2. **Source attribution:** Where medical or clinical information is included, cite the source or consult a qualified medical professional
3. **No invented data:** Never generate or invent specifications, prices, clinical benefits, or certifications
4. **Regular updates:** Mark content with dates; update when product information changes
5. **Medical disclaimers:** Include appropriate disclaimers on health-related content ("Consult your doctor before using medical equipment")
6. **Expert review:** Medical content should be reviewed by a qualified person before publication

---

## 9. Competitor Content Gaps (AEO Opportunities)

Based on analysis of the medical equipment search landscape in India, the following informational content gaps are underserved:

- Detailed oxygen concentrator rental guides for specific cities
- Comparison tables: concentrator brands (Philips vs Invacare vs Nuvo Lite)
- Post-surgery home care equipment checklists
- Medical equipment maintenance schedules by device type
- FAQ: What happens if rented equipment breaks down?
- Guide: How to claim insurance for medical equipment in India
- Guide: Tax benefits on medical equipment purchase in India

Zimedcare, as a service provider with real operational experience, has unique authority to write accurate content on these topics.
