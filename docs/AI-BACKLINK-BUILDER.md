# AI Backlink Builder — Full System Documentation

**Built for:** Zimedcare (zimedcare.com)
**Purpose:** Automated guest-post outreach, follow-ups, article delivery, and backlink tracking
**Cost:** $0–$5/mo (Gemini free tier + Resend 3k/mo free + Brave Search $5 free credits/mo)
**vs. Respona:** $169/mo saved

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Full Automated Flow](#2-full-automated-flow)
3. [Monthly Email Volume](#3-monthly-email-volume)
4. [Database Schema](#4-database-schema)
5. [Environment Variables](#5-environment-variables)
6. [API Routes Reference](#6-api-routes-reference)
7. [Cron Schedule](#7-cron-schedule)
8. [Admin Pages](#8-admin-pages)
9. [Pipeline Settings (DB-driven)](#9-pipeline-settings-db-driven)
10. [AI Agents](#10-ai-agents)
11. [3-Layer Eligibility Checker](#11-3-layer-eligibility-checker)
12. [Email Sending Rules](#12-email-sending-rules)
13. [Webhook: Hostinger Agentic Mail](#13-webhook-hostinger-agentic-mail)
14. [Weekly Blog Auto-Generation](#14-weekly-blog-auto-generation)
15. [Pipeline Monitor Agent](#15-pipeline-monitor-agent)
16. [Brave Search Query Strategy](#16-brave-search-query-strategy)

---

## 1. System Overview

The backlink builder is a fully autonomous outreach system embedded inside the Zimedcare admin. Once a campaign is created, it runs end-to-end without any manual work:

- Finds relevant websites using Brave Search API (5 goal-specific queries × 20 results = **100 prospects** per campaign per search run)
- Scrapes contact emails from each site using Cheerio
- Writes personalised outreach emails with Gemini AI (plain language, not AI-sounding)
- Sends up to **30 emails/day** Monday–Thursday automatically (configurable via UI)
- Runs a 3-layer eligibility check before every send (email prefix → domain blocklist → AI judgement)
- Sends Day 3 and Day 7 follow-ups automatically (no daily cap)
- Receives replies via Hostinger Agentic Mail webhook
- AI detects reply intent (positive / neutral / negative)
- If positive: looks for an existing Zimedcare blog post to adapt, or generates a fresh 750–950 word article, reviews it with AI, and sends it — all without human approval
- If neutral/negative: sends a conversational reply
- Tracks opens via 1×1 pixel, verifies earned backlinks by scanning the linking page
- Generates a new blog post draft every Monday
- AI Campaign Manager automatically creates new campaigns when pipeline runs low

---

## 2. Full Automated Flow

```
Admin creates campaign (keyword + goal)
  OR AI Agent creates it automatically when pipeline < 10 prospects
              ↓
Daily cron (9:45 AM IST) → /api/cron/gbp
  → Fires bl-send in background (fire-and-forget)
  → Runs bl-agent + 5 other tasks in parallel
              ↓
/api/cron/bl-send (up to 300s)
  → Step 0a: Search — if active pipeline < 15 prospects per campaign:
      Brave Search API: 5 goal-specific queries × 20 results = up to 100 prospects
      Saved as BLProspect with status: 'discovered'
  → Step 0b: Scrape — if any 'discovered' prospects exist:
      Cheerio scrapes /contact, /about pages for email addresses
      Status updated to: 'email_found'
  → Step 1: Draft — Gemini writes personalised email for each email_found prospect
      with no draft yet. Saved as BLEmail (type: 'outreach', sentAt: null)
  → Step 2: Send (Mon–Thu only, up to 30/day):
      3-layer eligibility check before each send:
        L1: Reject non-editorial email prefixes (sales@, admin@, support@, etc.)
        L2: Reject blocked domains (PubMed, Wikipedia, ESPN, ResearchGate, etc.)
        L3: AI judges domain + email quality and draft authenticity
      PASS → Send via Resend, update sentAt, status → 'emailed'
      FAIL → Save check_failed email with reason, status → 'rejected'
              ↓
/api/cron/bl-followups (runs daily, no cap)
  → Day 3: Sends followup_1 to all 'emailed' prospects not yet replied
      Status → 'followed_up'
  → Day 7: Sends followup_2 (final) to all 'followed_up' prospects
              ↓
/api/bl/agent POST (runs daily via main cron)
  → manageCampaigns(): if actionable pipeline < 10 AND total campaigns < 8,
      Gemini suggests new campaign keywords/goals → created directly in DB
  → Collects pipeline metrics
  → AI writes health report
  → Sends alert email if any checks are warn/error
              ↓
They reply → Hostinger webhook fires → /api/bl/webhooks/hostinger-mail
  → Reply saved to DB (type: 'reply'), status → 'replied'
  → Deduplication: Hostinger event id checked against resendId field
  → Gemini detects intent: positive / neutral / negative
              ↓
        POSITIVE                    NEUTRAL / NEGATIVE
            ↓                              ↓
  Look for published                 Gemini writes
  Zimedcare blog post                conversational reply
  relevant to keyword                (addresses question,
            ↓                        or thanks & closes)
  Adapt it for target site           Sent via Resend
  (or generate fresh 750–950w)       Type: 'reply_sent'
            ↓
  AI reviews article
  (link present, 600+ words,
   structure, bio, non-promotional)
            ↓
  Send via Resend
  Type: 'article_sent', status → 'article_sent'
              ↓
They publish the article and add our link
              ↓
Admin opens Earned Backlinks page → clicks Verify
  → System fetches their page, scans for zimedcare.com link
  → Saves linkedAnchor + verifiedAt
  → Status: 'linked'
```

---

## 3. Monthly Email Volume

**Current settings:** 30 outreach/day, Mon–Thu only, follow-ups daily with no cap.

| Type | Calculation | Count |
|---|---|---|
| Outreach | 30/day × 17 send days | ~510 |
| Follow-up 1 (Day 3) | 510 × 85% no-reply | ~433 |
| Follow-up 2 (Day 7) | 433 × 80% still silent | ~346 |
| **Total (steady state)** | | **~1,289/month** |

> Month 1 is lower (~960) — follow-ups ramp up over 2–3 weeks as the outreach pipeline fills.

**Resource limits check:**

| Resource | Monthly usage | Free limit | Status |
|---|---|---|---|
| Resend emails | ~1,289 | 3,000 | Safe |
| Brave API calls | ~150–400 | 1,000 ($5 credit) | Safe |
| Gemini API | ~600 drafts + checks | Free tier | Safe |

---

## 4. Database Schema

```prisma
model BLCampaign {
  id        String       @id @default(cuid())
  name      String
  keyword   String
  goal      String       // guest_post | link_insert | resource_page | broken_link
  status    String       @default("active")  // active | paused | completed
  template  String?      // optional email template hint for Gemini
  createdAt DateTime     @default(now())
  updatedAt DateTime     @updatedAt
  prospects BLProspect[]
}

model BLProspect {
  id           String     @id @default(cuid())
  campaignId   String
  campaign     BLCampaign @relation(...)
  url          String
  domain       String
  title        String?
  description  String?
  contactEmail String?
  contactName  String?
  siteContent  String?    // scraped snippet used for AI personalisation
  status       String     @default("discovered")
  // discovered | email_found | emailed | followed_up
  // replied | article_sent | linked | rejected
  linkedUrl    String?    // URL on their site where our backlink appears
  linkedAnchor String?    // anchor text found during verification
  verifiedAt   DateTime?  // when link was last confirmed live
  createdAt    DateTime   @default(now())
  updatedAt    DateTime   @updatedAt
  emails       BLEmail[]
}

model BLEmail {
  id         String     @id @default(cuid())
  prospectId String
  prospect   BLProspect @relation(...)
  subject    String
  body       String
  type       String     @default("outreach")
  // outreach | followup_1 | followup_2
  // reply (inbound) | reply_sent | article_sent
  // check_failed (eligibility rejection — no sentAt)
  sentAt     DateTime?
  openedAt   DateTime?
  resendId   String?    // Resend message ID or Hostinger event ID (dedup key)
  createdAt  DateTime   @default(now())
}

model CronLog {
  id        String   @id @default(cuid())
  task      String   // "bl-send" | "bl-agent" | "bl-followups" | etc.
  status    String   // "ok" | "error"
  message   String   @db.Text  // JSON: {"searched":N,"scraped":N,"drafted":N,"sent":N,"failed":N}
  createdAt DateTime @default(now())
}

// BL settings stored inside the existing Settings singleton (id="site")
// data.bl = { dailySendLimit, sendDays, searchThreshold }
model Settings {
  id   String @id @default("site")
  data Json
}
```

---

## 5. Environment Variables

```env
# Email sending
RESEND_API_KEY=re_...
OUTREACH_FROM_EMAIL=info@zimedcare.com
OUTREACH_FROM_NAME=Atiur | Zimedcare

# Search (Backlink Builder — Account 1. Dealer Campaign uses BRAVE_SEARCH_API_KEY_DEALER)
BRAVE_SEARCH_API_KEY=<brave-search-api-key>

# Cron auth (internal cron-to-cron calls)
CRON_SECRET=<your-cron-secret>

# Already set
GEMINI_API_KEY=...
NEXT_PUBLIC_SITE_URL=https://www.zimedcare.com
DATABASE_URL=...
```

> `HOSTINGER_WEBHOOK_SECRET` is NOT needed — Hostinger sends no signature header.
> The webhook is authenticated by being in the `PUBLIC_POST` allowlist in `src/proxy.ts`.

---

## 6. API Routes Reference

### Campaigns

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/bl/campaigns` | List all campaigns with prospect counts |
| POST | `/api/bl/campaigns` | Create new campaign |
| GET | `/api/bl/campaigns/[id]` | Campaign detail with all prospects + emails |
| PATCH | `/api/bl/campaigns/[id]` | Update campaign (name, status, template, etc.) |
| DELETE | `/api/bl/campaigns/[id]` | Delete campaign and all prospects |
| POST | `/api/bl/campaigns/[id]/search` | Run Brave Search → populate prospects |
| POST | `/api/bl/campaigns/[id]/scrape` | Scrape emails from all prospects |
| POST | `/api/bl/campaigns/[id]/draft` | AI-generate email drafts (manual trigger) |
| POST | `/api/bl/campaigns/[id]/send` | Send all unsent drafts in a campaign (manual trigger) |
| GET | `/api/bl/campaigns/[id]/export` | Download prospects as CSV |

### Prospects

| Method | Route | Purpose |
|---|---|---|
| PATCH | `/api/bl/prospects/[id]` | Update status and/or linkedUrl |
| POST | `/api/bl/prospects/[id]/verify` | Fetch linkedUrl page and confirm zimedcare.com backlink |

### Analytics, Settings & Logs

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/bl/analytics` | Daily report: searches, Brave calls, emails sent, opens, replies (last 30 days) |
| GET | `/api/bl/settings` | Read pipeline settings (dailySendLimit, sendDays, searchThreshold) |
| PATCH | `/api/bl/settings` | Update pipeline settings — cron picks up on next run |
| GET | `/api/bl/logs` | Paginated CronLog history with task/errors filter |

### Tracking & Webhooks

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/bl/track/[emailId].png` | 1×1 open tracking pixel — fires openedAt update |
| POST | `/api/bl/webhooks/resend` | Resend `email.opened` event handler |
| POST | `/api/bl/webhooks/hostinger-mail` | Hostinger `message.received` — full AI reply agent |

### Monitor & Agent

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/bl/agent` | Pipeline health check + AI analysis (manual trigger) |
| POST | `/api/bl/agent` | Called by daily cron — runs manageCampaigns() + health check + alert email |

---

## 7. Cron Schedule

**Single Vercel cron** (Hobby plan allows only one):

```json
{ "path": "/api/cron/gbp", "schedule": "15 4 * * *" }
```

`15 4 * * *` = **9:45 AM IST every day**
(Vercel Hobby fires within 5–30 min of schedule — expect 9:45–10:15 AM)

The main cron fans out to all tasks:

| Task | Route | Notes |
|---|---|---|
| Backlink send | `/api/cron/bl-send` | Fire-and-forget (background). Mon–Thu only enforced internally |
| Backlink agent | `/api/bl/agent` POST | Parallel. Creates campaigns + health check |
| Backlink follow-ups | `/api/cron/bl-followups` | Parallel. Runs every day, no day restriction |
| GBP review replies | `/api/cron/gbp-reviews` | Parallel |
| GBP post suggestions | `/api/cron/gbp-posts` | Parallel. 3-day gap enforced internally |
| Weekly blog | `/api/cron/weekly-blog` | Parallel. Monday only enforced internally |

---

## 8. Admin Pages

| Page | URL | Purpose |
|---|---|---|
| Campaign list + Settings | `/admin/backlinks` | All campaigns, toggle, stats, Pipeline Settings section |
| Analytics | `/admin/backlinks/analytics` | Daily report: searches, Brave calls, sent, opens, replies |
| Logs | `/admin/backlinks/logs` | Full CronLog history with filter by task/errors |
| New campaign | `/admin/backlinks/new` | Create campaign form |
| Campaign detail | `/admin/backlinks/[id]` | Prospects, email previews, manual actions |
| CRM Kanban | `/admin/backlinks/crm` | All prospects in 8-stage Kanban across all campaigns |
| Earned Backlinks | `/admin/backlinks/links` | Prospects with `linked` status, verify button |
| Pipeline Monitor | `/admin/backlinks/agent` | AI health check dashboard |

### Campaign detail actions

- **Find Opportunities** — runs Brave Search, adds up to 100 prospects per run
- **Scrape Emails** — extracts contact emails from each prospect site
- **Draft Emails (AI)** — generates personalised drafts for all email_found prospects
- **Send All** — sends all unsent drafts immediately (manual override of daily limit)
- **Export CSV** — downloads domain, email, status, sent count, open date
- **Pause / Resume** — toggle on the campaigns list page

---

## 9. Pipeline Settings (DB-driven)

Settings are stored in the `Settings` DB table (`id="site"`, `data.bl`) and can be changed from the UI at `/admin/backlinks` without redeploying.

| Setting | Default | Description |
|---|---|---|
| `dailySendLimit` | 30 | Max outreach emails sent per day (Mon–Thu) |
| `sendDays` | [1,2,3,4] | Days of week to send (0=Sun … 6=Sat) |
| `searchThreshold` | 15 | Re-search when active pipeline drops below this per campaign |

The `bl-send` cron fetches these from DB at the start of every run.
The AI Campaign Manager constants (`CAMPAIGN_MIN_PIPELINE=10`, `CAMPAIGN_MAX_TOTAL=8`) remain hardcoded in `bl-agent`.

---

## 10. AI Agents

### Outreach email drafting (Gemini)

Runs in `bl-send` cron and the manual draft route.

Writing rules given to Gemini:
- Short, plain sentences — like typing quickly to a colleague
- **Banned words:** leverage, synergy, innovative, comprehensive, seamlessly, foster, elevate, cutting-edge, proactive, utilize
- No em dashes, no semicolons
- 120–160 words max
- Must reference something real from the target site
- Never write the keyword verbatim, never use `[bracket placeholders]`
- Sign off as: Atiur / Zimedcare

### AI Campaign Manager (Gemini)

Runs inside `POST /api/bl/agent` every day via the cron.

- Checks: actionable pipeline (discovered + email_found) < 10 AND total campaigns < 8
- If true: asks Gemini to suggest 2–3 new campaign keywords/goals for Zimedcare
- Creates them directly in DB (no HTTP round-trip)
- Topics always relevant to: oxygen concentrators, CPAP/BiPAP, nebulizers, home nursing, medical equipment rental Mumbai

### Reply intent detection (Gemini)

Runs inside the Hostinger webhook on every incoming reply.

- **positive** — agreed, expressed interest, asked for the article
- **negative** — declined, not interested, not accepting guest posts
- **neutral** — asked a question, needs more info, hasn't decided

### Article agent (Gemini) — positive replies only

1. Fetches all published Zimedcare blog posts from DB (up to 20)
2. Gemini picks the most relevant post for the campaign keyword + target domain
3. If relevant: **adapts** it for the target site (tone, audience, keeps zimedcare.com link)
4. If none relevant: **generates** a fresh 750–950 word article from scratch
5. Gemini **reviews** the article (checks: link present, 600+ words, structure, author bio)
6. Sends via Resend regardless of review result — feedback is logged only
7. Status → `article_sent`

Article always ends with this author bio (unchanged):

> *About the author: Atiur Rahman is a home healthcare specialist at [Zimedcare](https://www.zimedcare.com), Mumbai's leading provider of oxygen concentrators and CPAP/BiPAP equipment. He writes about respiratory health and home-based care in India.*

### Conversational reply agent (Gemini) — neutral/negative replies

- **Negative:** 2–3 lines, warm close, leaves door open for the future
- **Neutral:** Addresses their question, reminds them it is free, mentions reciprocal link offer

**Business rules always applied:**
- Guest posting is 100% free — no charge either side
- Offer reciprocal link: Zimedcare will link to their content from a Zimedcare blog post
- Always sign off as: Atiur / Zimedcare

---

## 11. 3-Layer Eligibility Checker

Runs before every outreach email is sent. All 3 layers must pass or the prospect is rejected with a `check_failed` BLEmail record (no `sentAt` set) and status → `rejected`.

**Layer 1 — Email prefix check**

Rejects non-editorial email prefixes:
`advertise, advertising, sales, help, support, customersupport, noreply, no-reply, webmaster, admin, marketing, billing, accounts, legal, privacy, abuse, postmaster, newsletter`

**Layer 2 — Domain blocklist**

Rejects domains that structurally cannot accept guest posts:
- Academic/research: PubMed, ResearchGate, Academia.edu, Springer, Nature, Wiley, ScienceDirect
- Market research: Statista, GrandViewResearch, MarketsAndMarkets, MordorIntelligence
- Social/platforms: Wikipedia, Facebook, Twitter, LinkedIn, Instagram, YouTube, Amazon, Flipkart
- Sports: ESPN

**Layer 3 — AI quality check (Gemini)**

Gemini receives: domain, page title, contact email, outreach goal, email subject + body.

Checks:
1. Is this domain a realistic target for guest post outreach from a home healthcare company?
2. Does the email read like a real person wrote it? (no placeholders, no leaked keywords, natural sign-off)

Returns `{"eligible": true/false, "reason": "..."}`.

---

## 12. Email Sending Rules

| Rule | Value |
|---|---|
| Daily send limit | 30 emails/day (configurable via UI) |
| Send days | Mon–Thu by default (configurable via UI) |
| Follow-up Day 3 | Sent if no reply after 3 days (no cap) |
| Follow-up Day 7 | Sent if no reply after 7 days (final, no cap) |
| Follow-up after reply | No more follow-ups once prospect has replied |
| From address | `OUTREACH_FROM_NAME <OUTREACH_FROM_EMAIL>` |
| Format | Plain text in `<pre>` tag — better deliverability than HTML |
| Tracking | 1×1 PNG pixel at `/api/bl/track/[emailId].png` |
| Resend free tier | 3,000 emails/month |

---

## 13. Webhook: Hostinger Agentic Mail

**Setup:**

1. Go to Hostinger mail → Agentic Mail → Webhooks
2. URL: `https://www.zimedcare.com/api/bl/webhooks/hostinger-mail`
3. Event: `message.received`
4. No secret key needed — Hostinger sends no signature header

**Authentication:**

The route is listed in `PUBLIC_POST` in `src/proxy.ts`. No HMAC verification — Hostinger confirmed it sends no signature. `HOSTINGER_WEBHOOK_SECRET` env var is not used and can be deleted from Vercel.

**Deduplication:**

Hostinger event `id` is stored in the `resendId` field of `BLEmail`. On every webhook call, the system checks for an existing record with that `id` before processing — prevents double-sends if Hostinger retries.

**Prospect matching:**

The incoming `data.from` email is extracted (handles both `"Name <email>"` and bare `email` formats) and matched against `BLProspect.contactEmail`.

**Flow on receipt:**

```
Incoming reply
  → Extract from email
  → Deduplicate by Hostinger event id
  → Match to prospect by contactEmail
  → Save reply (type: 'reply')
  → Update status to 'replied'
  → Detect intent (Gemini)
  → POSITIVE: smart article lookup → adapt or generate → review → send
  → NEUTRAL/NEGATIVE: generate conversational reply → send
```

---

## 14. Weekly Blog Auto-Generation

**Cron:** Runs every Monday at ~9:45 AM IST (via the main daily cron, self-gated to Mondays)

**Topic rotation** — 12 topics cycling by week number:

1. How to Choose the Right Oxygen Concentrator for Home Use in India
2. CPAP vs BiPAP: Which Machine Is Right for Sleep Apnea Patients?
3. Home Oxygen Therapy: A Complete Guide for Patients and Caregivers
4. Nebulizer vs Inhaler: When to Use Each for Asthma and COPD
5. Setting Up a Home ICU: Equipment Checklist for Post-Surgery Recovery
6. Suction Machine for Home Care: Everything You Need to Know
7. Pulse Oximeter Readings: What They Mean and When to Worry
8. Wheelchair Selection Guide: Manual vs Electric for Indian Homes
9. Air Mattress for Bedridden Patients: Preventing Pressure Sores
10. Hospital Bed Rental vs Purchase: What Indian Families Should Know
11. Breathing Exercises to Improve Lung Capacity at Home
12. Managing COPD at Home: Devices, Routine, and Lifestyle Changes

**Output:** Saved as `status: 'draft'` in the BlogPost table. Review and publish manually from the blog dashboard.

**Idempotent:** Skips if a post with the same slug already exists for this week.

---

## 15. Pipeline Monitor Agent

**URL:** `/admin/backlinks/agent`

Click **Run Health Check** to trigger `GET /api/bl/agent`.

### What it checks

| Check | Green | Amber | Red |
|---|---|---|---|
| Active campaigns | ≥1 active | All paused | None exist |
| Draft generation | No stuck prospects | 1–3 stuck 24h+ | 4+ stuck 24h+ |
| Email sending | No unsent drafts 48h+ | 1–5 unsent 48h+ | 6+ unsent 48h+ |
| Follow-ups | None overdue | 1–3 overdue | 4+ overdue |
| Reply detection | — | — | (always OK — webhook-driven) |
| Article agent | — | — | (always OK — event-driven) |
| Links earned | ≥1 link | 0 links | — |
| Weekly blog | Generated this week | Not yet (Tue+) | — |

### AI summary

After running all checks, Gemini receives the full metrics snapshot and writes 3–5 plain-English sentences naming what's working, what needs attention, and the most important next step.

### Alert emails

Sent to `atiurrahman.ansari@gmail.com` via Resend when any check is `warn` or `error`. Includes full check list + pipeline stats.

---

## 16. Brave Search Query Strategy

**Plan:** Prepaid $5/1,000 requests · $5 free credits every month = **1,000 free searches/month**

For each campaign, 5 queries run per search trigger, 20 results each = **up to 100 new prospects per campaign per run**.

| Goal | Query variants |
|---|---|
| guest_post | `keyword "write for us"`, `keyword "guest post"`, `keyword "contribute"`, `keyword "submit a post"`, `keyword "become a contributor"` |
| link_insert | `keyword "resources"`, `keyword "useful links"`, `keyword "recommended sites"`, `keyword "further reading"`, `keyword "external links"` |
| resource_page | `keyword "best tools"`, `keyword "top sites"`, `keyword "recommended resources"`, `keyword "tools and resources"`, `keyword "useful websites"` |
| broken_link | `keyword "resources"`, `keyword "links"`, `keyword "useful sites"`, `keyword "external resources"`, `keyword "related links"` |

**Monthly API usage estimate:**

| Scenario | Campaigns | Calls/trigger | Triggers/month | Total |
|---|---|---|---|---|
| Current | 3 | 15 | ~10 | ~450 |
| Max | 8 | 40 | ~10 | ~800 |

Both well within the 1,000 free monthly credits.

---

*Last updated: December 2026*
