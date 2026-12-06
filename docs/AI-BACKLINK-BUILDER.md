# AI Backlink Builder — Full System Documentation

**Built for:** Zimedcare (zimedcare.com)  
**Purpose:** Automated guest-post outreach, follow-ups, article delivery, and backlink tracking  
**Cost:** $0/mo (Gemini free tier + Resend 3k/mo free + Brave Search free)  
**vs. Respona:** $169/mo saved

---

## Table of Contents

1. [System Overview](#1-system-overview)
2. [Full Automated Flow](#2-full-automated-flow)
3. [Database Schema](#3-database-schema)
4. [Environment Variables](#4-environment-variables)
5. [API Routes Reference](#5-api-routes-reference)
6. [Cron Schedule](#6-cron-schedule)
7. [Admin Pages](#7-admin-pages)
8. [AI Agents](#8-ai-agents)
9. [Email Sending Rules](#9-email-sending-rules)
10. [Webhook: Hostinger Agentic Mail](#10-webhook-hostinger-agentic-mail)
11. [Weekly Blog Auto-Generation](#11-weekly-blog-auto-generation)
12. [Pipeline Monitor Agent](#12-pipeline-monitor-agent)

---

## 1. System Overview

The backlink builder is a fully autonomous outreach system embedded inside the Zimedcare admin. Once a campaign is created, it runs end-to-end without any manual work:

- Finds relevant websites using Brave Search API
- Scrapes contact emails from each site
- Writes personalised outreach emails with Gemini AI (plain language, not AI-sounding)
- Sends up to 10 emails/day Monday–Thursday automatically
- Sends Day 3 and Day 7 follow-ups automatically
- Receives replies via Hostinger Agentic Mail webhook
- AI detects reply intent (positive / neutral / negative)
- If positive: looks for an existing Zimedcare blog post to adapt, or generates a fresh 750–950 word article, reviews it with AI, and sends it — all without human approval
- If neutral/negative: sends a conversational reply
- Tracks opens via 1×1 pixel, verifies earned backlinks by scanning the linking page
- Generates a new blog post draft every Monday

---

## 2. Full Automated Flow

```
Admin creates campaign (keyword + goal)
              ↓
Daily cron (10:00 AM IST) → /api/cron/bl-send
  → Step 0a: Search — if active pipeline < 5 prospects:
      Brave Search API: 5 goal-specific queries × 10 results = 50 prospects
      Saved as BLProspect with status: 'discovered'
  → Step 0b: Scrape — if any 'discovered' prospects exist:
      Cheerio scrapes /contact, /about pages for email addresses
      Status updated to: 'email_found'
              ↓
Daily cron (10:00 AM IST) → /api/cron/bl-send (continued)
  → Gemini drafts email for any email_found prospect with no draft yet
  → Monday–Thursday only: sends up to 10 emails/day across all active campaigns
  → Tracking pixel embedded in each email
  → Status updated to: 'emailed'
              ↓
Day 3 cron → /api/cron/bl-followups
  → Sends follow-up 1 to all 'emailed' prospects not yet replied
  → Status updated to: 'followed_up'
              ↓
Day 7 cron → /api/cron/bl-followups
  → Sends follow-up 2 (final) to all 'followed_up' prospects
              ↓
They reply → Hostinger webhook fires → /api/bl/webhooks/hostinger-mail
  → Reply saved to DB, status updated to: 'replied'
  → Gemini detects intent: positive / neutral / negative
              ↓
        POSITIVE                    NEUTRAL / NEGATIVE
            ↓                              ↓
  Look for published                 Gemini writes
  Zimedcare blog post                conversational reply
  relevant to keyword                (addresses question,
            ↓                        or thanks & closes)
  Adapt it for target site                 ↓
  (or generate fresh 750–950w)       Sent via Resend
            ↓
  AI reviews article
  (checks: link present, 600+ words,
   structure, bio, non-promotional)
            ↓
  Send article via Resend
  Status: 'article_sent'
              ↓
They publish the article and add our link
              ↓
Admin opens Earned Backlinks page → clicks Verify
  → System fetches their page, scans for zimedcare.com link
  → Saves linkedAnchor + verifiedAt
  → Status: 'linked'
```

---

## 3. Database Schema

```prisma
model BLCampaign {
  id        String       @id @default(cuid())
  name      String
  keyword   String
  goal      String       // guest_post | link_insert | resource_page | broken_link
  status    String       @default("active")  // active | paused | completed
  template  String?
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
  sentAt     DateTime?
  openedAt   DateTime?
  resendId   String?    // Resend message ID or Hostinger event ID (dedup key)
  createdAt  DateTime   @default(now())
}
```

---

## 4. Environment Variables

```env
# Email sending
RESEND_API_KEY=re_...
OUTREACH_FROM_EMAIL=info@zimedcare.com
OUTREACH_FROM_NAME=Atiur | Zimedcare

# Search
BRAVE_SEARCH_API_KEY=<your-brave-search-api-key>

# Webhooks
HOSTINGER_WEBHOOK_SECRET=<your-hostinger-webhook-secret>

# Cron
CRON_SECRET=<your-cron-secret>

# Already set
GEMINI_API_KEY=...
NEXT_PUBLIC_SITE_URL=https://www.zimedcare.com
DATABASE_URL=...
```

---

## 5. API Routes Reference

### Campaigns

| Method | Route | Purpose |
|--------|-------|---------|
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
|--------|-------|---------|
| PATCH | `/api/bl/prospects/[id]` | Update status and/or linkedUrl |
| POST | `/api/bl/prospects/[id]/verify` | Fetch linkedUrl page and confirm zimedcare.com backlink |

### Tracking & Webhooks

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/bl/track/[emailId].png` | 1×1 open tracking pixel — fires openedAt update |
| POST | `/api/bl/webhooks/resend` | Resend `email.opened` event handler |
| POST | `/api/bl/webhooks/hostinger-mail` | Hostinger `message.received` — full AI reply agent |

### CRM & Monitor

| Method | Route | Purpose |
|--------|-------|---------|
| GET | `/api/bl/crm` | All prospects across all campaigns (for Kanban view) |
| GET | `/api/bl/agent` | Pipeline health check + AI analysis report |

---

## 6. Cron Schedule

**Single Vercel cron** (hobby plan allows only one):

```json
{ "path": "/api/cron/gbp", "schedule": "30 4 * * *" }
```

`30 4 * * *` = **10:00 AM IST every day**

The main cron fans out to all tasks in parallel:

| Task | Route | Frequency |
|------|-------|-----------|
| GBP review replies | `/api/cron/gbp-reviews` | Daily |
| GBP post suggestions | `/api/cron/gbp-posts` | Daily (3-day gap enforced internally) |
| GBP photo uploads | `/api/cron/gbp-photos` | Daily (7-day gap enforced internally) |
| Backlink follow-ups | `/api/cron/bl-followups` | Daily |
| Auto-send outreach | `/api/cron/bl-send` | Daily (Mon–Thu only, enforced internally) |
| Weekly blog | `/api/cron/weekly-blog` | Daily (Monday only, enforced internally) |

### bl-send logic (daily)

1. **Every day:** If active pipeline < 5 prospects → trigger Brave Search for new prospects
2. **Every day:** If any `discovered` prospects → trigger email scrape
3. **Every day:** Draft emails for any `email_found` prospect with no draft yet
4. **Mon–Thu only:** Send up to **10 emails/day** from ready drafts across all active campaigns

### bl-followups logic (daily)

- Finds all `emailed` prospects where outreach was sent 3+ days ago → sends `followup_1`
- Finds all `followed_up` prospects where followup_1 was sent 7+ days ago → sends `followup_2`

---

## 7. Admin Pages

| Page | URL | Purpose |
|------|-----|---------|
| Campaign list | `/admin/backlinks` | All campaigns, on/off toggle, stats |
| New campaign | `/admin/backlinks/new` | Create campaign form |
| Campaign detail | `/admin/backlinks/[id]` | Prospects, email previews, manual actions, analytics |
| CRM Kanban | `/admin/backlinks/crm` | All prospects in 8-stage Kanban across all campaigns |
| Earned Backlinks | `/admin/backlinks/links` | Prospects with `linked` status, verify button |
| Pipeline Monitor | `/admin/backlinks/agent` | AI health check dashboard |

### Campaign detail actions

- **Find Opportunities** — runs Brave Search, adds up to 50 prospects
- **Scrape Emails** — extracts contact emails from each prospect site
- **Draft Emails (AI)** — generates personalised drafts for all email_found prospects
- **Send All** — sends all unsent drafts immediately (manual override of daily limit)
- **Export CSV** — downloads domain, email, status, sent count, open date
- **Pause / Resume** — toggle on the campaigns list page

### CRM Kanban stages

```
Discovered → Email Found → Emailed → Followed Up → Replied → Article Sent → Linked → Rejected
```

---

## 8. AI Agents

### Outreach email drafting (Gemini)

Runs in `bl-send` cron and the manual draft route. Instructions to Gemini:

- Short, plain sentences — like typing quickly to a colleague
- **Banned words:** leverage, synergy, innovative, comprehensive, seamlessly, foster, elevate, cutting-edge, proactive, utilize
- No em dashes, no semicolons
- 120–160 words max
- Must reference something real from the target site
- Sign off as: Atiur / Zimedcare

### Reply intent detection (Gemini)

Runs inside the Hostinger webhook on every incoming reply. Classifies as:

- **positive** — agreed, expressed interest, asked for the article, said yes/sure/send it over
- **negative** — declined, not interested, not accepting guest posts
- **neutral** — asked a question, needs more info, hasn't decided

### Article agent (Gemini) — positive replies only

1. Fetches all published Zimedcare blog posts from DB (up to 20)
2. Gemini picks the most relevant post for the campaign keyword + target domain
3. If relevant: **adapts** it for the target site (tone, audience, keeps zimedcare.com link)
4. If none relevant: **generates** a fresh 750–950 word article from scratch
5. Gemini **reviews** the article (checks: link present, 600+ words, structure, author bio)
6. Sends via Resend regardless of review result — review feedback is logged only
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

## 9. Email Sending Rules

| Rule | Value |
|------|-------|
| Daily send limit | 10 emails/day |
| Send days | Monday–Thursday only |
| Follow-up Day 3 | Sent if no reply after 3 days |
| Follow-up Day 7 | Sent if no reply after 7 days (final) |
| Follow-up after reply | No more follow-ups once replied |
| From address | `OUTREACH_FROM_NAME <OUTREACH_FROM_EMAIL>` |
| Format | Plain text in `<pre>` tag — better deliverability |
| Tracking | 1×1 PNG pixel at `/api/bl/track/[emailId].png` |
| Resend free tier | 3,000 emails/month — well within budget |

---

## 10. Webhook: Hostinger Agentic Mail

**Setup:**

1. Go to Hostinger mail → Agentic Mail → Webhooks
2. URL: `https://www.zimedcare.com/api/bl/webhooks/hostinger-mail`
3. Event: `message.received`
4. Secret key copied to `HOSTINGER_WEBHOOK_SECRET` env var in Vercel

**Signature verification:**

```
HMAC-SHA256(rawBody, HOSTINGER_WEBHOOK_SECRET)
compared with x-signature or x-webhook-signature header
using timingSafeEqual to prevent timing attacks
```

**Deduplication:**

The Hostinger event `id` is stored in the `resendId` field of `BLEmail`. On every webhook call, the system checks for an existing record with that `id` before processing — prevents double-sends if Hostinger retries.

**Prospect matching:**

The incoming `data.from` email is extracted (handles both `"Name <email>"` and bare `email` formats) and matched against `BLProspect.contactEmail`.

---

## 11. Weekly Blog Auto-Generation

**Cron:** Runs every Monday at 10:00 AM IST (via the main daily cron, self-gated to Mondays)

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

## 12. Pipeline Monitor Agent

**URL:** `/admin/backlinks/agent`  
**Access:** Monitor button on the campaigns list page

Click **Run Health Check** to trigger `GET /api/bl/agent`.

### What it checks

| Check | Green | Amber | Red |
|-------|-------|-------|-----|
| Active campaigns | ≥1 active | All paused | None exist |
| Draft generation | No stuck prospects | 1–3 stuck 24h+ | 4+ stuck 24h+ |
| Email sending | No unsent drafts 48h+ | 1–5 unsent 48h+ | 6+ unsent 48h+ |
| Follow-ups | None overdue | 1–3 overdue | 4+ overdue |
| Reply detection | — | — | (always OK — webhook-driven) |
| Article agent | — | — | (always OK — event-driven) |
| Links earned | ≥1 link | 0 links | — |
| Weekly blog | Generated this week | Not yet (Tue+) | — |

### AI summary

After running all checks, Gemini receives the full metrics snapshot and writes 3–5 plain-English sentences:
- States what's working well
- Names any specific issues directly
- Ends with the most important next action

### Prospect funnel

Visual progress bar showing count at each stage: Discovered → Email Found → Emailed → Followed Up → Replied → Article Sent → Linked → Rejected

---

## Appendix: Brave Search Query Strategy

For each campaign, 5 queries are run in parallel:

| Goal | Query variants |
|------|---------------|
| guest_post | `keyword "write for us"`, `keyword "guest post"`, `keyword "submit article"`, `keyword "contribute"`, `keyword "accept guest posts"` |
| link_insert | `keyword "resources"`, `keyword "useful links"`, `keyword "recommended sites"`, `keyword intitle:resources`, `keyword "helpful links"` |
| resource_page | `keyword "best tools"`, `keyword "top sites"`, `keyword intitle:"resources"`, `keyword "recommended"`, `keyword "tools and resources"` |
| broken_link | `keyword "resources"`, `keyword "links"`, `keyword inurl:resources`, `keyword "reference"`, `keyword "further reading"` |

Each query returns up to 10 results = **50 prospects per campaign run**.  
Brave Search API key: 5,000 free queries/month.

---

*Last updated: December 2026*
