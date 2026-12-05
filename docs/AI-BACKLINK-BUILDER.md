# AI Backlink Builder — Build Plan

**Goal:** Build a Respona-equivalent link building tool inside the Zimedcare admin, using Google Custom Search + Gemini AI + Resend.

**Cost:** $0/mo (within free tiers) vs Respona's $169/mo  
**Timeline:** ~12 days for full MVP

---

## How It Works (End-to-End Flow)

```
Admin creates campaign
       ↓
Enter target keyword (e.g. "oxygen concentrator India")
       ↓
Google Custom Search finds 50–100 relevant websites
       ↓
Scraper extracts email from each site's Contact/About page
       ↓
Gemini reads site content → writes personalized outreach email
       ↓
Resend sends email with open-tracking pixel
       ↓
Follow-up emails auto-sent on Day 3 and Day 7 if no reply
       ↓
Admin marks link as acquired → campaign complete
```

---

## Tech Stack

| Component | Tool | Cost |
|---|---|---|
| Opportunity finding | Google Custom Search API | Free 100/day |
| Contact extraction | Custom scraper (Cheerio) | Free |
| Email finding | Hunter.io (optional) | Free 25/mo |
| AI personalization | Gemini (already set up) | Free |
| Email sending | Resend (already set up) | Free 3k/mo |
| Open tracking | Resend webhooks | Free |
| DB | Prisma (already set up) | Free |
| Dashboard | Next.js admin (already set up) | — |

---

## Environment Variables Needed

```env
# Already have:
RESEND_API_KEY=re_...

# Need to add:
GOOGLE_CSE_API_KEY=         # Google Cloud Console → Custom Search API
GOOGLE_CSE_CX=              # programmablesearchengine.google.com → CX ID
HUNTER_API_KEY=             # hunter.io (optional, for email finding)
OUTREACH_FROM_EMAIL=        # e.g. atiurrahman.ansari@gmail.com
OUTREACH_FROM_NAME=         # e.g. Atiur Rahman — Zimedcare
NEXT_PUBLIC_SITE_URL=       # already set — used for tracking pixel URL
```

---

## Database Schema (New Prisma Models)

```prisma
model BLCampaign {
  id          String   @id @default(cuid())
  name        String
  keyword     String
  goal        String   // guest_post | link_insert | resource_page | broken_link
  status      String   @default("active") // active | paused | completed
  template    String?  // email subject/body template
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  prospects   BLProspect[]
}

model BLProspect {
  id            String     @id @default(cuid())
  campaignId    String
  campaign      BLCampaign @relation(fields: [campaignId], references: [id])
  url           String
  domain        String
  title         String?
  description   String?
  contactEmail  String?
  contactName   String?
  siteContent   String?    // scraped snippet used for AI personalization
  status        String     @default("discovered")
  // discovered | email_found | emailed | followed_up | replied | linked | rejected
  createdAt     DateTime   @default(now())
  updatedAt     DateTime   @updatedAt
  emails        BLEmail[]
}

model BLEmail {
  id          String     @id @default(cuid())
  prospectId  String
  prospect    BLProspect @relation(fields: [prospectId], references: [id])
  subject     String
  body        String
  type        String     @default("outreach") // outreach | followup_1 | followup_2
  sentAt      DateTime?
  openedAt    DateTime?
  resendId    String?    // Resend message ID for webhook matching
  createdAt   DateTime   @default(now())
}
```

---

## API Routes

```
POST   /api/bl/campaigns              Create campaign
GET    /api/bl/campaigns              List all campaigns
GET    /api/bl/campaigns/[id]         Campaign detail + prospects
DELETE /api/bl/campaigns/[id]         Delete campaign

POST   /api/bl/campaigns/[id]/search  Run Google CSE → populate prospects
POST   /api/bl/campaigns/[id]/scrape  Scrape contact emails from all prospects
POST   /api/bl/campaigns/[id]/draft   AI-generate email drafts for all prospects
POST   /api/bl/campaigns/[id]/send    Send all drafted emails via Resend

PATCH  /api/bl/prospects/[id]         Update status (linked, rejected, etc.)
GET    /api/bl/prospects/[id]/preview Preview AI-generated email before sending

POST   /api/bl/webhooks/resend        Receive open/click events from Resend
POST   /api/cron/bl-followups         Daily cron: send follow-up emails (Day 3, 7)
```

---

## Admin Dashboard Pages

```
/admin/backlinks                   Campaign list + stats overview
/admin/backlinks/new               Create campaign form
/admin/backlinks/[id]              Campaign detail:
  ├── Prospects table (URL, email found, status, actions)
  ├── Email preview per prospect
  ├── Send / approve buttons
  └── Analytics (sent, opened, replied, linked)
```

---

## Phase Plan

### Phase 1 — DB + Campaign CRUD (Day 1–2)
- Add 3 Prisma models, run migration
- `POST /api/bl/campaigns` — create
- `GET /api/bl/campaigns` — list
- Basic campaign list page at `/admin/backlinks`
- Campaign creation form (name, keyword, goal, email template)

### Phase 2 — Opportunity Finding (Day 3–4)
- Set up Google Custom Search API key + CX
- `POST /api/bl/campaigns/[id]/search` — queries CSE with campaign keyword
- Applies goal-specific query suffixes:
  - Guest post: `keyword + "write for us" OR "guest post"`
  - Link insert: `keyword + "resources" OR "useful links"`
  - Resource page: `keyword + "best tools" OR "top sites"`
- Saves top 50 results as prospects
- Dashboard: "Find Opportunities" button → shows results table

### Phase 3 — Contact Extraction (Day 5–6)
- `POST /api/bl/campaigns/[id]/scrape`
- For each prospect URL:
  1. Fetch HTML with `node-fetch`
  2. Parse with Cheerio
  3. Look for emails in `/contact`, `/about`, `/team` subpages
  4. Regex match `[a-z0-9.]+@[a-z0-9.]+\.[a-z]{2,}`
  5. Try common patterns: `contact@`, `info@`, `editor@`, `hello@`
  6. Optional: Hunter.io fallback for verified email
- Update prospect `contactEmail` + `status: email_found`

### Phase 4 — AI Email Generation (Day 7–8)
- `POST /api/bl/campaigns/[id]/draft`
- For each prospect with email found:
  1. Fetch first 500 words of their latest post/homepage
  2. Send to Gemini with campaign goal, site content, and template
  3. Gemini writes a subject line + personalized email body
  4. Store in `BLEmail` with `type: outreach`
- Dashboard: Preview email before sending (editable)
- "Approve All" or approve per-prospect

### Phase 5 — Email Sending + Tracking (Day 9–10)
- `POST /api/bl/campaigns/[id]/send`
- Send approved emails via Resend
- Embed 1x1 open-tracking pixel: `/api/bl/track/[emailId].png`
- Store `resendId` for webhook matching
- `POST /api/bl/webhooks/resend` — Resend webhook handler:
  - `email.opened` → update `openedAt`
- Follow-up scheduler:
  - Day 3: Send `followup_1` if no reply detected
  - Day 7: Send `followup_2` if still no reply
  - Cron: `/api/cron/bl-followups` (runs daily, reuses existing daily cron slot)

### Phase 6 — CRM Dashboard + Analytics (Day 11–12)
- Prospect pipeline view (Kanban-style columns by status)
- Per-campaign stats: Total / Emailed / Opened / Replied / Linked
- Mark as Linked (enter the acquired backlink URL)
- Mark as Rejected (removes from active outreach)
- Export prospects as CSV

---

## Google Custom Search Setup (One-time)

1. Go to `programmablesearchengine.google.com` → Create new engine
2. Set "Search the entire web" = ON
3. Copy the **CX ID** → `GOOGLE_CSE_CX` env var
4. Go to Google Cloud Console → Enable **Custom Search API**
5. Create API key → `GOOGLE_CSE_API_KEY` env var
6. Free tier: 100 queries/day. Each campaign search = 5 queries (10 results each = 50 prospects)
   → Supports 20 campaign searches/day for free

---

## Outreach Templates (Starting Point)

**Guest Post:**
> Subject: Guest post idea for [Site Name]
> Hi [Name], I've been reading [Site Name] and loved your recent piece on [topic]. I'd love to contribute a guest post on [related topic relevant to Zimedcare]. I write about medical equipment, home healthcare, and oxygen therapy for Indian patients. Would you be open to a submission?

**Link Insert:**
> Subject: Resource suggestion for your [page title] page
> Hi [Name], I came across your [page] while researching [keyword]. You might find our [specific Zimedcare page] useful to link to — it covers [specific value]. Happy to link back to a relevant page of yours as well.

**Resource Page:**
> Subject: Zimedcare for your [keyword] resources list
> Hi [Name], I noticed you have a resource page on [topic]. We run Zimedcare — a medical equipment provider in Mumbai specialising in oxygen concentrators, CPAP/BiPAP and home healthcare. Would you consider adding us to your list?

---

## Notes

- LinkedIn contact scraping is excluded (ToS violation). Email extraction from websites covers ~60–70% of prospects.
- Google CSE returns 10 results per query. We run 5 queries per campaign = 50 prospects max per search run. Re-run anytime to get fresh results.
- Follow-up emails are plain-text only (better deliverability than HTML).
- Do not send more than 50 cold emails/day from a single address (spam risk). Resend's free tier (100/day) is sufficient.
- Reply detection: Resend does not support inbound email parsing on free tier. Manual "Mark as Replied" button in dashboard is used instead. IMAP polling can be added in Phase 2 upgrade.
