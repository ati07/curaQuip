# Reports Module — Full Plan

**Built for:** Zimedcare (zimedcare.com)  
**Purpose:** Give the admin team a single page to monitor Sales, Rentals, and Repair performance across any time window, compare to the previous period, visualise trends, and export data for offline analysis or sharing.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Data Sources & Revenue Rules](#2-data-sources--revenue-rules)
3. [Time Period Logic (IST)](#3-time-period-logic-ist)
4. [Phase 1 — What is built](#4-phase-1--what-is-built)
5. [Phase 2 — What is being built](#5-phase-2--what-is-being-built)
6. [API Routes](#6-api-routes)
7. [UI Page Structure](#7-ui-page-structure)
8. [Chart Specifications](#8-chart-specifications)
9. [Excel Export Specification](#9-excel-export-specification)
10. [PDF Export Specification](#10-pdf-export-specification)
11. [Custom Date Range Picker](#11-custom-date-range-picker)
12. [File Map](#12-file-map)

---

## 1. Overview

The Reports page lives at `/admin/reports`. It is a `'use client'` page that fetches aggregated data from `/api/reports` and renders:

- Summary cards (total revenue, order/rental/repair counts) with ▲/▼ vs prior period
- Three sections: Sales, Rentals, Repairs — each with KPI metrics and breakdown tables
- Charts (bar / pie) for visual analysis *(Phase 2)*
- An Export toolbar with Excel and PDF download buttons *(Phase 2)*
- A Custom Date Range picker alongside the Weekly / Monthly / Yearly switcher *(Phase 2)*

All time boundaries are computed in **IST (UTC+5:30)** and stored as UTC in the DB.

---

## 2. Data Sources & Revenue Rules

| Model | Prisma name | Revenue field | Revenue condition |
|---|---|---|---|
| Orders | `Order` | `data.totalAmount` | `data.paymentStatus === 'Paid'` |
| Rentals | `Rental` | `data.paymentAmount` | `data.rentalPaymentStatus === 'Paid'` |
| Repairs | `RepairRequest` | `data.paymentAmount` | `data.repairPaymentStatus === 'Paid'` |

All three models use a `data: Json` column — aggregation is done in JS, not SQL.

Rows with `isDeleted: true` or `isMockData: true` are excluded from all queries.

---

## 3. Time Period Logic (IST)

```
IST_MS = 5.5 * 60 * 60 * 1000   // 330 minutes in ms
istToUtc(y, m, d, h, mi, s) = Date.UTC(y, m, d, h, mi, s) - IST_MS
```

| Period | Current window | Previous window |
|---|---|---|
| Weekly | Mon 00:00 IST → Sun 23:59 IST of anchor's week | Same 7 days prior |
| Monthly | 1st 00:00 IST → last-day 23:59 IST of anchor's month | Previous calendar month |
| Yearly | Jan 1 00:00 IST → Dec 31 23:59 IST of anchor's year | Previous calendar year |
| Custom *(Phase 2)* | User-selected start 00:00 IST → end 23:59 IST | Equal-length window ending day before start |

The `anchor` parameter is a `YYYY-MM-DD` string (IST date). For the UI it defaults to today's IST date. For custom ranges, `anchor` is replaced by explicit `start` and `end` params.

---

## 4. Phase 1 — What is built

| Item | Status |
|---|---|
| `GET /api/reports` — aggregated JSON | ✅ Done |
| `/admin/reports` page | ✅ Done |
| Weekly / Monthly / Yearly switcher | ✅ Done |
| Summary cards with ▲/▼ deltas | ✅ Done |
| Sales breakdown (status, payment, top products) | ✅ Done |
| Rentals breakdown (status, by product) | ✅ Done |
| Repairs breakdown (status, service type, equipment, brand, city) | ✅ Done |

---

## 5. Phase 2 — What is being built

| Item | Library | Notes |
|---|---|---|
| Bar charts — revenue trend by section | `recharts` | `BarChart` with two bars: current + previous |
| Pie / donut charts — status breakdowns | `recharts` | `PieChart` with `Cell` per slice |
| Excel export | `xlsx` (already installed) | Multi-sheet: Summary, Sales, Rentals, Repairs |
| PDF export | `jspdf` + `html2canvas` | Captures rendered report div as canvas → PDF |
| Custom date range picker | Native `<input type="date">` | Two inputs: start + end; activates a 4th mode `'custom'` |

No new DB schema changes required. No server-side PDF rendering — PDF is generated entirely client-side from the rendered DOM.

---

## 6. API Routes

### `GET /api/reports`

| Param | Type | Default | Description |
|---|---|---|---|
| `period` | `weekly \| monthly \| yearly \| custom` | `monthly` | Period type |
| `anchor` | `YYYY-MM-DD` | today IST | Used for weekly/monthly/yearly |
| `start` | `YYYY-MM-DD` | — | Required when `period=custom` |
| `end` | `YYYY-MM-DD` | — | Required when `period=custom` |

**Response shape:**
```jsonc
{
  "period": { "label": "Dec 2026", "prevLabel": "Nov 2026", "start": "...", "end": "..." },
  "summary": { "totalRevenue": 0, "prevTotalRevenue": 0, "orderCount": 0, ... },
  "sales":   { "count": 0, "revenue": 0, "byStatus": [...], "topProducts": [...], ... },
  "rentals": { "count": 0, "revenue": 0, "byStatus": [...], "byProduct": [...], ... },
  "repairs": { "count": 0, "revenue": 0, "byStatus": [...], "byCity": [...], ... }
}
```

### `GET /api/reports/export`

Same params as above. Returns a binary `.xlsx` file.

| Header | Value |
|---|---|
| `Content-Type` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `Content-Disposition` | `attachment; filename="zimedcare-report-<label>.xlsx"` |

Sheets:
1. **Summary** — period label, all KPIs, prev-period comparison
2. **Sales** — one row per order: Date, Order Status, Payment Status, Payment Method, Total Amount (₹), Items
3. **Rentals** — one row per rental: Date, Status, Product, Payment Status, Amount (₹)
4. **Repairs** — one row per repair: Date, Status, Service Type, Equipment Type, Brand, City, Payment Status, Amount (₹)

---

## 7. UI Page Structure

```
/admin/reports
├── Header row
│   ├── Page title + subtitle (current period label)
│   └── Period switcher: Weekly | Monthly | Yearly | Custom  +  Refresh  +  Export dropdown (Excel / PDF)
│
├── [Custom mode only] Date range bar
│   └── Start date input  →  End date input  +  Apply button
│
├── Summary cards row (4 cards)
│   ├── Total Revenue  ▲/▼
│   ├── Orders  ▲/▼
│   ├── Rentals  ▲/▼
│   └── Repairs  ▲/▼
│
├── Charts row (3 bar charts)  ← Phase 2
│   ├── Revenue Comparison (Sales vs Rentals vs Repairs, current vs prev)
│   ├── Order Status breakdown (bar)
│   └── Repair by City (bar)
│
├── Sales section
│   ├── KPI row (revenue, orders, paid, avg order value)
│   ├── Charts: Revenue bar + Payment status pie  ← Phase 2
│   └── Breakdowns: by status | by payment | by payment method | top products table
│
├── Rentals section
│   ├── KPI row (revenue, count, active)
│   ├── Chart: Status pie  ← Phase 2
│   └── Breakdowns: by status | by product
│
└── Repairs section
    ├── KPI row (revenue, count, completed)
    ├── Chart: By city bar + equipment type pie  ← Phase 2
    └── Breakdowns: by status | service type | equipment | brand | city
```

---

## 8. Chart Specifications

All charts use **Recharts** components rendered inside `'use client'` components.

### Revenue Comparison Bar Chart (top-level)

```
X-axis: ['Sales', 'Rentals', 'Repairs']
Two bars per group: current period (teal) + previous period (slate)
Y-axis: ₹ formatted (1L, 50K, etc.)
Tooltip: exact rupee value
```

### Order Status Pie Chart

```
Data: sales.byStatus  (label + count)
Inner radius: 40 (donut style)
Colors: rotating teal/amber/rose/violet/slate palette
Legend: label + count
```

### Repair by City Bar Chart

```
X-axis: city names (top 6)
Y-axis: count
Single bar in rose-400
```

### Payment Status Pie (Sales section)

```
Data: sales.byPaymentStatus
Donut style, same color palette
```

### Rental by Product Bar (Rentals section)

```
X-axis: product names (top 6)
Y-axis: count
Single bar in amber-400
```

### Equipment Type Pie (Repairs section)

```
Data: repairs.byEquipmentType
Donut style
```

---

## 9. Excel Export Specification

Library: **`xlsx`** (SheetJS Community Edition — already installed)

Generation: **server-side** in `/api/reports/export` route.  
The route re-fetches raw records with `createdAt` included (wider `select` than the summary route), builds the workbook, and streams it back as a buffer.

**Sheet 1 — Summary**

| Column A | Column B | Column C |
|---|---|---|
| Metric | Current Period | Previous Period |
| Total Revenue | ₹X | ₹Y |
| Sales Revenue | ₹X | ₹Y |
| Rentals Revenue | ₹X | ₹Y |
| Repairs Revenue | ₹X | ₹Y |
| Order Count | N | N |
| Rental Count | N | N |
| Repair Count | N | N |

**Sheet 2 — Sales**

Columns: `Date (IST)`, `Order Status`, `Payment Status`, `Payment Method`, `Total Amount (₹)`, `Items`

**Sheet 3 — Rentals**

Columns: `Date (IST)`, `Status`, `Product`, `Payment Status`, `Amount (₹)`

**Sheet 4 — Repairs**

Columns: `Date (IST)`, `Status`, `Service Type`, `Equipment Type`, `Brand`, `City`, `Payment Status`, `Amount (₹)`

Column widths auto-fitted. Header row bold. Number columns right-aligned.

---

## 10. PDF Export Specification

Library: **`jspdf`** + **`html2canvas`** — both client-side.

Flow:
1. User clicks "Export PDF"
2. A `ref` on the report content `<div>` is passed to `html2canvas`
3. `html2canvas` renders the div to a canvas (dark background preserved via `backgroundColor` option)
4. Canvas is embedded into a jsPDF A4 document, paginated if taller than one page
5. File saved as `zimedcare-report-<label>.pdf`

Limitations:
- Fonts render as the browser's default (not custom Tailwind fonts)
- The print must be triggered client-side only (no SSR)
- Requires the report to be fully loaded before exporting

The print div gets an `id="report-printable"` ref; the export button is disabled while loading.

---

## 11. Custom Date Range Picker

No date picker library — uses two native `<input type="date">` elements.

```
[Weekly] [Monthly] [Yearly] [Custom ▼]   ← adds 4th tab
                              ↓ when selected
[Start: __/__/____]  to  [End: __/__/____]  [Apply]
```

Constraints:
- End must be ≥ Start
- Both required before Apply is enabled
- Max range: 366 days (prevents accidental all-time queries)
- When `period === 'custom'`, API receives `start` + `end` params instead of `anchor`
- Previous period auto-calculated: equal-length window ending the day before `start`
- Label displayed as `"15 Nov – 20 Dec 2026"`

---

## 12. File Map

```
src/
├── app/
│   ├── admin/
│   │   └── reports/
│   │       └── page.tsx                ← UI (updated for Phase 2)
│   └── api/
│       └── reports/
│           ├── route.ts                ← Summary JSON (updated: custom range support)
│           └── export/
│               └── route.ts           ← Excel download (new)
└── lib/
    └── reports.ts                      ← Shared: getPeriodRange, helpers, buildReport (new)
```
