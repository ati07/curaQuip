# Admin & Staff Access

Zimedcare has **three roles**: `ADMIN` (full console access), `STAFF` (operations
only), and `CUSTOMER` (storefront). Self-registration on the storefront **always**
creates a `CUSTOMER` — the API rejects any role sent from the client, so no one can
make themselves an admin by signing up. Admins are granted one of the ways below.

- `ADMIN` — everything, including the **Staff & Roles** page (`/admin/users`).
- `STAFF` — the admin console except staff/role management.
- `CUSTOMER` — storefront + their own account only.

---

## 1. Sign in as the seeded admin (local/dev)

The dev seed creates real console accounts:

| Role  | Email                  | Password            |
|-------|------------------------|---------------------|
| ADMIN | `admin@zimedcare.com`   | `admin2026@secure`  |
| STAFF | `staff@zimedcare.com`   | `tech2026@secure`   |

Sign in at `/auth/signin` → you land in `/admin`.
(These are seed credentials — **never ship them to production**.)

## 2. Invite / promote from the console (once you're an admin)

Go to **Staff & Roles** (`/admin/users`, ADMIN-only):

- **Add Staff** → set Role = **Admin** → they receive an email invite to set their
  own password.
- **Edit** an existing staff member → change their Role to **Admin**.

> Note: this page lists only `ADMIN`/`STAFF` users. Someone who already
> **self-registered as a `CUSTOMER`** won't appear here, and you can't re-invite
> their email (it's already taken). Promote them with the database method below.

---

## 3. Make a user an admin directly in the database

Use this to **bootstrap the very first admin** on a fresh production database, or
to promote an existing customer. Three interchangeable options — pick one.

### Option A — Prisma Studio (GUI, easiest)

```bash
npx prisma studio
```

Open the **User** table → find the row by email → change `role` to `ADMIN` → **Save**.

### Option B — SQL one-liner

```bash
npx prisma db execute --schema prisma/schema.prisma --stdin
```

Then paste (replace the email) and press Ctrl-D / Enter:

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = 'you@example.com';
```

> `db execute` runs the statement but does **not** print rows, so it won't show a
> `SELECT` result. Use Option A or C if you want to see before/after values.

### Option C — throwaway tsx script (verifies before/after)

Create `prisma/promote-tmp.ts`:

```ts
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
const email = process.argv[2]?.toLowerCase();
async function main() {
  const before = await prisma.user.findUnique({
    where: { email },
    select: { email: true, name: true, role: true, isActive: true },
  });
  if (!before) { console.log(`NOT_FOUND: ${email}`); return; }
  console.log('BEFORE:', before);
  const after = await prisma.user.update({
    where: { email },
    data: { role: 'ADMIN' },
    select: { email: true, name: true, role: true, isActive: true },
  });
  console.log('AFTER :', after);
}
main().catch(console.error).finally(() => prisma.$disconnect());
```

Run it, then delete it:

```bash
npx tsx prisma/promote-tmp.ts you@example.com
rm prisma/promote-tmp.ts
```

Valid roles are `ADMIN`, `STAFF`, `CUSTOMER` (stored as plain strings on `User.role`).

---

## Important notes

- **Sessions are cached in a 7-day JWT.** A promoted user must **sign out and back
  in** (or wait for the token to expire) before the new role takes effect — the role
  is read from the session cookie, not the database, on each request.
- The account must be `isActive = true` to sign in.
- **Lockout guards:** the console won't let you demote, disable, or delete the
  **last active administrator**, and you can't change your **own** role/active status
  from the Staff & Roles page — so keep at least one other admin, or use the database
  method to recover.
