# SEO Intelligence — Rank 1 Playbook

> How to use the SEO Intelligence module to rank #1 on Google and get more backlinks.
> Updated: 2026-12-24

---

## The 4-Step Workflow

### Step 1 — Know where you stand (AI Visibility + Backlinks)

**Run AI Visibility for `zimedcare.com`**

It tells you:
- How many AI prompts mention your site (ChatGPT separately from Google AI Overview)
- Your "mention %" — out of all AI searches about medical equipment rental, how often does zimedcare appear in the answer

**Run Backlinks for `zimedcare.com`**

It tells you:
- Total backlinks and referring domains
- Your Domain Rank (DataForSEO's 0–100 authority score)
- Dofollow vs nofollow split

**What you learn:** Your baseline. If Domain Rank is below 30 and AI mentions are near zero, authority-building is the priority before anything else.

---

### Step 2 — Understand the gap (Link Comparison)

Add competitors to the **Competitors** list, then run **Link Comparison** with:
- `zimedcare.com`
- 2–4 direct competitors (e.g. `medpick.in`, `healthgenie.in`, `rentickle.com`)

**What you learn:**
- Exact backlink gap: if a competitor has 5,000 referring domains and you have 50, you need ~100x the link building
- Spam score: if a competitor has high spam, they're vulnerable to a Google update — focus on overtaking them with clean links
- Domain Rank gap: tells you how aggressive your link building needs to be

---

### Step 3 — Find the right keywords (Prompt Research)

Run **Prompt Research** for your core service topics, e.g.:
- `oxygen concentrator rental`
- `medical equipment rental Mumbai`
- `CPAP machine on rent`
- `hospital bed on rent`

**What the 3 columns tell you:**

| Column | What to do with it |
|--------|-------------------|
| **Volume** (Google) | High volume = lots of competition. If >10k, hard to rank fast |
| **AI Vol** | High AI vol + low Google vol = early-mover opportunity. AI is sending traffic Google isn't tracking yet |
| **Intent** | `informational` → write a blog/guide · `commercial` → optimize your service page · `transactional` → optimize your checkout/enquiry page |

**Action:** Keywords with high AI volume + commercial/transactional intent are your highest-priority pages to build or improve.

---

### Step 4 — Win the AI citation game (AI Prompts)

Run **AI Prompts** for `zimedcare.com`.

This shows the actual questions ChatGPT and Google AI answered where zimedcare was cited. Look at two things:

1. **The prompts** — these are almost your page titles. If ChatGPT cited you for "where to rent oxygen concentrator in Mumbai", make sure you have a dedicated page for that exact query.
2. **The Competitors column (brand entities)** — these are the brands appearing in the same AI answer alongside you. If `medpick.in` appears in 80% of your citations, they're your real AI-era competitor. Build content that displaces them.

---

## Concrete Actions to Get Rank 1 and More Backlinks

### For backlinks (most impactful)

1. **Medical directory listings** — Practo, Sulekha, JustDial, IndiaMART, TradeIndia. Free, high-authority, dofollow. Each listing = 1 referring domain from a DA 60+ site.
2. **Hospital and clinic partnerships** — Ask hospitals/clinics you work with to link to your rental page from their "equipment partners" or "where to rent" page.
3. **Guest posts on health blogs** — 2–3 posts per month on health/medical blogs in India. Target sites with DR > 20.
4. **Local news / press** — A story about "affordable medical equipment rental" in Times of India Health, Hindustan Times, or any city newspaper gets you a high-DR link instantly.
5. **Manufacturer pages** — If you rent Philips/ResMed/Medtronic equipment, ask if they have a "find a dealer" or "rental partner" page. Those links carry huge authority.

### For AI ranking (fastest growing channel)

1. **One page per city + equipment** — `oxygen-concentrator-rental-mumbai`, `cpap-on-rent-bangalore`. AI tools answer location queries and cite the most specific matching page.
2. **Add structured data (FAQ schema)** — AI tools preferentially cite pages with FAQ schema. Add 5 Q&A pairs to every service page answering the exact questions people ask AI assistants.
3. **Answer the "why" and "how"** — Add a short section on each page: "How does renting work?", "What equipment do I need for home oxygen therapy?" — these become AI citation triggers.
4. **Consistency across the web** — Your NAP (Name, Address, Phone) must be identical on Google Business, Practo, JustDial, and your site. AI tools cross-reference these to confirm you're a real, trustworthy business.

---

## Priority Order Right Now

```
1. Run Link Comparison (zimedcare vs 3 competitors) → know the gap
2. Run Prompt Research on 10 keywords        → find AI Vol opportunities
3. Run AI Prompts                            → see which questions already cite you
4. Build 10 directory listings this week     → easiest DR boost
5. Create city+equipment landing pages       → for top AI Vol keywords
6. Add FAQ schema to existing service pages  → AI citation triggers
```

The **Backlinks** tool and **AI Visibility** track your progress month over month — run them every 4 weeks to see if Domain Rank is climbing and if AI mention count is growing.

---

## What Each Tool Shows

| Tool | What you see | When to use |
|------|-------------|-------------|
| **AI Visibility** | Mention % per platform (ChatGPT, Google AI) | Monthly baseline check |
| **AI Prompts** | Actual questions where your domain is cited + competitor brands in same answer | After running AI Visibility to see the detail |
| **Backlinks** | Referring domains, Domain Rank, dofollow split | Monthly — track authority growth |
| **Link Comparison** | Your DR vs competitors, backlink gap | When adding a new competitor or quarterly review |
| **Prompt Research** | Google volume + AI volume + intent per keyword | Before writing a new page or blog post |
| **Competitors** | Managed list of competitor domains | Seed data used by Link Comparison |
| **Pages** | GSC clicks + GA4 sessions per page, section breakdown | Weekly — spot pages losing traffic |
| **Traffic Sources** | Top countries, top GA4 events (organic only) | Monthly — confirm India is dominant, spot anomalies |

---

## Known Gaps (future improvements)

- **Pages page** — `topLeaky` (high impressions, low clicks) and `hiddenWinners` (good position, low impressions) are computed but not yet rendered. These will show the highest-ROI pages to fix.
- **Traffic Sources** — KPI summary cards (total sessions, avg position, brand vs non-brand split) computed by the API but not yet displayed.
- Both pages need a **Refresh** button so you can pull fresh GA4+GSC data without navigating away.
