import { NextResponse } from 'next/server';
import { userRepo, customerRepo, tokenRepo } from '@/lib/repositories';
import { hashPassword, createSession } from '@/lib/auth';
import { createToken, TOKEN_TTL } from '@/lib/tokens';
import { sendEmail, verificationEmail, siteUrl } from '@/lib/email';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import type { Customer } from '@/types';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    // Throttle account creation per IP.
    const limit = rateLimit(`register:${clientIp(req)}`, 5, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const { name, email, phone, password, organization } = await req.json();

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json({ error: 'Name, email and password are required.' }, { status: 400 });
    }
    if (String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (await userRepo.findByEmail(normalizedEmail)) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    // Self-registration always creates a CUSTOMER — role escalation is never
    // accepted from the client (PRD §43). Staff/admin are provisioned by an admin.
    const passwordHash = await hashPassword(String(password));
    const user = await userRepo.create({ email: normalizedEmail, name: name.trim(), passwordHash, role: 'CUSTOMER' });

    const profile: Customer = {
      id: `cust-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      phone: phone?.trim() || '',
      organization: organization?.trim() || undefined,
      totalOrders: 0,
      activeRentals: 0,
      totalSpent: 0,
      addresses: [],
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    await customerRepo.create(profile);

    // Issue an email-verification link. Failure to send must not break signup —
    // the user can resend from their account page.
    try {
      const { raw, hash } = createToken();
      await tokenRepo.create({
        userId: user.id,
        tokenHash: hash,
        type: 'EMAIL_VERIFY',
        expiresAt: new Date(Date.now() + TOKEN_TTL.EMAIL_VERIFY),
      });
      const link = `${siteUrl()}/auth/verify-email?token=${raw}`;
      const mail = verificationEmail(user.name, link);
      await sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
    } catch (mailErr) {
      console.error('[api/auth/register] verification email failed', mailErr);
    }

    await createSession({ sub: user.id, email: user.email, name: user.name, role: 'CUSTOMER', phone: profile.phone });

    return NextResponse.json(
      {
        user: { id: user.id, name: user.name, email: user.email, phone: profile.phone, role: 'CUSTOMER', emailVerified: false },
        profile,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/auth/register]', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
