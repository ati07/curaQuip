# Zimedcare: 90-Day SEO, AEO and Lead Generation Implementation

## Project Context

Website: https://www.zimedcare.com/

Business name: MADINA MEDICAL SERVICES  
Website brand: Zimedcare

The application is already built. Do not rebuild it or replace its architecture. First understand the existing frontend, backend, database, routing, SEO implementation, CMS, sitemap generation and analytics integrations.

The goal is to improve organic visibility and generate more qualified phone calls, WhatsApp enquiries, repair enquiries, rental enquiries and product sales.

## Confirmed Business Decisions

1. Service coverage: Mumbai, Pune and Lucknow only.
2. Growth priority: Repair, rental and sales equally.
3. Website approach: Expand the existing website with useful new SEO landing pages while optimizing existing URLs.
4. Do not create misleading location pages or claim physical branches where the business does not have eligible locations.
5. Do not claim authorized brand service without verified authorization.

## Phase 1: Full Existing Application Audit

Inspect the complete frontend and backend before making changes.

Audit:

- Existing routes and page templates.
- All 82 URLs from the supplied sitemap.
- Existing SEO metadata and canonical tags.
- Robots.txt and sitemap generation.
- Product and category pages.
- City pages and service pages.
- Brand repair pages.
- Blog CMS and article metadata.
- Structured data.
- Internal linking.
- Google Search Console and analytics integrations.
- Phone, WhatsApp and enquiry forms.

Produce an audit report containing:
- Existing functionality.
- Issues discovered.
- Duplicate or overlapping URLs.
- Pages requiring improvement.
- Proposed new pages.
- Database or API changes required.

Do not assume an issue exists without verifying it.

## Phase 2: City SEO Optimization

Prioritize these existing pages:

- /location/mumbai/repair
- /location/pune/repair
- /location/lucknow/repair
- /location/mumbai
- /location/pune
- /location/lucknow

Create or improve unique content for repair, rental and sales in each supported city.

Each page must have:

- Unique SEO title and meta description.
- One meaningful H1.
- Relevant H2/H3 headings.
- Unique introduction and service information.
- Equipment-specific content.
- Brand and model information where supported.
- Actual service coverage and availability.
- Local FAQs.
- Internal links to relevant products, categories, brands and blog articles.
- Prominent phone and WhatsApp CTAs.
- Relevant enquiry forms.
- Breadcrumbs and appropriate structured data.

Avoid keyword stuffing and city-name replacement templates.

## Phase 3: New SEO Landing Pages

Inspect existing URLs before creating new ones. Avoid duplicate search intent.

Evaluate new pages such as:

- /mumbai/oxygen-concentrator-repair
- /mumbai/oxygen-concentrator-rental
- /mumbai/oxygen-concentrator-buy
- /pune/bipap-machine-rental
- /lucknow/cpap-machine-rental
- /lucknow/hospital-bed-rental
- /mumbai/bipap-machine-repair
- /pune/hospital-bed-repair
- /lucknow/nebulizer-repair

These are proposed opportunities, not mandatory pages. Create only pages supported by real services, demand and unique content.

Use reusable templates and database-driven content where appropriate. Every generated page must be editable through the existing admin/CMS system.

## Phase 4: Product and Category SEO

Prioritize:

- Oxygen concentrators.
- BiPAP machines.
- CPAP machines.
- Hospital beds.
- Portable ventilators.
- Suction machines.
- Air beds.
- Nebulizers.
- Masks and accessories.

Improve product descriptions, specifications, images, FAQs, rental availability, buying information, service support and enquiry CTAs.

Implement accurate Product structured data only when the required information exists.

Review /shop and /buy for overlapping search intent. Consolidate or differentiate them based on their actual purpose.

## Phase 5: Brand Repair SEO

Improve existing brand repair pages for:

- Philips.
- ResMed.
- DeVilbiss.
- BMC.
- Inogen.
- Nidek.
- Longfian.
- Other supported brands.

Include relevant models, repair services, common faults, service coverage, repair process and FAQs.

Do not make unsupported authorized service claims.

## Phase 6: Blog and AEO

Improve the existing blog CMS so every article supports SEO and answer-engine visibility.

Ensure articles support:
- SEO title and meta description.
- Clean slug.
- Excerpt.
- Structured headings.
- Author information.
- Relevant images and alt text.
- Article schema.
- FAQ sections when genuinely useful.
- Contextual links to service, rental and product pages.

Plan additional articles around repair, rental, sales, maintenance and equipment comparisons.

Do not publish thin, repetitive or automatically generated city articles.

## Phase 7: Technical SEO

Verify and implement:

- Correct canonical URLs.
- Indexability and robots directives.
- Sitemap containing only canonical, indexable, HTTP 200 pages.
- Accurate lastmod values.
- 301 redirects for changed URLs.
- Consistent lowercase and hyphenated slugs.
- Breadcrumb structured data.
- Organization and eligible LocalBusiness structured data.
- Product and Article structured data where appropriate.
- Mobile performance and Core Web Vitals.
- Image optimization.
- Internal links and orphan-page detection.

Do not change existing URLs without a redirect and migration plan.

## Phase 8: Lead Generation and Analytics

Implement measurable conversion events for:

- Phone link clicks.
- WhatsApp clicks.
- Repair form submissions.
- Rental form submissions.
- Product enquiries.
- Completed purchases, where applicable.

Use GA4 and Google Search Console where available.

Provide an admin or analytics report that helps identify:
- Which city generates enquiries.
- Which service generates enquiries.
- Which landing pages generate calls.
- Which products receive enquiries.
- Which pages receive traffic but fail to convert.

Ensure tracking does not count duplicate or accidental events as successful conversions.

## Phase 9: Admin and CMS

Make new landing pages and SEO content manageable through the existing admin interface.

Support:
- Page title.
- Slug.
- Meta title.
- Meta description.
- H1 and content sections.
- City and service association.
- Equipment and brand associations.
- FAQs.
- Featured image and alt text.
- Internal links.
- Draft and published status.
- Canonical URL where required.

Preserve existing functionality and permissions.

## Phase 10: Testing and Delivery

Before completing:

- Test all old and new routes.
- Test mobile layouts.
- Validate metadata and canonical tags.
- Validate sitemap and robots.txt.
- Validate structured data.
- Test forms, phone and WhatsApp links.
- Test analytics events.
- Verify redirects.
- Check database migrations and API validation.
- Confirm no existing features have regressed.

Provide a final report with:
1. Files changed.
2. Database changes.
3. Existing pages improved.
4. New pages created and their purpose.
5. URLs redirected or consolidated.
6. SEO and analytics validation results.
7. Outstanding issues.
8. Deployment instructions.
9. Recommended next 30-day tasks.

## Important Development Rules

- Do not rebuild the application.
- Do not introduce unnecessary dependencies.
- Follow existing code conventions and architecture.
- Do not delete existing data.
- Do not create fake reviews, fake addresses or false service claims.
- Do not promise ranking positions.
- Complete implementation, not just a plan.
- No TODO placeholders or unfinished features.
- Keep changes production-ready and backward compatible.

Start with the audit and implementation plan. Then execute the phases in order, testing each phase before proceeding.