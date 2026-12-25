# SEO Intelligence Module — Existing Application Audit

> Phase 1 complete. No code has been written or modified.
> Prepared: 2026-12-24. Awaiting approval before Phase 2 begins.

---

## 1. Existing Architecture Report

### 1.1 Stack (confirmed from source)

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router) | 16.3.4 |
| Language | TypeScript | 5.9.3 |
| Styling | Tailwind CSS (v4) | 4.1.11 |
| Component library | **Custom** (no shadcn/ui installed) | — |
| Charts | Recharts (already installed) | 3.11.3 |
| Charts (admin overview) | Custom pure-CSS BarChart + DonutChart | `src/components/admin/Charts.tsx` |
| ORM | Prisma | 6.19.3 |
| Database | PostgreSQL on Neon (cloud, pooled) | — |
| Auth | JWT session cookie (`SESSION_COOKIE`) | `src/lib/jwt.ts` |
| AI | Gemini (`@google/genai`), Anthropic SDK | — |
| Email | Nodemailer (Hostinger SMTP), Resend webhook | — |
| File storage | Vercel Blob | — |
| Deployment | Vercel Hobby plan | 1 cron max |

**Critical: There is no Python anywhere in this application. No separate backend. No FastAPI. Everything is Next.js API Routes.**

### 1.2 Admin dashboard design system (must be matched exactly)

| Token | Value |
|---|---|
| Background | `bg-slate-900` / `bg-slate-950` |
| Sidebar | `bg-slate-950 border-r border-slate-800` |
| Card container | `bg-slate-900 border border-slate-700/60 rounded-2xl p-5` |
| Accent color | `teal-400` / `teal-500` |
| Active nav | `bg-teal-500/15 text-teal-400 border border-teal-500/30` |
| Text | `text-white` (primary), `text-slate-300` (secondary), `text-slate-400` (muted), `text-slate-500` (placeholder) |
| Font size | `text-xs` for most body text; `text-[10px]` for labels |
| Nav link | `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold` |
| Input | `px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-white focus:border-teal-500 outline-hidden text-xs` |
| Chart colors | `['#2dd4bf', '#f59e0b', '#f43f5e', '#a78bfa', '#60a5fa', '#34d399']` |

No dark mode toggle exists — the entire admin is dark by default. No action needed there.

### 1.3 Route structure

| Pattern | Purpose |
|---|---|
| `/admin/*` | Admin dashboard pages (`src/app/admin/`) |
| `/api/*` | Next.js API routes (`src/app/api/`) |
| `/admin/seo/*` | **New** — SEO Intelligence pages (to be added) |
| `/api/seo/*` | **New** — SEO Intelligence API routes (to be added) |
| `/api/dataforseo/*` | **New** — DataForSEO proxy routes (to be added) |

### 1.4 Middleware and auth

`src/proxy.ts` (the actual Next.js middleware) enforces:
- **Staff session** required for all `POST/PATCH/DELETE` to `/api/*` (except `PUBLIC_POST` set)
- **Admin session** required for `/api/users/*`
- **Cron secret header** (`Authorization: Bearer CRON_SECRET`) bypasses session for cron calls

All new `/api/seo/*` and `/api/dataforseo/*` POST routes will need to be **protected by staff session** — they are not in `PUBLIC_POST`. This works automatically via the existing middleware; no changes needed.

---

## 2. Existing Integrations Report

### 2.1 Google Analytics 4 — PARTIAL (frontend only)

| Component | Status |
|---|---|
| GA4 Measurement ID (`NEXT_PUBLIC_GA_MEASUREMENT_ID = G-JW26KY5RJP`) | ✅ Configured |
| `gtag.js` snippet in `src/app/layout.tsx` | Likely present |
| `gaEvent()` helper for client-side event sending | ✅ `src/lib/analytics.ts` |
| **GA4 Data API (server-side reporting)** | ❌ **Not implemented** |
| `@google-analytics/data` Node SDK | ❌ Not installed |
| Numeric GA4 Property ID in env (`GA4_PROPERTY_ID=564288693`) | ❌ **Missing from `.env`** |

### 2.2 Google Search Console — NOT IMPLEMENTED

| Component | Status |
|---|---|
| GSC API client | ❌ Not present |
| `googleapis` Node SDK | ❌ Not installed |
| `GSC_URL_PREFIX_PROPERTY` in env | ❌ **Missing from `.env`** |
| `GOOGLE_APPLICATION_CREDENTIALS` in env | ❌ **Missing from `.env`** |
| Service account JSON | Exists at `zimedcare_seo_reporting/zimedcare-reporting-service-account.json` — not referenced by the app |

### 2.3 DataForSEO — NOT IMPLEMENTED

| Component | Status |
|---|---|
| DataForSEO HTTP client | ❌ Not present |
| `DATAFORSEO_LOGIN` in env | ❌ **Missing from `.env`** |
| `DATAFORSEO_PASSWORD` in env | ❌ **Missing from `.env`** |
| Any DataForSEO API calls | ❌ None found |

### 2.4 Existing "SEO-adjacent" integrations

| Integration | Where | Notes |
|---|---|---|
| Brave Search API | `src/lib/web-search.ts`, `src/lib/brave-budget.ts` | Used by Backlink Builder outreach for prospect discovery. 1000 calls/month limit tracked in DB. **Not DataForSEO.** |
| GBP (Google Business Profile) | `src/lib/gbp.ts`, `src/lib/gbp-ai.ts`, `src/app/admin/gbp-agent/` | Fully implemented OAuth2 agent. Not relevant to SEO Intelligence. |
| `sitemap.ts`, `robots.ts` | `src/app/` | Static SEO files. No reporting. |
| `llms.txt` | `src/app/llms.txt/route.ts` | AI crawler disclosure file. |

### 2.5 Reporting configuration — in separate Python project only

The `.env` file in `zimedcare_seo_reporting/` has these variables — **none of these currently exist in the main app's `.env`**:

```
GA4_PROPERTY_ID=564288693
GSC_URL_PREFIX_PROPERTY=https://www.zimedcare.com/
GOOGLE_APPLICATION_CREDENTIALS=./zimedcare-reporting-service-account.json
REPORT_START_DATE, REPORT_END_DATE
COMPARISON_START_DATE, COMPARISON_END_DATE
COUNTRIES=India
BRAND_TERMS=Zimedcare,...
SECTION_RULES=Products=/product;...
LEAD_EVENTS=generate_lead,whatsapp_click,...
NORMALIZE_PATH_CASE=false
```

All of these must be added to the main app's `.env` as part of Phase 2.

---

## 3. Reusable Functions and Components

### 3.1 Reuse as-is (no changes)

| Asset | Location | Used for |
|---|---|---|
| `handle()` API wrapper | `src/lib/api-helpers.ts` | All new API routes |
| `ok/badRequest/unauthorized/notFound` | `src/lib/api-helpers.ts` | All new API routes |
| Recharts (`BarChart`, `PieChart`, `LineChart`, `AreaChart`) | already in `package.json` | All SEO trend charts |
| `BarChart` + `DonutChart` (custom CSS) | `src/components/admin/Charts.tsx` | Simple summary charts |
| `getPeriodRange()` | `src/lib/reports.ts` | Period selection for GA4/GSC queries |
| `istToUtc()` | `src/lib/reports.ts` | Date range construction |
| `fmtRupee()` pattern / Indian number formatting | `src/app/admin/reports/page.tsx` | Number display helpers |
| `CMSService` / `apiGet` / `apiSend` pattern | `src/services/index.ts` | Frontend data fetching pattern for new SEO service |
| `useAuth()` context | `src/context/AuthContext.tsx` | Role checks in SEO pages |
| `useToast()` context | `src/context/ToastContext.tsx` | Success/error toasts |
| `Spinner` component | `src/components/ui/Spinner.tsx` | Loading states |
| `Settings` Prisma model (singleton `id="site"`) | `prisma/schema.prisma` | Extend with SEO settings keys |
| `CronLog` Prisma model | `prisma/schema.prisma` | Log SEO snapshot jobs |
| Admin loading skeleton pattern | Used in every admin page | Loading states |
| `CHART_COLORS` palette | `src/app/admin/reports/page.tsx` | Consistent chart color use |

### 3.2 Port from Python (reimplement in TypeScript)

| Python function | Location | TypeScript equivalent |
|---|---|---|
| `normalize_url()` | `main.py:184` | `src/lib/seo/normalize-url.ts` |
| `classify_section()` | `main.py:205` | `src/lib/seo/classify-section.ts` |
| `organic_filter()` | `main.py:141` | Inline in GA4 service function |
| `ga_rows()` | `main.py:113` | `src/lib/seo/ga4-client.ts` |
| `gsc_rows()` | `main.py:156` | `src/lib/seo/gsc-client.ts` |
| `collect_ga4()` | `main.py:289` | `src/lib/seo/ga4-collector.ts` |
| `collect_gsc()` | `main.py:319` | `src/lib/seo/gsc-collector.ts` |
| `build_report()` join logic | `main.py:334` | `src/lib/seo/report-builder.ts` |

### 3.3 Admin layout integration

Add one new `section` block to `NAV_GROUPS` in `src/app/admin/layout.tsx`:

```ts
{
  section: 'SEO Intelligence',
  items: [
    { href: '/admin/seo', label: 'SEO Overview', icon: Globe2, exact: true },
    { href: '/admin/seo/pages', label: 'Pages', icon: FileSearch },
    { href: '/admin/seo/traffic', label: 'Traffic Sources', icon: BarChart3 },
    { href: '/admin/seo/ai-prompts', label: 'AI Prompts', icon: Sparkles },
    { href: '/admin/seo/ai-visibility', label: 'AI Visibility', icon: Eye },
    { href: '/admin/seo/prompt-research', label: 'Prompt Research', icon: Search },
    { href: '/admin/seo/competitors', label: 'Competitors', icon: Users2 },
    { href: '/admin/seo/backlinks', label: 'Backlinks', icon: Link },
    { href: '/admin/seo/link-comparison', label: 'Link Comparison', icon: GitCompare },
  ],
},
```

This is the **only change to the existing layout file**. Everything else is additive.

---

## 4. Missing Functionality

| Capability | Status | Action |
|---|---|---|
| GA4 Data API (server-side) | Missing | Add `@google-analytics/data` package + implement |
| GSC API (server-side) | Missing | Add `googleapis` package + implement |
| DataForSEO HTTP client | Missing | Implement as server-side fetch with Basic auth |
| Service account auth in Next.js | Missing | Add env vars, implement credential loader |
| SEO snapshot history | Missing | Add Prisma models |
| Cost confirmation UI | Missing | Build reusable `<CostConfirm>` dialog component |
| AI citation tracking | Missing | Implement via DataForSEO LLM Mentions |
| Backlink analysis | Missing | Implement via DataForSEO Backlinks API |
| Prompt research | Missing | Implement via DataForSEO AI Keyword + Labs |
| Traffic source AI classification | Missing | GA4 session source/medium breakdown |
| Competitor management | Missing | New DB model + UI |
| CSV export | Partially (exists in reports page) | Extend pattern for SEO tables |

---

## 5. Proposed Database Changes

### 5.1 Principles

- Follow the existing pattern: scalar index columns + `data Json` for the full payload
- Use Prisma migrations — never raw SQL
- Do not modify any existing model
- Append new models at the bottom of `prisma/schema.prisma`

### 5.2 New models to add

```prisma
// ── SEO Intelligence ──────────────────────────────────────────────────────────

// One row per GA4 + GSC data pull. Stores the config used so results are reproducible.
model SeoSnapshot {
  id           String   @id @default(cuid())
  periodStart  DateTime
  periodEnd    DateTime
  compareStart DateTime?
  compareEnd   DateTime?
  pulledAt     DateTime @default(now())
  meta         Json     // { sectionRules, brandTerms, leadEvents, normalizeCase }

  ga4Pages     SeoGa4Page[]
  ga4Events    SeoGa4Event[]
  ga4Countries SeoGa4Country[]
  gscPages     SeoGscPage[]
  gscQueries   SeoGscQuery[]

  @@index([pulledAt(sort: Desc)])
}

// GA4 organic landing page metrics per snapshot
model SeoGa4Page {
  id               String      @id @default(cuid())
  snapshotId       String
  snapshot         SeoSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  path             String
  section          String
  sessions         Int         @default(0)
  engagedSessions  Int         @default(0)
  addToCarts       Int         @default(0)
  keyEvents        Int         @default(0)   // sum of configured lead events on this page
  engagementRate   Float?

  @@unique([snapshotId, path])
  @@index([snapshotId])
}

// GA4 event totals per snapshot (organic filter)
model SeoGa4Event {
  id          String      @id @default(cuid())
  snapshotId  String
  snapshot    SeoSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  eventName   String
  eventCount  Int         @default(0)

  @@unique([snapshotId, eventName])
  @@index([snapshotId])
}

// GA4 organic sessions by country per snapshot
model SeoGa4Country {
  id          String      @id @default(cuid())
  snapshotId  String
  snapshot    SeoSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  country     String
  sessions    Int         @default(0)
  keyEvents   Int         @default(0)

  @@unique([snapshotId, country])
  @@index([snapshotId])
}

// GSC page-level data per snapshot
model SeoGscPage {
  id          String      @id @default(cuid())
  snapshotId  String
  snapshot    SeoSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  path        String
  section     String
  clicks      Int         @default(0)
  impressions Int         @default(0)
  ctr         Float?
  position    Float?

  @@unique([snapshotId, path])
  @@index([snapshotId])
}

// GSC page+query rows — private, not exposed by default
model SeoGscQuery {
  id          String      @id @default(cuid())
  snapshotId  String
  snapshot    SeoSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  path        String
  query       String
  clicks      Int         @default(0)
  impressions Int         @default(0)
  ctr         Float?
  position    Float?
  brandClass  String?     // BRAND | NON-BRAND | UNAVAILABLE

  @@unique([snapshotId, path, query])
  @@index([snapshotId])
}

// Competitor domains tracked across all DataForSEO features
model SeoCompetitor {
  id       String   @id @default(cuid())
  domain   String   @unique
  label    String?
  addedAt  DateTime @default(now())
}

// DataForSEO AI Visibility (LLM Mentions) — paid, stored permanently
model SeoAiVisibility {
  id           String   @id @default(cuid())
  domain       String   // "zimedcare.com" or competitor domain
  platform     String   // "chatgpt" | "perplexity" | "gemini" | "copilot" | ...
  promptsTotal Int      @default(0)
  mentionsCount Int     @default(0)
  avgPosition  Float?
  costUsd      Float?
  ranAt        DateTime @default(now())
  data         Json     // full DataForSEO response

  @@index([domain])
  @@index([ranAt(sort: Desc)])
}

// DataForSEO LLM Mentions — individual prompt rows
model SeoAiPrompt {
  id              String   @id @default(cuid())
  visibilityId    String?  // optional link to SeoAiVisibility row
  domain          String
  prompt          String   @db.Text
  platform        String
  aiSearchVolume  Int?
  isMentioned     Boolean  @default(false)
  citedUrls       Json     @default("[]")  // string[]
  competitors     Json     @default("[]")  // string[] of competing domains also cited
  firstSeen       DateTime?
  lastSeen        DateTime?
  responseText    String?  @db.Text
  costUsd         Float?
  ranAt           DateTime @default(now())
  data            Json     // full DataForSEO response row

  @@index([domain])
  @@index([platform])
  @@index([ranAt(sort: Desc)])
}

// DataForSEO prompt research / AI keyword sessions
model SeoPromptResearch {
  id        String   @id @default(cuid())
  seed      String   // user-entered topic
  language  String   @default("en")
  location  String   @default("India")
  costUsd   Float?
  ranAt     DateTime @default(now())
  data      Json     // full response

  keywords  SeoKeywordRow[]

  @@index([ranAt(sort: Desc)])
}

// Individual keyword rows from a research session
model SeoKeywordRow {
  id           String            @id @default(cuid())
  researchId   String
  research     SeoPromptResearch @relation(fields: [researchId], references: [id], onDelete: Cascade)
  keyword      String
  searchVolume Int?
  aiVolume     Int?              // AI search volume if available
  cpc          Float?
  competition  Float?
  intent       String?           // informational | commercial | navigational | transactional
  isSaved      Boolean           @default(false)

  @@index([researchId])
}

// DataForSEO Backlinks summary — one row per domain per pull
model SeoBacklinkSnapshot {
  id               String   @id @default(cuid())
  domain           String
  referringDomains Int      @default(0)
  backlinksTotal   Int      @default(0)
  dofollow         Int      @default(0)
  nofollow         Int      @default(0)
  rank             Int?
  spamScore        Float?
  costUsd          Float?
  ranAt            DateTime @default(now())
  data             Json     // full DataForSEO response

  rows SeoBacklinkRow[]

  @@index([domain])
  @@index([ranAt(sort: Desc)])
}

// Individual referring domain rows
model SeoBacklinkRow {
  id               String              @id @default(cuid())
  snapshotId       String
  snapshot         SeoBacklinkSnapshot @relation(fields: [snapshotId], references: [id], onDelete: Cascade)
  referringDomain  String
  anchor           String?
  backlinkCount    Int                 @default(0)
  dofollow         Boolean             @default(true)
  domainRank       Int?
  firstSeen        DateTime?
  lastSeen         DateTime?
  isNew            Boolean             @default(false)
  isLost           Boolean             @default(false)

  @@index([snapshotId])
}

// Audit log of all paid DataForSEO API calls and their cost
model SeoApiCostLog {
  id        String   @id @default(cuid())
  endpoint  String   // e.g. "dataforseo_labs/google/keyword_suggestions/live"
  params    Json
  costUsd   Float?
  status    String   // "ok" | "error"
  message   String?
  calledAt  DateTime @default(now())

  @@index([calledAt(sort: Desc)])
  @@index([endpoint])
}
```

### 5.3 Existing models that may need minor extension

| Model | Change |
|---|---|
| `Settings` | No schema change — SEO settings (competitors list, default period) can live in `Settings.data` under a `seo` key. No migration needed. |
| None others | — |

---

## 6. Proposed Navigation and UI Changes

### 6.1 Navigation change

**File**: `src/app/admin/layout.tsx`
**Change**: Insert one new entry in `NAV_GROUPS` array between `'Sales & Marketing'` and `'People & System'`.

```ts
{
  section: 'SEO Intelligence',
  items: [
    { href: '/admin/seo', label: 'SEO Overview', icon: Globe2, exact: true },
    { href: '/admin/seo/pages', label: 'Pages', icon: FileSearch },
    { href: '/admin/seo/traffic', label: 'Traffic Sources', icon: BarChart3 },
    { href: '/admin/seo/ai-prompts', label: 'AI Prompts', icon: Sparkles2 },
    { href: '/admin/seo/ai-visibility', label: 'AI Visibility', icon: Eye },
    { href: '/admin/seo/prompt-research', label: 'Prompt Research', icon: Search },
    { href: '/admin/seo/competitors', label: 'Competitors', icon: Users2 },
    { href: '/admin/seo/backlinks', label: 'Backlinks', icon: Link },
    { href: '/admin/seo/link-comparison', label: 'Link Comparison', icon: GitCompare },
  ],
},
```

All icons already exist in `lucide-react` (confirmed: `^0.553.0`).

### 6.2 New page files

```
src/app/admin/seo/
  page.tsx                   ← SEO Overview
  layout.tsx                 ← shared layout wrapper (optional, for sub-nav)
  pages/page.tsx             ← Pages module
  traffic/page.tsx           ← Traffic Sources
  ai-prompts/page.tsx        ← AI Prompts (DataForSEO LLM Mentions)
  ai-visibility/page.tsx     ← AI Visibility (Cross Aggregated Metrics)
  prompt-research/page.tsx   ← Prompt Research
  competitors/page.tsx       ← Competitors
  backlinks/page.tsx         ← Backlinks
  link-comparison/page.tsx   ← Link Comparison
```

### 6.3 New reusable SEO UI components

```
src/components/seo/
  KpiCard.tsx          ← metric card with delta badge (reusable across all screens)
  SeoTable.tsx         ← sortable/filterable table with section badge
  PeriodPicker.tsx     ← date range selector (28d / 90d / custom)
  CostConfirm.tsx      ← "This will cost $X.XX — Proceed?" modal dialog
  SnapshotBanner.tsx   ← "Data from: 23 Dec 2026 · Refresh" banner
  EmptyState.tsx       ← empty state with icon and CTA
  ErrorRetry.tsx       ← error state with Retry button
  DataSourceTag.tsx    ← "Source: GSC" / "Source: GA4" badge chip
```

### 6.4 New API routes

```
src/app/api/seo/
  refresh/route.ts            ← POST — pull fresh GA4 + GSC, store SeoSnapshot
  snapshots/route.ts          ← GET  — list all SeoSnapshot rows
  overview/route.ts           ← GET  — combined KPI summary from latest snapshot
  pages/route.ts              ← GET  — joined GA4+GSC page table
  traffic/route.ts            ← GET  — GA4 channel/country/device breakdown
  settings/route.ts           ← GET/PUT — SEO-specific settings

src/app/api/dataforseo/
  cost/route.ts               ← GET  — estimate cost for any endpoint
  ai-visibility/route.ts      ← GET (read stored) / POST (run, requires confirm)
  ai-prompts/route.ts         ← GET (read stored) / POST (run)
  prompt-research/route.ts    ← GET (read stored) / POST (run)
  backlinks/route.ts          ← GET (read stored) / POST (run)
  link-comparison/route.ts    ← GET (read stored) / POST (run)
  history/route.ts            ← GET  — SeoApiCostLog
```

### 6.5 New library files

```
src/lib/seo/
  credentials.ts       ← load service account JSON, return GoogleAuth object
  ga4-client.ts        ← port of ga_rows() — calls GA4 Data API
  gsc-client.ts        ← port of gsc_rows() — calls GSC Search Analytics
  ga4-collector.ts     ← port of collect_ga4() — full data collection function
  gsc-collector.ts     ← port of collect_gsc()
  report-builder.ts    ← port of build_report() — joins GA4 + GSC
  normalize-url.ts     ← port of normalize_url()
  classify-section.ts  ← port of classify_section()
  dataforseo.ts        ← DataForSEO HTTP client (fetch with Basic auth)
  seo-settings.ts      ← read SEO config from env + DB Settings model
```

---

## 7. DataForSEO Endpoint Implementation Plan

> All paid endpoints must check for `confirmed: true` in the request body before calling the DataForSEO API.
> Every call must log to `SeoApiCostLog`.

### 7.1 AI Prompts — LLM Mentions

**Endpoint**: `POST https://api.dataforseo.com/v3/ai_optimization/llm_mentions/tasks_post`
**GET results**: `GET https://api.dataforseo.com/v3/ai_optimization/llm_mentions/tasks_get/{id}`

Payload:
```json
[{ "target": "zimedcare.com", "language_code": "en" }]
```

Response fields to map:
- `items[].prompt` — the question/prompt text
- `items[].se_type` — platform (chatgpt, gemini, perplexity, etc.)
- `items[].ai_search_volume` — monthly AI search volume
- `items[].is_mentioned` — boolean
- `items[].cited_urls` — array of URLs
- `items[].first_seen_date`, `last_seen_date`
- `items[].competing_domains` — other domains cited

**Cost**: Check pricing at docs.dataforseo.com/v3/ai_optimization/llm_mentions/overview/. Task-based endpoint — cost incurred at task creation.

### 7.2 AI Visibility — Cross Aggregated Metrics (live)

**Endpoint**: `POST https://api.dataforseo.com/v3/ai_optimization/llm_mentions/cross_aggregated_metrics/live`

Payload:
```json
[{ "targets": ["zimedcare.com", "competitor1.com"], "language_code": "en" }]
```

Response: per-domain, per-platform aggregated visibility scores.

**Note**: This is a **live** endpoint — no task polling needed.

### 7.3 Prompt Research — AI Keyword Search Volume

**Endpoint**: `POST https://api.dataforseo.com/v3/ai_optimization/ai_keyword_data/keywords_search_volume/live`

Payload:
```json
[{ "keywords": ["buy oxygen concentrator india"], "language_code": "en", "location_name": "India" }]
```

Response: `items[].ai_search_volume`, `items[].monthly_searches[]`

### 7.4 Prompt Research — DataForSEO Labs Keyword Suggestions

**Endpoint**: `POST https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_suggestions/live`

Payload:
```json
[{
  "keyword": "oxygen concentrator rental",
  "language_name": "English",
  "location_name": "India",
  "include_seed_keyword": true,
  "limit": 100
}]
```

Response: `items[].keyword_data.keyword`, `.keyword_data.keyword_info.search_volume`, `.keyword_data.keyword_properties.keyword_difficulty`, `.keyword_data.search_intent_info.main_intent`

### 7.5 Backlinks Overview

**Endpoint**: `POST https://api.dataforseo.com/v3/backlinks/summary/live`

Payload:
```json
[{ "target": "zimedcare.com", "include_subdomains": true }]
```

Response: `referring_domains`, `backlinks`, `rank`, `spam_score`, `referring_ips`

**Referring domains list**: `POST https://api.dataforseo.com/v3/backlinks/referring_domains/live`

### 7.6 Link Comparison — Domain Intersection

**Endpoint**: `POST https://api.dataforseo.com/v3/backlinks/domain_intersection/live`

Payload:
```json
[{
  "targets": [
    { "target": "competitor1.com", "type": "domain" },
    { "target": "competitor2.com", "type": "domain" }
  ],
  "exclude_targets": [{ "target": "zimedcare.com", "type": "domain" }],
  "limit": 100
}]
```

Returns referring domains linking to competitors but NOT to zimedcare.com — these are link opportunities.

### 7.7 Cost estimation

Before every paid call, the frontend fetches `GET /api/dataforseo/cost?endpoint=...` which calls:
```
GET https://api.dataforseo.com/v3/appendix/user_data
```
and returns account balance + per-call cost from the DataForSEO pricing table (cached in DB for 24h).

---

## 8. Security and Performance Risks

### 8.1 Security risks

| Risk | Severity | Mitigation |
|---|---|---|
| Service account JSON key currently in `zimedcare_seo_reporting/` project root | High | Move to `C:\secure\google\` or encode as `GOOGLE_SA_JSON` env var (base64 JSON string). Never commit. |
| GA4/GSC/DataForSEO credentials to add to `.env` | High | Already gitignored — `.gitignore` covers `.env*`. Confirm before adding. |
| GSC query data contains private search terms | Medium | `SeoGscQuery` table must NOT be exposed by any public GET API endpoint. Admin-only, session-required. |
| DataForSEO credentials in env on Vercel | Medium | Use Vercel environment variables dashboard (encrypted). Never in source. |
| `proxy.ts` must guard all new `/api/seo/*` and `/api/dataforseo/*` POST routes | Medium | Existing middleware handles this automatically — new routes need no changes unless added to `PUBLIC_POST` (they must NOT be). |
| DataForSEO spend without user confirmation | Medium | Enforce `confirmed: true` in request body on all paid POST routes. 400 if absent. |
| Admin URL pages (`/admin/seo/*`) must not be indexed | Low | Already covered by existing `X-Robots-Tag: noindex, nofollow` header applied to `/admin(.*)` in `next.config.ts`. |

### 8.2 Performance risks

| Risk | Mitigation |
|---|---|
| GA4 Data API calls on every page load | Store in `SeoSnapshot`; refresh on-demand. Never call on page render. |
| GSC returns up to 25k rows per page — slow if unoptimized | Use existing pagination pattern from Python code; limit to needed dimensions |
| DataForSEO task-based endpoints require polling | Use simple async task creation → store task ID → poll from client or via a cron-triggered check |
| Neon DB cold start (existing issue) | Same as today — retry on connection failure, as currently handled |
| Vercel function 300s timeout (`maxDuration = 300`) | GA4 + GSC full pull may approach this limit. Consider splitting GA4 and GSC into separate refresh routes |
| Vercel Hobby: 1 cron only | If SEO snapshot should run daily, schedule it inside the existing `/api/cron/gbp` cron job alongside other tasks. Already the established pattern for this app. |

---

## 9. Phased Implementation Roadmap

### Phase 2 — Database and backend foundation

1. Add new env vars to `.env` (and Vercel dashboard): `GA4_PROPERTY_ID`, `GSC_URL_PREFIX_PROPERTY`, `GOOGLE_APPLICATION_CREDENTIALS` (or `GOOGLE_SA_JSON`), `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`, `REPORT_START_DATE`, `REPORT_END_DATE`, `COMPARISON_START_DATE`, `COMPARISON_END_DATE`, `BRAND_TERMS`, `SECTION_RULES`, `LEAD_EVENTS`, `NORMALIZE_PATH_CASE`
2. Add new Prisma models (migration)
3. Install `@google-analytics/data` and `googleapis` packages
4. Implement `src/lib/seo/credentials.ts` — load service account
5. Implement `src/lib/seo/normalize-url.ts` and `classify-section.ts` (TypeScript ports)
6. Implement `src/lib/seo/ga4-client.ts` and `gsc-client.ts`
7. Implement `src/lib/seo/seo-settings.ts` — read config from env
8. Implement `POST /api/seo/refresh` — full GA4 + GSC pull, stores `SeoSnapshot`
9. Implement `GET /api/seo/snapshots`
10. Implement `GET /api/seo/overview`
11. Implement `GET /api/seo/pages`
12. Implement `src/lib/seo/dataforseo.ts` — HTTP client with Basic auth, cost logging
13. Implement `GET /api/dataforseo/cost`

### Phase 3 — GA4 and Search Console screens

1. Add SEO Intelligence section to `src/app/admin/layout.tsx`
2. Build shared `src/components/seo/` components: `KpiCard`, `SnapshotBanner`, `EmptyState`, `ErrorRetry`, `DataSourceTag`, `PeriodPicker`
3. Build SEO Overview page (`/admin/seo/page.tsx`) with 12 KPI cards
4. Build Pages module (`/admin/seo/pages/page.tsx`) with sortable table
5. Build Traffic Sources (`/admin/seo/traffic/page.tsx`) with channel breakdown

### Phase 4 — DataForSEO: AI Mentions and AI Visibility

1. Build `CostConfirm` dialog component
2. Implement `POST /api/dataforseo/ai-visibility` and `GET`
3. Implement `POST /api/dataforseo/ai-prompts` and `GET`
4. Build AI Prompts page (`/admin/seo/ai-prompts/page.tsx`)
5. Build AI Visibility page (`/admin/seo/ai-visibility/page.tsx`)

### Phase 5 — Prompt Research

1. Implement `POST /api/dataforseo/prompt-research`
2. Build Prompt Research page with keyword table, AI volume, intent, save/copy

### Phase 6 — Competitors

1. Add competitor management UI in SEO Settings or inline
2. Build Competitors page with DataForSEO visibility comparison
3. Wire competitors into AI Visibility cross-platform comparison

### Phase 7 — Backlinks and Link Comparison

1. Implement `POST /api/dataforseo/backlinks`
2. Implement `POST /api/dataforseo/link-comparison`
3. Build Backlinks page with referring domains, anchors, new/lost
4. Build Link Comparison page with link gap table

### Phase 8 — SEO Overview finalization

1. Connect all data sources to SEO Overview KPI cards
2. Add trend charts using stored snapshots
3. Add "Top performing pages" and "Pages losing traffic" lists

### Phase 9 — SEO Overview + reporting

1. Add optional daily snapshot to `runBlAgentCron`-style cron handler inside existing `/api/cron/gbp`
2. Implement `GET /api/seo/settings` and `PUT /api/seo/settings`
3. Build SEO Settings tab in `/admin/seo/` or extend existing `/admin/settings`

### Phase 10 — Testing and hardening

1. Confirm no existing tests are broken
2. Test all loading / empty / error / retry states
3. Confirm DataForSEO spend guard (`confirmed: true`) is enforced
4. Confirm GSC query data is not accidentally exposed
5. Add CSV export to Pages, Backlinks, and Prompt Research tables
6. Final deployment and env var sync to Vercel

---

## 10. Summary of immediate actions before Phase 2

The following must be confirmed by you before any code is written:

| Action | Detail |
|---|---|
| **Confirm DataForSEO credentials** | Provide `DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD` to add to `.env` |
| **Confirm service account JSON** | Move `zimedcare_seo_reporting/zimedcare-reporting-service-account.json` to a secure location outside the project, OR decide to store it as `GOOGLE_SA_JSON` env var (base64 encoded) |
| **Confirm reporting dates** | Should `REPORT_START_DATE` / `REPORT_END_DATE` be fixed dates (like the Python script) or always a rolling 90-day window? |
| **Confirm section rules** | The existing Python `.env` has `SECTION_RULES=Products=/product;Repair Services=/repair;...`. Confirm these are the ones to use in the app |
| **Approve migration** | Adding new Prisma models will create a new migration. This is safe (additive only), but needs confirmation |





## Usage:

Here's a practical playbook — how each tool feeds the next, and what actions to take.

---
The workflow: 4 steps to Rank 1

# Step 1 — Know where you stand (AI Visibility + Backlinks)

Run AI Visibility for zimedcare.com

It tells you:
- How many AI prompts mention your site (ChatGPT separately from Google AI Overview)
- Your "mention %" — out of all AI searches about medical equipmeedcare appear in the answer

Run Backlinks for zimedcare.com

It tells you:
- Total backlinks and referring domains
- Your Domain Rank (DataForSEO's 0–100 authority score)
- Dofollow vs nofollow split

What you learn: Your baseline. If Domain Rank is below 30 and AI mentions are near zero, you know authority-building is the priority before anything else.

---
# Step 2 — Understand the gap (Link Comparison)

Add competitors to the Competitors list, then run Link Comparison
- zimedcare.com
- 2–4 direct competitors (e.g. medpick.in, healthgenie.in, rentic

What you learn:
- Exact backlink gap: if a competitor has 5,000 referring domains and you have 50, you need ~100x the link building
- Spam score: if a competitor has high spam, they're vulnerable tovertaking them with clean links
- Domain Rank gap: tells you how aggressive your link building needs to be

---
# Step 3 — Find the right keywords (Prompt Research)

Run Prompt Research for your core service topics, e.g.:
- oxygen concentrator rental
- medical equipment rental Mumbai
- CPAP machine on rent
- hospital bed on rent

What the 3 columns tell you:

┌─────────────────┬─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│     Column      │                                                        What to do with it                                                        │
├─────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Volume (Google) │ High volume = lots of competition. If >10k, hard to rank fast                                                                    │
├─────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ AI Vol          │ High AI vol + low Google vol = early-mover opportunity. AI is sending traffic Google isn't tracking yet                          │
├─────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ Intent          │ informational → write a blog/guide. commercial → optimize your service page. transactional → optimize your checkout/enquiry page │
└─────────────────┴─────────────────────────────────────────────────────────────────────────────────────────────────────┘

Action: Keywords with high AI volume + commercial/transactional ity pages to build or improve.

---
# Step 4 — Win the AI citation game (AI Prompts)

Run AI Prompts for zimedcare.com

This shows you the actual questions ChatGPT and Google AI answered where zimedcare was cited. Look at two things:

1. The prompts — these are almost your page titles. If ChatGPT cited you for "where to rent oxygen concentrator in Mumbai", make sure you have a dedicated page
for that exact query.
2. The Competitors column (brand entities) — these are the brands appearing in the same AI answer alongside you. If medpick.in appears in 80% of your citations,
they're your real AI-era competitor. Build content that displaces

---
Concrete actions to get Rank 1 and more backlinks

For backlinks (most impactful):

1. Medical directory listings — Practo, Sulekha, JustDial, IndiaMART, TradeIndia. Free, high-authority, dofollow. Each listing = 1 referring domain from a DA
60+ site.
2. Hospital and clinic partnerships — Ask hospitals/clinics you work with to link to your rental page from their "equipment partners" or "where to rent" page.
3. Guest posts on health blogs — 2–3 posts per month on health/mesites with DR > 20.
4. Local news / press — A story about "affordable medical equipment rental" in Times of India Health, Hindustan Times, or any city newspaper gets you a high-DR
link instantly.
5. Manufacturer pages — If you rent Philips/ResMed/Medtronic equipment, ask if they have a "find a dealer" or "rental partner" page. Those links carry huge
authority.

For AI ranking (fastest growing channel):

1. One page per city + equipment — oxygen-concentrator-rental-mumAI tools answer location queries and cite the most specificmatching page.
2. Add structured data (FAQ schema) — AI tools preferentially cit5 Q&A pairs to every service page answering the exact questionspeople ask AI assistants.
3. Answer the "why" and "how" — Add a short section on each page:hat equipment do I need for home oxygen therapy?" — these becomeAI citation triggers.
4. Consistency across the web — Your NAP (Name, Address, Phone) msiness, Practo, JustDial, and your site. AI tools cross-referencethese to confirm you're a real, trustworthy business.

---
Your priority order right now

1. Run Link Comparison (zimedcare vs 3 competitors) → know the ga
2. Run Prompt Research on 10 keywords → find AI Vol opportunities
3. Run AI Prompts → see which questions already cite you
4. Build 10 directory listings this week → easiest DR boost
5. Create city+equipment landing pages for top AI Vol keywords
6. Add FAQ schema to existing service pages                                                                                                                     
The backlinks tool and AI Visibility track your progress month over month — run them every 4 weeks to see if Domain Rank is climbing and if AI mention count is growing.
```
