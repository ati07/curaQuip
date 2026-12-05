# SEO Audit — Semrush Crawl (December 2025)

**Source:** Semrush Site Audit, free plan crawl  
**Crawl date:** December 2025  
**Pages crawled:** 100 (free plan cap)  
**Total issues found:** 230  
**Actual sitemap size:** ~140–160 URLs (see breakdown below)

---

## Why Semrush Only Crawled 100 Pages

Your sitemap generates far more than 100 URLs. The free Semrush plan stops at 100 pages per crawl.

**Sitemap URL breakdown (approximate):**

| Route type | Count |
|---|---|
| Static pages (home, shop, blog, faq, etc.) | 14 |
| Product pages (`/product/…`) | ~14–20 |
| Category pages (`/category/…`) | ~9 |
| Blog post pages (`/blog/…`) | ~5–10 |
| Brand repair pages (`/repair/brand/…`) | ~6–10 |
| City landing pages (8 cities × 4 routes) | 32 |
| City × Category pages (3 cities × 9 cats × 2) | 54 |
| **Estimated total** | **~140–160** |

The 54 city×category pages (`/location/mumbai/repair/oxygen-concentrators`, etc.) and many city landing pages were likely NOT crawled. The issues we see are mostly from the high-traffic storefront pages.

---

## Issue Summary (230 Issues Across 100 Pages)

| Semrush Code | Issue Name | Count | Severity |
|---|---|---|---|
| 12 | Missing H1 tag | ~92 pages | High |
| 102 | Title tag too long | ~55 pages | Medium |
| 103 | Low word count | ~many pages | Medium |
| 112 | Low text-to-HTML ratio | ~many pages | Low |
| 117 | Broken external links | ~22 occurrences | Medium |
| 202 | Image missing alt text | ~25+ pages | Medium |
| 213 | Orphan page (1 internal link) | ~22 pages | Medium |
| 15 | Broken internal image | 2 pages | High |
| 4 | Page crawl blocked | 1 page | Low |

---

## Why Each Issue Is Flagged — Root Cause Analysis

### Issue 12 — Missing H1 Tag (~92 pages)
**Why flagged:** Every page should have exactly one `<h1>` that tells Google the main topic. Most page templates use large styled `<h2>` or `<div>` headings visually, but no semantic `<h1>`.  
**Risk of fixing:** Very low — adding an `<h1>` is purely additive and helps rankings.

---

### Issue 102 — Title Tag Too Long (~55 pages)
**Why flagged:** Most titles end with `| Zimedcare Medical Equipment & Home Health Care` which is very long. Semrush flags titles over ~60–70 characters. Google truncates them in search results.  
**Root cause:** The global title suffix in `layout.tsx` or `metadata` is too verbose.  
**Risk of fixing:** Low — shorter titles may slightly change click-through rates but won't hurt rankings.

**Special case:** `/product/oxygen-concentrator` has a keyword-stuffed title that's also flagged separately. This one should be fixed first.

---

### Issue 103 — Low Word Count (~many pages)
**Why flagged:** Pages like `/shop`, category pages, and product listing grids have very little visible text — mostly product cards with names and prices. Semrush considers under ~200 words "thin content."  
**Root cause:** These are React client components — text renders via JavaScript. Semrush's crawler may also not execute JS fully.  
**Risk of fixing:** Medium — adding content to listing pages must be done carefully to not break layout.

---

### Issue 112 — Low Text-to-HTML Ratio (~many pages)
**Why flagged:** Pages have lots of HTML (navigation, scripts, component markup) relative to visible text. Common on modern React apps.  
**Root cause:** Same as Issue 103 — client-side rendered pages with complex markup.  
**Risk of fixing:** Low — this is a symptom, not a cause. Fixing Issue 103 will also reduce this.

---

### Issue 117 — Broken External Links (~22 occurrences)
**Why flagged:** All broken external links are WhatsApp `wa.me/…` links. These return HTTP 429 (rate-limited) or connection errors when Semrush's bot clicks them. The bot is blocked by WhatsApp's servers.  
**Root cause:** WhatsApp blocks automated crawlers. The links themselves work fine for real users.  
**Fix:** Add `rel="nofollow"` to all WhatsApp links so Semrush (and Google) stop trying to follow them. This is best practice anyway.  
**Risk of fixing:** Very low — purely a `rel` attribute addition.

---

### Issue 202 — Image Missing Alt Text (~25+ pages)
**Why flagged:** Product images in listing grids (shop, category pages, search results) don't have descriptive `alt` text. Semrush found ~11 images per page missing alt on many pages.  
**Root cause:** Product card components pass `alt=""` or use a generic value.  
**Risk of fixing:** Very low — purely additive metadata change.

---

### Issue 213 — Orphan Page (only 1 incoming link) (~22 pages)
**Why flagged:** These pages exist in the sitemap but almost nothing links to them. Google discovers them but treats them as low-authority because no internal links point to them.  
**Root cause:** City×category pages (`/location/mumbai/repair/oxygen-concentrators`) are in the sitemap but not linked from navigation or body content.  
**Risk of fixing:** Low — adding internal links is additive. No content removed.

---

### Issue 15 — Broken Internal Image (2 pages)
**Why flagged:** Two DeVilbiss product pages have image URLs that return 404 or timeout:
- `/product/devilbiss-oxygen-concentrator-10-l`
- `/product/drive-devilbiss-5l`

**Risk of fixing:** Very low — just need to upload the correct images or fix the URL in the admin.

---

### Issue 4 — Page Crawl Blocked (1 page)
**Why flagged:** One page (likely an admin or error page) returned a blocked status during the crawl. Probably expected behavior — admin routes blocked by auth or `robots.txt`.  
**Risk of fixing:** None — ignore this one.

---

## Priority Fix Order (Do One at a Time)

The site currently gets 1–2 customers/day. These fixes are ordered **safest and highest impact first**. Do not rush — test each change on 1–2 pages before rolling out sitewide.

---

### Fix 1 — Broken Images on DeVilbiss Product Pages ✅ URGENT
**Why first:** A broken image is immediately visible to customers and directly hurts conversions.  
**What to do:** Go to Admin → Products → find `devilbiss-oxygen-concentrator-10-l` and `drive-devilbiss-5l` → check image URLs and re-upload or fix them.  
**Risk:** None.

---

### Fix 2 — Add H1 to Page Templates
**Why second:** 92 missing H1s is the largest issue count. Fixing the template fixes all pages at once.  
**What to do:**
- Find the main heading on each page type (product page, category page, shop, blog, location)
- Change `<h2>` or `<div>` heading to `<h1>` where semantically appropriate
- Each page should have exactly 1 `<h1>`
**Start with:** Product page template (`src/app/product/[slug]/page.tsx`) — this fixes the most pages  
**Then:** Category page, shop page, blog page, location pages  
**Risk:** Very low — visual appearance won't change if CSS targets the element class, not the tag.

---

### Fix 3 — Fix Title Suffix (Trim `| Zimedcare Medical Equipment & Home Health Care`)
**Why third:** 55 pages affected. Shorter, cleaner titles improve click-through in search results.  
**What to do:** In the global metadata template, shorten the suffix. Options:
- `| Zimedcare` (3 words)  
- `| Zimedcare Medical` (4 words)  
**Start with:** Check `src/app/layout.tsx` for the `title.template` or `title.default` metadata export.  
**Risk:** Low — may cause minor short-term fluctuation in CTR as Google re-indexes new titles.

---

### Fix 4 — Fix Keyword-Stuffed Title on `/product/oxygen-concentrator`
**Why fourth:** This specific product likely gets the most organic traffic. A clean title matters most here.  
**What to do:** Admin → Products → find oxygen concentrator product → update SEO meta title to something clean like:  
`Buy Oxygen Concentrator Online | Zimedcare`  
**Risk:** Very low for this one page.

---

### Fix 5 — Add `rel="nofollow"` to All WhatsApp Links
**Why fifth:** Stops Semrush and Google from wasting crawl budget on blocked wa.me URLs.  
**What to do:** Grep for all `href="https://wa.me` in the codebase, add `rel="nofollow"` to each.  
**Risk:** None — WhatsApp links are external and nofollow is standard practice.

---

### Fix 6 — Add Alt Text to Product Card Images
**Why sixth:** Affects all listing pages. Good alt text also helps image search discovery.  
**What to do:** Find the product card component, change `alt=""` to use `product.name` or `product.images[0].alt`.  
**Risk:** None — purely metadata.

---

### Fix 7 — Add Internal Links to City/Category Pages
**Why last:** Most complex to implement. These pages need to be linked from relevant product pages, the location page, or the footer.  
**What to do:** Add links like "Repair in Mumbai → Oxygen Concentrators" to relevant content areas.  
**Risk:** Low — additive changes only.

---

## What NOT to Do Right Now

- **Do not restructure URLs** — changing slugs will kill current rankings  
- **Do not add `noindex` to any pages** — could remove indexed pages from Google  
- **Do not bulk-change all titles at once** — change one template at a time, monitor for 2–3 days  
- **Do not remove any existing content** — only add, never remove for now

---

## Notes on Low Word Count / Text-to-HTML Ratio

These are hard to fix without redesigning pages. The root cause is that your storefront is a React SPA — Semrush's bot may not fully execute JavaScript, so it sees minimal text. These are **low priority** because:
1. Google does execute JavaScript (unlike Semrush's bot)  
2. Your pages rank by product names, not word count  
3. Adding fake content blocks just to inflate word count can hurt UX and actual conversions

Leave these for a later phase after all structural fixes are done.

---

*Last updated: December 2025. Issues extracted from Semrush free plan crawl of 100 pages.*
