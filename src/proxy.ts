import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession, type SessionPayload } from '@/lib/jwt';

// Mutating API calls that must stay open to guests / customers.
// Payment routes are guarded by amount-from-DB + Razorpay signature verification,
// and the webhook by its own HMAC — so they are safe to expose without a session.
const PUBLIC_POST = new Set([
  '/api/enquiries',
  '/api/orders',
  '/api/repairs',
  '/api/payments/order',
  '/api/payments/verify',
  '/api/payments/webhook',
  '/api/callback-requests',
  '/api/activity-logs',
  '/api/bl/webhooks/hostinger-mail',
  '/api/bl/webhooks/resend',
  '/api/dealer/webhooks/hostinger-mail',
]);
// GET endpoints that expose PII → restricted.
const ADMIN_GET_PREFIXES = ['/api/customers', '/api/enquiries', '/api/notifications', '/api/activity-logs', '/api/followups'];
const AUTH_GET_PREFIXES = ['/api/orders', '/api/rentals', '/api/repairs'];
// Public GET exceptions that would otherwise be caught by a broader prefix
// above. The repair tracker returns a single PII-trimmed ticket to guests.
const PUBLIC_GET_PATHS = new Set(['/api/repairs/track']);
// Endpoints reserved for ADMIN on every method (staff & role administration).
const ADMIN_ONLY_PREFIXES = ['/api/users'];
// Per-user endpoints: any signed-in user (any role), all methods.
const AUTH_ALL_PREFIXES = ['/api/cart', '/api/wishlist'];
// POST endpoints open to any signed-in user (matched by shape, not prefix,
// because the product id is embedded in the path). Product reviews.
const AUTH_POST_MATCHERS: ((p: string) => boolean)[] = [
  (p) => p.startsWith('/api/products/') && p.endsWith('/reviews'),
];

const isStaff = (s: SessionPayload | null) => s?.role === 'ADMIN' || s?.role === 'STAFF';
const isAdmin = (s: SessionPayload | null) => s?.role === 'ADMIN';

function signinRedirect(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = '/auth/signin';
  url.searchParams.set('redirect', req.nextUrl.pathname);
  return NextResponse.redirect(url);
}

const forbidden = () => NextResponse.json({ error: 'Forbidden' }, { status: 403 });
const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

export default async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySession(token) : null;

  // ---- Protected pages ----
  if (pathname.startsWith('/admin')) {
    return isStaff(session) ? NextResponse.next() : signinRedirect(req);
  }
  if (pathname.startsWith('/account')) {
    return session ? NextResponse.next() : signinRedirect(req);
  }
  // Checkout requires a signed-in customer so every order links to a real
  // account (order history, rental/repair tracking). The cart stays public;
  // a guest cart merges into the account cart on sign-in.
  if (pathname.startsWith('/checkout')) {
    return session ? NextResponse.next() : signinRedirect(req);
  }

  // ---- API ----
  if (pathname.startsWith('/api/')) {
    if (pathname.startsWith('/api/auth/')) return NextResponse.next();

    // Internal cron-to-cron calls carry the CRON_SECRET bearer token — let them through.
    if (req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.next();
    }

    // ADMIN-only endpoints (all methods) — staff & role administration.
    if (ADMIN_ONLY_PREFIXES.some((p) => pathname.startsWith(p))) {
      return isAdmin(session) ? NextResponse.next() : session ? forbidden() : unauthorized();
    }

    // Per-user endpoints (all methods) — cart & wishlist. Any signed-in user.
    if (AUTH_ALL_PREFIXES.some((p) => pathname.startsWith(p))) {
      return session ? NextResponse.next() : unauthorized();
    }

    const method = req.method.toUpperCase();

    if (method === 'GET' || method === 'HEAD') {
      if (PUBLIC_GET_PATHS.has(pathname)) return NextResponse.next();
      if (ADMIN_GET_PREFIXES.some((p) => pathname.startsWith(p))) {
        return isStaff(session) ? NextResponse.next() : session ? forbidden() : unauthorized();
      }
      if (AUTH_GET_PREFIXES.some((p) => pathname.startsWith(p))) {
        return session ? NextResponse.next() : unauthorized();
      }
      return NextResponse.next(); // public catalog/content
    }

    // Mutations
    if (method === 'POST' && PUBLIC_POST.has(pathname)) return NextResponse.next();
    if (method === 'POST' && AUTH_POST_MATCHERS.some((m) => m(pathname))) {
      return session ? NextResponse.next() : unauthorized();
    }
    return isStaff(session) ? NextResponse.next() : session ? forbidden() : unauthorized();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/account', '/account/:path*', '/checkout', '/checkout/:path*', '/api/:path*'],
};
