# Zimedcare — Build Progress

_Last updated: 2026-09-21 (branding/logo rollout, dashboard-managed hero banners, banner image upload)_

This document tracks what has been implemented and what remains. The project is a medical
equipment **sales + rental + repair** platform built on Next.js 16 (App Router), React 19,
TypeScript, and Tailwind CSS v4.

---

## Phase 1 — Frontend Gap Closure ✅ COMPLETE

All PRD frontend pages/modules are implemented against a **centralized mock-data +
localStorage service layer** (`src/services`), which is intentionally swappable for the real
backend without touching UI code.

### Public storefront
- **Info pages:** `/about`, `/contact` (enquiry form → `CMSService`), `/faq` (searchable accordion).
- **Legal pages:** `/terms`, `/privacy`, `/shipping`, `/returns` — via shared `PolicyPage` component.
- **Product detail (`/product/[slug]`):** full PRD tab set — Description, Medical Specifications,
  Clinical Features, **Rental Info**, **Delivery & Setup**, **Warranty & Support**, Usage & Safety, Reviews.
- **Account (`/account`):** new **Dashboard** overview tab (stat cards, quick actions, recent activity)
  in addition to Orders, Rentals, Repairs, Profile, Addresses.
- Existing: home, shop, category, cart, checkout, wishlist, compare, search, blog, repair, order-success.

### Admin console (`/admin`)
- **Dashboard:** KPI cards + dependency-free charts (6-month revenue `BarChart`, order-status `DonutChart`),
  recent orders / rental fleet tables. Grouped sidebar navigation.
- **Catalog:** Products (list + create/edit via shared `ProductForm`, duplicate action),
  Categories (full CRUD), Brands (derived from products).
- **Content:** Blog (list + create/edit via shared `BlogForm`), Banners, FAQs, Homepage (announcement + rails).
- **Sales & Marketing:** Payments (derived from orders), Enquiries, Coupons, Promotions overview.
- **People & System:** Customers, Users (staff & roles), Settings
  (general / delivery & tax / payment / notifications).

### SEO infrastructure (PRD §39)
- `src/app/sitemap.ts` — static routes + product/category/blog slugs.
- `src/app/robots.ts` — disallows admin/account/checkout/auth; references sitemap.
- **JSON-LD structured data:** `Organization` + `WebSite` (root layout), `Product` (product page),
  `BlogPosting` (blog detail).
- Metadata: `metadataBase`, title template.

### Shared components (built to avoid duplication)
`PageHero`, `PolicyPage`, `ProductForm`, `BlogForm`, `Charts` (`BarChart` / `DonutChart`).

### Verification
`npm run build` → exit 0. All 50+ routes prerender / type-check / lint clean.

---

## Phase 2 — Production Backend

Confirmed architecture decisions:

| Area | Decision |
|------|----------|
| Database | **PostgreSQL + Prisma** |
| Auth | **Custom JWT + bcrypt**, roles `ADMIN` / `STAFF` / `CUSTOMER` |
| Payments | **Razorpay** (TEST keys available) — order-create → checkout → signature verification → webhook |

### Phase 2a — Data layer + API ✅ COMPLETE
Persistence is live end-to-end. The UI is untouched; the service layer now talks to a real DB.

- **Prisma schema** (`prisma/schema.prisma`, Prisma 6.19.3): hybrid design — indexed scalar
  columns for querying + a `data Json` (jsonb) blob holding the full typed domain object, so the
  API returns shapes identical to `src/types` with zero client reshaping. Every seedable model
  carries `isMockData Boolean @default(false)`.
- **Migration** applied (`init`) against local PostgreSQL (`curaquip` database).
- **Seed** (`prisma/seed.ts`, `npm run db:seed`): inserts all `INITIAL_*` datasets flagged
  `isMockData: true`. Idempotent — deletes existing mock rows first, never touches real data.
- **Cleanup** (`prisma/cleanup-mock.ts`, `npm run db:cleanup-mock`): purges all `isMockData: true`
  rows across every table once real data is uploaded.
- **Repositories** (`src/lib/repositories.ts`, `server-only`): Prisma-backed data access mirroring
  the old service methods, including cross-entity logic (category `productCount`, order→rental
  auto-creation, rental extension history, order/repair status transitions). App-created records
  default `isMockData: false`.
- **REST API** (`src/app/api/*`): 22 route handlers (list/create + id-scoped update/delete/actions).
- **Service swap** (`src/services/index.ts`): now `fetch`es the API instead of localStorage,
  preserving every async signature — client components are unchanged. Single-item getters remain
  derived client-side from list fetches, as before.
- **Verification:** `npm run build` → exit 0 (48 pages, 22 API routes); DB round-trip smoke-tested
  (`/api/products`, `/api/categories`, `/api/settings`, `/api/repair-packages`) returning correct shapes.

### Phase 2b — Auth + RBAC ✅ COMPLETE
Custom JWT + bcrypt authentication with role-based access control is live end-to-end. The UI
sign-in/sign-up flows now establish real server sessions; the admin area and PII endpoints are
protected.

- **JWT (edge-safe)** (`src/lib/jwt.ts`, `jose` HS256): `signSession` / `verifySession` over a
  `cq_session` httpOnly cookie (7-day expiry, `JWT_EXPIRES_IN` / `JWT_SECRET` from env). No
  bcrypt/Prisma imports so it runs on the Edge runtime (used by the proxy).
- **Password + session** (`src/lib/auth.ts`, `server-only`): bcrypt hashing (cost 12),
  `createSession` / `destroySession` / `getSession` via `next/headers` cookies. Cookie is
  `httpOnly`, `sameSite=lax`, and `secure` in production (HTTPS required in prod).
- **User model + repo**: real credential columns on `User` (email, name, `passwordHash`, `role`,
  `department`, `isActive`) — never stored in the jsonb blob. `userRepo` never exposes `passwordHash`.
- **Auth API** (`src/app/api/auth/*`): `register` (forces `CUSTOMER` — role escalation is never
  accepted from the client, PRD §43), `login`, `logout`, `me`.
- **RBAC proxy** (`src/proxy.ts`, Next 16 `proxy` convention): protects `/admin` (staff only) and
  `/account` (any session) pages; enforces API access — PII GETs (`/api/customers`, `/api/enquiries`)
  are staff-only, `/api/orders` & `/api/rentals` require a session, mutations require staff except a
  public POST allowlist for guest flows (`/api/enquiries`, `/api/orders`, `/api/repairs`).
- **AuthContext** (`src/context/AuthContext.tsx`): rewritten to call the real API; restores session
  from the cookie on mount, exposes `login` / `loginAs` (seeded demo credentials) / `signup` / `logout`.
- **Demo users** seeded (`isMockData: true`): `admin@zimedcare.com` / `staff@zimedcare.com` /
  `aarav.malhotra@example.com` with role presets matching the sign-in page.
- **Verification:** `npm run build` → exit 0. Auth + RBAC smoke-tested against a dev server with a
  persistent cookie jar — ADMIN 200s on protected GETs, CUSTOMER gets 200 on own data + **403** on
  PII/mutations, guests get **401**. (Note: `npm start` serves over plain HTTP where the `secure`
  cookie won't round-trip; production must be behind HTTPS.)

### Phase 2c — Razorpay payments ✅ COMPLETE (online purchases)
One-time online payments (card / UPI / net banking) are wired end-to-end through
Razorpay's hosted Checkout. Cash-on-delivery is unchanged. **Scope:** one-time
purchases only — rental deposits / recurring auto-debit are intentionally out of
scope for this phase.

- **Server helper** (`src/lib/razorpay.ts`, `server-only`): talks to the Razorpay
  REST API via Basic auth (no extra dependency) to create orders; verifies the
  Checkout payment signature and webhook signature with Node `crypto`
  (constant-time compare). Keys come from env only; the publishable `key_id` is
  the only value sent to the browser (it is not a secret).
- **Flow:** checkout creates our order as `Pending` → `POST /api/payments/order`
  creates a matching Razorpay order using the amount **from our persisted order**
  (never the client) → Razorpay Checkout modal (`src/lib/razorpayCheckout.ts`)
  → `POST /api/payments/verify` validates the signature and settles the order
  `Paid`/`Confirmed`. COD confirms immediately with no online step.
- **Webhook** (`POST /api/payments/webhook`): authoritative backstop. Verifies the
  `x-razorpay-signature` HMAC against the raw body; handles `payment.captured` /
  `order.paid` / `payment.failed`. Idempotent — a re-delivered event or a
  duplicate verify call never double-settles (`orderRepo.markPaid` is a no-op once
  Paid).
- **Repo** (`src/lib/repositories.ts`): `orderRepo.attachRazorpayOrder`,
  `markPaid`, `markPaymentFailed`, `getByRazorpayOrderId`. Razorpay ids live in the
  order's jsonb `data` blob — **no schema migration**.
- **Rate limiting** (`src/lib/rate-limit.ts`): in-memory fixed-window guard on the
  payment order/verify endpoints (PRD §43). Per-process only — back with Redis for
  multi-instance production.
- **Proxy**: `/api/payments/{order,verify,webhook}` added to the public-POST
  allowlist (guest checkout); each is self-guarded by signature + server-side amount.
- **Admin Payments** page already derives from `order.paymentStatus`, so verified
  payments show as **Paid** automatically.
- **Verification:** `npm run build` → exit 0 (48 pages; the 3 payment routes
  registered). Live Razorpay **test-mode credentials verified** — create-order
  handshake against `api.razorpay.com` returns a valid `order_*` id. Keys live in
  local `.env` (gitignored). Remaining manual check: full browser modal → verify
  round-trip (requires a running dev server + a human in the Checkout iframe).

#### Required env (`.env`)
```
RAZORPAY_KEY_ID="rzp_test_xxxxxxxx"
RAZORPAY_KEY_SECRET="xxxxxxxx"
RAZORPAY_WEBHOOK_SECRET="xxxxxxxx"   # matches the secret set on the dashboard webhook
```
Webhook URL to register in the Razorpay dashboard (must be publicly reachable —
use a tunnel like ngrok in dev): `https://<host>/api/payments/webhook`, events
`payment.captured`, `payment.failed`, `order.paid`.

### Phase 2d — Auth production hardening + email verification & password reset ✅ COMPLETE
Removed all demo/scaffolding from the auth surface and added real email-based
account verification and password recovery. **Role model confirmed: 3 roles —
`ADMIN` / `STAFF` / `CUSTOMER`** (ADMIN = full control, STAFF = operations/technician,
CUSTOMER = storefront). No changes to the role set.

**Demo scaffolding removed (was shipping real credentials to the browser):**
- `AuthContext`: deleted the `loginAs()` one-click role switcher and the
  `DEMO_CREDENTIALS` map (held all three roles' plaintext passwords). `login()`
  no longer takes a client `role`; it returns the server's role for redirect.
- Sign-in page: removed pre-filled admin credentials, the Admin/Customer/Technician
  role tabs, the "Quick 1-Click Access" buttons, and the fake "forgot password"
  `alert()`. Redirect now follows the **server-returned** role.
- Sign-up page: removed the demo "pre-fill profile" buttons and the misleading
  **Administrator** account type (the server always forces `CUSTOMER`, PRD §43).
  Terms consent now defaults **unchecked**. Individual/Hospital retained (both →
  CUSTOMER); hospital `organization` is now persisted on the customer profile.
- Header / admin layout / account page: removed every `loginAs` call. The admin
  console link is gated on `isAdmin`; admin layout shows the **real session user**
  (was hardcoded "Administrator / admin@curaequip.com") and has a Sign Out button.
- Removed unsubstantiated compliance/marketing claims (ISO 13485 / HIPAA / 256-bit SSL)
  from the auth pages.

**Email verification (phone verification deferred):**
- `User.emailVerified DateTime?` added; new `VerificationToken` model stores only
  the **SHA-256 hash** of each one-time token (raw token is emailed, never persisted),
  with a `type` (`EMAIL_VERIFY` | `PASSWORD_RESET`) and `expiresAt`. Migration
  `20260909201012_auth_email_verification_reset` applied.
- Registration issues a 24h verification link (email send failure never breaks signup).
- `POST /api/auth/verify-email` (single-use), `POST /api/auth/resend-verification`
  (session-guarded, rate-limited). Account page shows an "unverified" banner with a
  resend button; login/`me` responses now include `emailVerified`.

**Password reset:**
- `POST /api/auth/forgot-password` — always returns a generic `{success:true}`
  regardless of whether the email exists (no account enumeration), rate-limited per IP.
- `POST /api/auth/reset-password` — validates a 1h single-use token, updates the
  bcrypt hash, and drops the current session so the user re-authenticates.
- Pages: `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`.

**Email delivery** (`src/lib/email.ts`, `server-only`): Resend REST API via plain
`fetch` (no SDK dep, mirrors the Razorpay helper). Without `RESEND_API_KEY` the
message (and link) is logged to the server console so flows work in local dev.
Token helpers in `src/lib/tokens.ts`; `tokenRepo` + `userRepo.markEmailVerified`/
`updatePassword` in `src/lib/repositories.ts`.

**Required env additions (`.env`):** `RESEND_API_KEY`, `EMAIL_FROM` (must be a
verified sender/domain in Resend for production delivery). Links use `NEXT_PUBLIC_SITE_URL`.

**Verification:** `npm run build` → exit 0. Full API round-trip smoke-tested against a
dev server: register → `emailVerified:false` → verify-email → `true` (token single-use,
replay rejected); forgot-password generic-200 for known **and** unknown emails →
reset-password → login with new password OK, old password 401.

### Phase 2e — Staff & role administration (real `/api/users`) ✅ COMPLETE

Replaced the admin **Staff & Roles** page's localStorage mock array with a real,
DB-backed users API so admins can provision genuine staff/admin accounts.

- **API** (`/api/users`, `/api/users/[id]`) — `GET` list console users (ADMIN+STAFF),
  `POST` create + invite, `PATCH` update (name/department/role/active), `DELETE` remove,
  `POST /[id]` resend invite. All return a **safe user shape** — `passwordHash` is never selected.
- **RBAC:** `ADMIN_ONLY_PREFIXES = ['/api/users']` in `proxy.ts` gates every method to
  `role === 'ADMIN'` (STAFF get 403, guests 401). The "Staff & Roles" nav item is hidden for STAFF.
- **Invite flow (no plaintext passwords emailed):** new accounts are created pre-verified with a
  throwaway password hash, then emailed a "set your password" link. Reuses the `PASSWORD_RESET`
  token type (so the existing reset-password route consumes it) with a longer 7-day `INVITE_TTL`.
  Helper: `src/lib/staff-invite.ts`; template: `staffInviteEmail()`.
- **Lockout guards:** cannot demote/disable/remove the **last active administrator**; cannot
  demote/disable/delete **your own** account mid-session.
- **New repo methods** (`userRepo`): `listStaff`, `getSafeById`, `createStaff`, `updateStaff`,
  `delete`, `countActiveAdmins` + `SafeUser` type.

**Verification:** `npm run build` → exit 0; `tsc --noEmit` clean. Live smoke test (admin session):
list ✓, unauth 401 ✓, STAFF 403 ✓, create→`invited:true` ✓, duplicate 409 ✓, PATCH ✓,
demote-last-admin 403 ✓, self-delete 403 ✓, resend invite ✓, delete ✓ (cascades tokens).

## Session 2026-09-16 — Product-page parity, persistent reviews, repair/PII fixes

Two commits pushed to `main` this session (both auto-deploy on Vercel).

### Product-page field parity + persistent customer reviews ✅ (`377197b`)

- **Four admin-captured fields now displayed** on `/product/[slug]` (were saved but never
  rendered): `usageInstructions` and `safetyInformation` in the Instructions tab (the generic
  hardcoded steps remain only as a fallback when both are empty), plus `delivery.estimatedDays`
  and `delivery.fee` in the Delivery tab ("Free delivery" when fee is 0).
- **Reviews were fake** — `handleAddReview` only did `setReviewsList(...)` (in-memory, lost on
  refresh); there was no reviews API. Now **persisted for signed-in customers only**:
  - New `POST /api/products/[id]/reviews` + `productRepo.addReview()` — appends to the product's
    `data.reviews` JSON and recomputes the aggregate `rating` + `reviewsCount` (no migration).
  - **Anti-spoofing:** authorship is set server-side from the session (`session.name`); the client
    sends only rating + comment.
  - `proxy.ts` `AUTH_POST_MATCHERS` lets any signed-in user POST `/api/products/*/reviews`
    (guests → 401). The form shows "Posting as {name}" when signed in, else a sign-in prompt.
  - **Deferred:** verified-purchase badge (Customer/Order link is by email — non-trivial), review
    moderation (auto-publish), and edit/delete-own-review.

### Repair tracking + account page — PII owner-scoping ✅ (`9d22390`)

Fixed a real data leak found while verifying the repair page.

- **The bug:** the repair tracker called `GET /api/repairs` — the entire table, **unauthenticated**
  (proxy treated it as public) — and filtered client-side, exposing every customer's name, phone,
  email and home address to anyone (confirmed live). The `/account` page likewise rendered
  `getAll()` for orders/rentals/repairs **unfiltered**, so a signed-in customer saw everyone's records.
- **The fix:**
  - New public `GET /api/repairs/track?ticket=` returns a **single, PII-trimmed** ticket (new
    `RepairTrackingInfo` type — no name/phone/email/street address, only coarse city) so guests can
    still track. `proxy.ts` `PUBLIC_GET_PATHS` exempts this path from the new auth requirement.
  - `GET /api/repairs` now requires a session (added to `AUTH_GET_PREFIXES`) and **scopes by role:**
    ADMIN/STAFF see all; customers see only tickets booked under their email.
  - `GET /api/orders` and `/api/rentals` now scope the same way (they were returning all rows to any
    signed-in user).
  - New repo methods: `repairRepo.getTrackingByTicket` / `getByEmail`, `orderRepo.getByEmail`,
    `rentalRepo.getByEmail`. `RepairService.getByTicket` now hits the tracker endpoint (null on 404)
    instead of downloading the whole table; the track UI shows city only (street address dropped).
- **Residual note:** the tracker is keyed only on the ticket number (`REP-YYYY-NNNN`, guessable) —
  a big improvement over dumping the table and no longer leaks contact details, but a second factor
  (e.g. ticket + last-4 phone) would harden it further.

**Verification (both commits):** `tsc --noEmit` clean, ESLint clean on all changed files; repair
booking / packages / status stepper confirmed working (real prod ticket `REP-2026-4824` exists).

---

## Session 2026-09-16 (cont.) — Order-paid notifications

**The gap:** after a customer paid, nobody was notified. `orderRepo.markPaid()` was a pure DB
write; the admin only learned of a new order by manually opening `/admin`. The Settings →
Notifications toggles are a **localStorage-only stub** (`curaquip_admin_notifications`) that nothing
server-side reads. Built two of the four channels the user selected (email ×2, in-app feed); the
third (WhatsApp/SMS) was **deferred by the user**.

### Trigger point (shared by both phases)
New server-only `src/lib/notifications.ts` → `notifyOrderPaid(order)`, called from inside
`orderRepo.markPaid()` **right after** the DB update — i.e. **after the idempotency guard**
(`if (paymentStatus === 'paid') return`). Both the Razorpay verify route and the webhook call
`markPaid`, so this placement guarantees the fan-out runs **exactly once** per order. Every channel
is wrapped in its own `try/catch`: a notification failure can never roll back an already-settled
payment. The call itself is a dynamic `import()` to avoid a static circular import with the
repository layer.

### Phase 1 — Admin + customer emails ✅ (`87d12bd`)
- `src/lib/email.ts` gained `orderPaidAdminEmail(order)` and `orderReceiptEmail(order)`, reusing the
  existing Resend `sendEmail` / `shell` / `button` helpers — **no new dependency, no migration**.
- **Admin alert** → `SiteSettings.supportEmail`: order number, customer name/email/phone, Razorpay
  payment id, line items (rentals flagged), subtotal→total breakdown, delivery address, and an
  "Open in admin console" button to `/admin/orders`.
- **Customer receipt** → the buyer: the same itemised summary + total paid + a "View your orders"
  link to `/account`.
- Dev fallback unchanged: with no `RESEND_API_KEY`, `sendEmail` logs to the console, so the flow
  works end-to-end locally.

### Phase 2 — In-app admin notification feed ✅ (`2d34eca`)
- **New Prisma `Notification` model** (real columns: `type`, `title`, `body`, `link`, `read`,
  `data` JSON, `createdAt`; indexed on `read` + `createdAt`) — real columns because the feed filters
  on `read` and sorts by `createdAt`. Migration `20260916121218_add_notifications`.
  - ⚠️ **The migration SQL was hand-written** because the local `.env` has no `DIRECT_URL`
    (Prisma's `directUrl` is required by the schema), so `prisma migrate dev` can't run locally. It
    applies to prod Neon automatically on the next Vercel deploy via the build script
    (`prisma migrate deploy && next build`). **Until that deploy lands, `/api/notifications` 500s in
    prod** (table missing), then self-heals.
- `notificationRepo` (`create` / `list` / `unreadCount` / `markRead` / `markAllRead`) and domain
  type `AdminNotification` in `src/types` (named to avoid clashing with the DOM `Notification`
  global on the client).
- `notifyOrderPaid` also writes an `ORDER_PAID` feed row (title = amount, body = order# + customer,
  link `/admin/orders`).
- **API:** `GET /api/notifications` (recent 30 + unread count) and `POST /api/notifications`
  (`{ id }` marks one read, `{ all: true }` marks all read). `proxy.ts`: GET added to
  `ADMIN_GET_PREFIXES`; POST falls through to the default staff-only mutation rule — so the whole
  endpoint is ADMIN/STAFF-only.
- **UI:** `src/app/admin/NotificationBell.tsx` — a client component in the admin header (`layout.tsx`)
  that polls every 60s, shows an unread badge, opens a dropdown of recent notifications, marks items
  read on click (optimistic) and navigates to their link, with a "Mark all read" action.

### Phase 3 — WhatsApp/SMS to admin ⏸️ DEFERRED (user chose "skip for now")
Emails + in-app feed deemed sufficient. If revisited: needs a provider decision (MSG91 / Twilio /
Gupshup) + credentials; the plan is a pluggable module mirroring the email dev-log/unconfigured
fallback. Making the Settings → Notifications toggles actually drive delivery is separate future work
(they're client-only today).

**Verification:** `tsc --noEmit` clean (only stale `.next` generated-file noise, filtered), ESLint
clean on all changed files.

---

## Session 2026-09-21 — Branding rollout, hero banners, banner uploads

Five commits pushed to `main` this session (all auto-deploy on Vercel), plus a global
navigation UX pass carried over from the prior session (`059006c`, `5787ceb`, `9ae2be4` —
top progress bar + skeleton loaders across home rails).

### Logo / branding rollout ✅ (`c4f2f0d`)
The new `public/logo.png` now replaces every text/placeholder wordmark:
- **Header** — logo image replaces the `ShieldCheck` box + "Zimedcare Medical" text wordmark.
- **Footer** — logo on a white chip (dark footer needs a light backing).
- **Admin layout** — logo on a white chip replaces the "CQ" badge, with an "Admin Console" caption.
- **Root `layout.tsx` metadata** — `icons` (favicon/shortcut/apple), OG `images`, and twitter `images`
  all point at `/logo.png`.
- **Email template** (`src/lib/email.ts`) — `shell()` header uses `<img src="{siteUrl}/logo.png">`
  instead of the text wordmark.

### Typography cleanup ✅ (`7016260`, `e526155`)
Lightened heavy title weights for a cleaner look: product `h1` (`/product/[slug]`) and the
QuickView modal title → `font-semibold`; all seven homepage section `h2` titles `font-black` →
`font-semibold`.

### Dashboard-managed hero banners on the storefront ✅ (`b29c87e`, sizes fix `f72a68a`)
**The gap:** banners created in `/admin/banners` (persisted via `CMSService`/`/api/banners`) were
never rendered on the site — `getBanners` was only called in the admin. Now wired:
- `src/app/page.tsx` gained a module-scope `BannerHero` (badge / heading / description / CTA +
  responsive desktop/mobile images, carousel dots when >1) and fetches banners in its `Promise.all`.
- `activeBanners` = `isActive` filtered, `sortOrder` sorted (memoized); a 6s rotation effect advances
  the hero when more than one is active. Falls back to the original static hero grid when no active
  banner exists.
- Fixed a `next/image` `sizes` warning on the admin banner preview thumbnail.

### Image upload for the banner form ✅ (`178b156`)
`/admin/banners` gained a reusable **`ImageUploadField`** (drag/click-to-upload + live preview +
paste-URL fallback), replacing the raw Desktop/Mobile image-URL text inputs. Reuses the shared
`uploadFilesToStore` split (dev → local disk `/api/uploads/local`, prod → Vercel Blob) with image
content-type + 5 MB size validation — same pattern as the product/category forms. No schema change.

### Notification migration applied locally
The `20260916121218_add_notifications` migration (hand-written last session because local `.env` has
no `DIRECT_URL`) was applied to the local `curaquip` DB via a one-off script injecting
`DIRECT_URL = DATABASE_URL` for that single command (**not** persisted to `.env`). Bell verified
working end-to-end locally (authenticated `GET /api/notifications` → 200). Prod is healthy — the
endpoint returns 401 (auth), not 500, confirming the table exists after the deploy's `migrate deploy`.

**Verification:** `tsc --noEmit` clean; ESLint clean on changed files (one pre-existing
`set-state-in-effect` warning on the banners page's `load()` effect predates this work).

**Known follow-ups (carried):** rotate the Neon DB password (pasted in an earlier chat) and
rotate/strip the seeded admin password in prod; a local test notification row
(`cmub00fq90000fiks8ih0y2mh`) can be deleted.

---

## Session 2026-10-29 — Repair payment via Razorpay Payment Links

**The gap:** repair pricing was removed from the public site (`2bdf58a`), so repairs are quoted
manually by staff — but there was **no way to collect payment** on the quote. Phase 2c online
payments only cover storefront purchases (hosted Checkout needs a cart/order). Added a Payment-Link
flow that mirrors the existing order-payment architecture — **no new dependency, no DB migration**
(payment state lives in the repair's jsonb `data` blob, like Razorpay ids on orders).

- **Type** (`src/types/index.ts`): `RepairRequest` gained optional `repairPaymentStatus`
  (`Unpaid`/`Link Sent`/`Paid`/`Failed`), `paymentAmount`, `razorpayPaymentLinkId`, `paymentLinkUrl`,
  `razorpayRepairPaymentId`, `paidAt`. `RepairTrackingInfo` left unchanged (tracker stays read-only).
- **Razorpay helper** (`src/lib/razorpay.ts`): new `createPaymentLink()` → `POST /v1/payment_links`
  (same Basic-auth `fetch` pattern as `createRazorpayOrder`), `notify {sms,email}` on so Razorpay
  delivers the link, `reference_id` = ticket, `callback_url` → the tracker, `notes.kind='repair'`.
- **Repo** (`src/lib/repositories.ts`, `repairRepo`): `attachPaymentLink` (→ `Link Sent`),
  `getByPaymentLinkId`, `markRepairPaid` (**idempotent**, verifies `expectedLinkId`, fans out
  `notifyRepairPaid` via dynamic import past the guard — exactly-once), `markRepairPaymentFailed`.
- **Create-link API** (`src/app/api/repairs/[id]/payment-link/route.ts`, new `POST`): rate-limited;
  amount = `finalCost ?? estimatedCost` **server-side** (400 if none, 409 if already Paid). Staff-only
  is automatic — `PUBLIC_POST` in `proxy.ts` is an **exact-match Set**, so this subpath falls through
  to the default staff/admin rule. No proxy change.
- **Webhook** (`src/app/api/payments/webhook/route.ts`): branches on a `payment_link` entity **before**
  the order logic — `payment_link.paid` → `repairRepo.getByPaymentLinkId` → `markRepairPaid`; order
  events unchanged. Still always 200 on a signed event; idempotent on replay.
- **Notifications** (`src/lib/notifications.ts` + `src/lib/email.ts`): `notifyRepairPaid` = in-app
  `REPAIR_PAID` feed row + admin alert + customer receipt, reusing the `shell`/`button` email helpers.
- **Admin UI** (`src/app/admin/repairs/page.tsx`): Manage modal gained a **Payment** section —
  status badge, "Generate & send payment link" (saves the quote first, then creates the link), a
  copyable short-URL field, and a Paid state with the payment id.
- **Customer UI** (`src/app/account/page.tsx`): repairs tab shows a **"Pay ₹X now"** button when a
  link is pending and a **Paid** badge once settled (account only — tracker untouched, per decision).
- **Service** (`src/services/index.ts`): `RepairService.createPaymentLink(id)`.

**Dashboard step (ops):** subscribe the existing webhook to the **`payment_link.paid`** event
(alongside `payment.captured` / `payment.failed` / `order.paid`). Reuses existing env — no new vars.

**Verification:** `tsc --noEmit` clean; `npm run build` exit 0 with `/api/repairs/[id]/payment-link`
registered; **live test-mode handshake** against `api.razorpay.com/v1/payment_links` returned a valid
`plink_*` id + `short_url` (HTTP 200), confirming the request shape. Remaining manual checks (need a
dev server + tunnel + auth cookie): full admin-generate → customer-pay → webhook-settle round-trip,
and auth 401/403/200 on the new endpoint.

---

### Security constraints (must hold)
- **Raw card details are never stored** (PRD §31). Razorpay keys live in server env vars only.
- Admin area: auth, RBAC, protected routes, session handling, input validation, rate limiting (PRD §43).

### Mock-data seeding strategy 🔖
Seed the real database with the existing mock data, but **flag every seeded row** so real
production data can be distinguished and the seed data purged later.

- Add an `isMockData Boolean @default(false)` (or `source String`) column to every seeded model.
- Seed script inserts all `INITIAL_*` datasets from `src/data/mockData.ts` with `isMockData: true`.
- Provide a cleanup script (`prisma/cleanup-mock.ts`) that deletes `where: { isMockData: true }`
  once real data has been uploaded.
- New records created through the app/admin default to `isMockData: false`.

### Remaining steps
1. ~~Prisma schema + `isMockData` flag.~~ ✅
2. ~~DB connection, migrations, seed script from `mockData.ts`.~~ ✅
3. ~~Swap the `src/services` layer from localStorage to API routes.~~ ✅
4. ~~Cleanup tooling for flagged mock data.~~ ✅
5. ~~Custom JWT + bcrypt auth (register/login/session), route protection + RBAC middleware.~~ ✅
6. ~~Razorpay integration (order create, checkout, signature verify, webhook).~~ ✅ (one-time purchases)

### DB commands
| Command | Purpose |
|---------|---------|
| `npm run db:migrate` | Create/apply a migration (dev) |
| `npm run db:generate` | Regenerate Prisma client |
| `npm run db:seed` | Seed flagged mock data (idempotent) |
| `npm run db:cleanup-mock` | Delete all `isMockData: true` rows |
| `npm run db:studio` | Open Prisma Studio |
