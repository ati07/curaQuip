# Dealer Campaign Module — Full Plan

**Built for:** Zimedcare (zimedcare.com)
**Purpose:** Automated B2B outreach to local medical equipment dealers who don't offer repair service, converting them into referral partners
**Zimedcare's advantage:** Full-service provider — Repair + Rent + Buy. Most dealers only offer Rent + Buy and lose repair customers entirely.

---

## Table of Contents

1. [The Opportunity](#1-the-opportunity)
2. [Full Automated Flow](#2-full-automated-flow)
3. [Outreach Strategy](#3-outreach-strategy)
4. [Partner & Referral Model](#4-partner--referral-model)
5. [Database Schema](#5-database-schema)
6. [API Routes Reference](#6-api-routes-reference)
7. [Admin Pages](#7-admin-pages)
8. [Excel / CSV Import](#8-excel--csv-import)
9. [AI Agents](#9-ai-agents)
10. [Email & WhatsApp Rules](#10-email--whatsapp-rules)
11. [Analytics & Reporting](#11-analytics--reporting)

---

## 1. The Opportunity

Most medical equipment dealers across India offer:
- ✓ Sell equipment
- ✓ Rent equipment
- ✗ Repair equipment (no in-house technicians)

When a customer walks into a dealer with a broken oxygen concentrator or CPAP machine, the dealer has to turn them away. That is a lost service opportunity — and a frustrated customer.

**Zimedcare's pitch:** "Send us your repair customers. We handle everything. You earn a percentage of every job we complete."

This is a zero-cost partnership for the dealer — they refer overflow, we convert it, they earn without any investment.

---

## 2. Full Automated Flow

```
Admin creates Dealer Campaign
  (city, product category, optional referral percentage range)
          ↓
  Option A: AI Search (automated)
    Brave Search: "oxygen concentrator dealer [city]"
    5 location-specific queries × 20 results = up to 100 dealers per run
    Scrape website → extract email, phone, address
    Status: 'discovered' → 'contact_found'

  Option B: Excel / CSV Upload (manual list)
    Admin uploads .xlsx or .csv with dealer data
    System parses: Business Name, City, Phone, Email, Website, Notes
    Imported directly as DealerProspect records
    Status: 'contact_found' (skips search/scrape)
          ↓
AI drafts partnership pitch email
  Personalised per dealer (product focus, city-specific)
  Mentions we handle all repairs → they earn a percentage
  No specific price or amount mentioned
  Short, plain language — like a person wrote it
          ↓
System generates WhatsApp message link (wa.me)
  One-click for admin to send manually
  Pre-filled message in Hindi or English based on city setting
          ↓
Email sent via Resend
Status: 'emailed'
          ↓
Day 3 follow-up email (automated)
Day 7 follow-up email (automated, final)
          ↓
Dealer replies → Hostinger webhook captures it
  → AI detects intent: interested / question / not_interested
          ↓
   INTERESTED             QUESTION              NOT INTERESTED
       ↓                     ↓                       ↓
  Mark 'partner'       AI replies with         Close warmly,
  Send welcome         answers + next          leave door open
  email with           steps                   Status: 'declined'
  partnership details
  Status: 'partner'
          ↓
Partner dealer refers a repair customer
          ↓
Admin logs referral:
  Dealer → Customer name → Product → Job type (repair/service)
          ↓
Repair job completed → Admin marks referral as 'completed'
  → Percentage earned by dealer is recorded
          ↓
Monthly partner report generated per dealer:
  Referrals sent | Jobs completed | Earnings
```

---

## 3. Outreach Strategy

### Target Cities (Phase 1)

| City | Focus |
|---|---|
| **Mumbai** | Primary — Zimedcare's home market |
| **Pune** | Secondary — large medical equipment market, 3hr from Mumbai |
| **Lucknow** | Secondary — fast-growing home healthcare market in UP |

> More cities will be added in Phase 2 (Delhi, Bengaluru, Hyderabad, etc.)

### Brave Search API key

The Dealer Campaign uses a **separate Brave Search account** from the Backlink Builder.

| Module | Env var | Account |
|---|---|---|
| Backlink Builder | `BRAVE_SEARCH_API_KEY` | Account 1 |
| Dealer Campaign | `BRAVE_SEARCH_API_KEY_DEALER` | Account 2 |

Both plans: Prepaid $5/1,000 requests · **$5 free credits every month = 1,000 free searches/month each**.
Add `BRAVE_SEARCH_API_KEY_DEALER` to Vercel environment variables before the first dealer search runs.

### Finding dealers (AI Search)

Brave Search queries per campaign run (5 variants × 20 results = 100 leads):

| Product Category | Sample query variants |
|---|---|
| Oxygen Concentrator | `oxygen concentrator dealer [city]`, `oxygen cylinder supplier [city]`, `home oxygen equipment [city]`, `COPD equipment dealer [city]`, `medical oxygen supplier [city]` |
| CPAP/BiPAP | `CPAP machine dealer [city]`, `sleep apnea equipment [city]`, `BiPAP machine supplier [city]` |
| Nebulizer | `nebulizer machine dealer [city]`, `asthma equipment supplier [city]` |
| All equipment | `medical equipment dealer [city]`, `home healthcare equipment [city]`, `hospital equipment supplier [city]` |

### Website scraping — what we extract

When a dealer's website is found, Cheerio scrapes the following from their homepage, `/contact`, `/about`, and footer:

| Field | How extracted |
|---|---|
| **Email** | `mailto:` links, text patterns matching `@` |
| **Phone** | `tel:` links, Indian phone patterns (`+91`, `0`, 10-digit mobile, landline with STD code) |
| **Address** | Text near keywords: "address", "location", "find us", "visit us", "our office" — cleaned and trimmed |
| **WhatsApp** | `wa.me` links found on page, or same number as phone if WhatsApp Business detected |

If multiple phone numbers are found, all are stored (comma-separated) and admin can pick the right one. Address is stored as a single text field — not split into pin code / area.

### Manual import (Excel/CSV)

Dealers sourced from:
- IndiaMart listings
- Justdial exports
- Trade directories
- Personal contacts / field visits
- Google Maps exports

Supported columns (all optional except Business Name):

| Column | Required | Notes |
|---|---|---|
| Business Name | Yes | Dealer shop / company name |
| City | No | Auto-filled from campaign if blank |
| Phone | No | With or without country code |
| Email | No | Primary contact email |
| Website | No | Used for AI personalisation |
| Contact Name | No | Owner / manager name |
| Notes | No | Any context about the dealer |

---

## 4. Partner & Referral Model

### Partnership tiers

| Tier | Description |
|---|---|
| **Referral Partner** | Dealer sends customers to Zimedcare, earns a percentage of completed jobs |
| **Service Partner** | Zimedcare handles all repair overflow for the dealer's customer base, revenue-share arrangement |

No specific amounts or percentages are mentioned in outreach emails. The percentage is discussed and agreed upon during the follow-up conversation. Zimedcare sets the rate based on job type and volume.

### Referral tracking

When a referred customer contacts Zimedcare:
- Admin asks "How did you hear about us?" or customer mentions dealer name
- Admin logs the referral in the Dealer Referral panel: Dealer → Customer → Product → Job
- When repair is completed and paid, admin marks referral as `completed`
- Dealer's earnings are calculated at the agreed percentage and recorded

### Partner dashboard (future)
- Dealers can eventually get a read-only partner portal to track their referrals and earnings
- Not in Phase 1 — admin manages everything manually

---

## 5. Database Schema

```prisma
// Dealer outreach campaign (city + product category)
model DealerCampaign {
  id              String           @id @default(cuid())
  name            String           // e.g. "Mumbai Oxygen Dealers Q1"
  city            String           // Phase 1: mumbai | pune | lucknow
  productCategory String           // oxygen_concentrator | cpap_bipap | nebulizer | all
  status          String           @default("active") // active | paused | completed
  language        String           @default("english") // english | hindi | mixed
  createdAt       DateTime         @default(now())
  updatedAt       DateTime         @updatedAt
  prospects       DealerProspect[]
}

// Individual dealer (discovered via search or imported via Excel)
model DealerProspect {
  id            String         @id @default(cuid())
  campaignId    String
  campaign      DealerCampaign @relation(fields: [campaignId], references: [id], onDelete: Cascade)
  businessName  String
  city          String?
  domain        String?
  website       String?
  phone         String?        // primary phone (or comma-separated if multiple found)
  address       String?        // full address as scraped — not split into sub-fields
  whatsappLink  String?        // pre-generated wa.me link
  contactEmail  String?
  contactName   String?
  notes         String?
  source        String         @default("search") // search | excel_import
  status        String         @default("discovered")
  // discovered | contact_found | emailed | followed_up
  // replied | partner | declined | unresponsive
  isPartner     Boolean        @default(false)
  partnerSince  DateTime?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  emails        DealerEmail[]
  referrals     DealerReferral[]

  @@index([campaignId])
  @@index([status])
  @@index([isPartner])
}

// Outreach emails sent to dealers
model DealerEmail {
  id         String         @id @default(cuid())
  prospectId String
  prospect   DealerProspect @relation(fields: [prospectId], references: [id], onDelete: Cascade)
  subject    String
  body       String
  type       String         @default("outreach")
  // outreach | followup_1 | followup_2 | reply (inbound) | reply_sent | welcome
  sentAt     DateTime?
  openedAt   DateTime?
  resendId   String?
  createdAt  DateTime       @default(now())

  @@index([prospectId])
}

// Referrals logged when a partner dealer sends a customer
model DealerReferral {
  id           String         @id @default(cuid())
  dealerId     String
  dealer       DealerProspect @relation(fields: [dealerId], references: [id], onDelete: Cascade)
  customerName String
  phone        String?
  product      String         // oxygen_concentrator | cpap | nebulizer | other
  jobType      String         @default("repair") // repair | service | rental | purchase
  status       String         @default("pending")
  // pending | in_progress | completed | cancelled
  jobValue     Float?         // actual job value in ₹ (filled when completed)
  dealerEarning Float?        // dealer's percentage of job value
  notes        String?
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt

  @@index([dealerId])
  @@index([status])
}
```

---

## 6. API Routes Reference

### Dealer Campaigns

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/dealer/campaigns` | List all campaigns with dealer counts |
| POST | `/api/dealer/campaigns` | Create new campaign |
| GET | `/api/dealer/campaigns/[id]` | Campaign detail with all dealers |
| PATCH | `/api/dealer/campaigns/[id]` | Update campaign |
| DELETE | `/api/dealer/campaigns/[id]` | Delete campaign and all dealers |
| POST | `/api/dealer/campaigns/[id]/search` | Run Brave Search → find dealers |
| POST | `/api/dealer/campaigns/[id]/scrape` | Scrape emails/phones from dealer websites |
| POST | `/api/dealer/campaigns/[id]/draft` | AI-generate outreach drafts |
| POST | `/api/dealer/campaigns/[id]/import` | Import dealers from Excel/CSV upload |

### Dealer Prospects

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/dealer/prospects` | All dealers across campaigns (for CRM view) |
| PATCH | `/api/dealer/prospects/[id]` | Update status, mark as partner |
| DELETE | `/api/dealer/prospects/[id]` | Remove a dealer |

### Referrals

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/dealer/referrals` | All referrals (filterable by dealer, status) |
| POST | `/api/dealer/referrals` | Log a new referral |
| PATCH | `/api/dealer/referrals/[id]` | Update referral status / job value |
| DELETE | `/api/dealer/referrals/[id]` | Remove referral |

---

## 7. Admin Pages

| Page | URL | Purpose |
|---|---|---|
| Campaign list | `/admin/dealers` | All dealer campaigns, stats, create new |
| Campaign detail | `/admin/dealers/[id]` | Dealer list, status, outreach actions, import |
| CRM view | `/admin/dealers/crm` | All dealers across campaigns in Kanban |
| Partner list | `/admin/dealers/partners` | All dealers with `isPartner: true` + referral stats |
| Referrals | `/admin/dealers/referrals` | Log and track all referrals, mark completed |

### Campaign detail actions

- **Find Dealers** — Brave Search for dealers in city + product category
- **Scrape Contacts** — extract email + phone from each dealer website
- **Draft Emails (AI)** — generate personalised pitch for all contact_found dealers
- **Send All** — send all unsent drafts
- **Import from Excel** — upload .xlsx or .csv file (see Section 8)
- **Generate WhatsApp Links** — create wa.me links with pre-filled message for all dealers

### Dealer status pipeline (Kanban stages)

```
Discovered → Contact Found → Emailed → Followed Up → Replied → Partner → Declined
```

---

## 8. Excel / CSV Import

### How it works

1. Admin goes to campaign detail → clicks **Import from Excel**
2. Uploads `.xlsx` or `.csv` file
3. System parses with `xlsx` library (already installed for prospect import)
4. Maps columns intelligently — headers are case-insensitive and flexible
5. Creates `DealerProspect` records with `source: 'excel_import'`
6. Shows import summary: X imported, Y skipped (duplicates)

### Supported file formats

- `.xlsx` (Excel 2007+)
- `.xls` (Excel 97–2003)
- `.csv` (comma or semicolon separated)

### Column mapping

The system accepts flexible column names:

| Field | Accepted header names |
|---|---|
| Business Name | `business name`, `name`, `shop name`, `company`, `dealer name` |
| City | `city`, `location`, `area`, `district` |
| Phone | `phone`, `mobile`, `contact`, `number`, `whatsapp`, `phone number` |
| Address | `address`, `full address`, `shop address`, `location address` |
| Email | `email`, `email address`, `mail` |
| Website | `website`, `url`, `web`, `site` |
| Contact Name | `contact name`, `owner`, `manager`, `person` |
| Notes | `notes`, `remarks`, `comment` |

### Duplicate handling

- Duplicate detection: same `phone` OR same `email` within the same campaign
- Duplicates are skipped and counted in the import summary
- Cross-campaign duplicates are allowed (same dealer can be in multiple campaigns)

### Download sample template

A sample Excel template is downloadable from the import UI showing all supported columns with example data.

---

## 9. AI Agents

### Outreach email drafting (Gemini)

Personalised pitch for each dealer based on their business name, city, and product category.

**Key messaging points:**
- We noticed you sell [product category] — we handle all repairs
- Most dealers lose repair customers — we can take those for you
- You earn a percentage of every repair job we complete from your referrals
- Zero investment, zero risk — just forward the customer to us
- We cover Mumbai / [city] — fast turnaround, certified technicians

**Writing rules:**
- Plain language — like one business owner writing to another
- Short — 100–130 words max
- No corporate jargon
- No specific percentage or amount mentioned
- Personalised: mention their business name and city
- Sign off as: Atiur / Zimedcare

### Reply intent detection (Gemini)

Classifies incoming replies as:
- **interested** — wants to know more, open to partnership, asked for details
- **question** — has specific question (how does it work, what products, service area, etc.)
- **not_interested** — already has repair service, not interested, no capacity

### Conversational reply agent (Gemini)

- **Interested:** Sends welcome email with partnership details, next steps, asks for a 10-minute call or WhatsApp chat
- **Question:** Answers their specific question, keeps the conversation warm
- **Not interested:** Closes warmly, thanks them, leaves door open for the future

### WhatsApp message generator (Gemini)

Generates a short WhatsApp message (3–4 lines) in English or Hindi based on campaign language setting. The message is converted to a `wa.me/[phone]?text=[encoded_message]` link. Admin clicks to open WhatsApp and send with one tap — no API needed.

---

## 10. Email & WhatsApp Rules

| Rule | Value |
|---|---|
| Daily send limit | Configurable (default: 20 dealer emails/day) |
| Send days | Mon–Sat (dealers are more responsive on weekdays + Saturday) |
| Follow-up Day 3 | Sent if no reply after 3 days |
| Follow-up Day 7 | Final follow-up if still no reply |
| WhatsApp | Manual send via wa.me link (no API, no cost) |
| Language | English default; Hindi option for smaller dealers |
| From address | Same as BL builder (`OUTREACH_FROM_EMAIL`) |
| No prices in email | Never mention any ₹ amount or specific percentage in outreach |

---

## 11. Analytics & Reporting

### Campaign-level stats

- Total dealers found / imported
- Emails sent / opened / replied
- Conversion: emailed → partner rate
- WhatsApp links clicked (manual tracking)

### Partner performance

| Metric | Tracked |
|---|---|
| Total referrals sent | Yes |
| Referrals completed | Yes |
| Total job value | Yes |
| Dealer earnings (%) | Yes |
| Best performing city | Yes |
| Best performing product category | Yes |

### Monthly dealer report (future)
- Auto-generated PDF/email summary per active partner
- Shows: referrals sent, completed jobs, earnings for the month
- Not in Phase 1

---

## Implementation Phases

### Phase 1 — Core pipeline (build first)
- DB migration (4 new tables)
- Campaign CRUD
- Excel/CSV import
- Brave Search for dealers
- Email scraping
- AI email drafting
- Resend sending + follow-ups
- WhatsApp link generation
- Basic admin pages (list, detail, referrals)

### Phase 2 — Intelligence
- Hostinger webhook for dealer replies
- AI intent detection + auto-reply
- CRM Kanban view
- Partner management page
- Analytics dashboard

### Phase 3 — Scale
- Hindi email/WhatsApp templates
- Multi-city campaigns
- Partner portal (read-only login for dealers)
- Monthly PDF reports

---

*Last updated: December 2026*
