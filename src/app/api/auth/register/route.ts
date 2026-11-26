import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { userRepo, customerRepo, tokenRepo } from '@/lib/repositories';
import { hashPassword, createSession } from '@/lib/auth';
import { createToken, TOKEN_TTL } from '@/lib/tokens';
import { sendEmail, verificationEmail, siteUrl } from '@/lib/email';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import type { Customer } from '@/types';

export const dynamic = 'force-dynamic';

function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
}

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`register:${clientIp(req)}`, 5, 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const { name, email, phone, password, organization } = await req.json();

    if (!name?.trim() || !phone?.trim()) {
      return NextResponse.json({ error: 'Name and phone number are required.' }, { status: 400 });
    }
    if (!password || String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const normPhone = normalisePhone(String(phone).trim());
    if (normPhone.length !== 10) {
      return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }

    // Require OTP to have been verified for this phone in the last 10 minutes.
    const verifiedOtp = await prisma.otpCode.findFirst({
      where: { phone: normPhone, verified: true, createdAt: { gt: new Date(Date.now() - 10 * 60_000) } },
      orderBy: { createdAt: 'desc' },
    });
    if (!verifiedOtp) {
      return NextResponse.json({ error: 'Phone not verified. Please complete OTP verification first.' }, { status: 400 });
    }

    // Check phone uniqueness.
    if (await userRepo.findByPhone(normPhone)) {
      return NextResponse.json({ error: 'An account with this phone number already exists.' }, { status: 409 });
    }

    // Check email uniqueness only when an email is supplied.
    const normalizedEmail = email?.trim() ? String(email).trim().toLowerCase() : null;
    if (normalizedEmail && (await userRepo.findByEmail(normalizedEmail))) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await hashPassword(String(password));
    const user = await userRepo.create({
      email: normalizedEmail ?? undefined,
      phone: normPhone,
      name: name.trim(),
      passwordHash,
      role: 'CUSTOMER',
    });

    // Mark phone as verified immediately since OTP was just confirmed.
    await prisma.user.update({ where: { id: user.id }, data: { phoneVerified: new Date() } });

    // Clean up used OTP.
    await prisma.otpCode.deleteMany({ where: { phone: normPhone } });

    const profile: Customer = {
      id: `cust-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail ?? '',
      phone: normPhone,
      organization: organization?.trim() || undefined,
      totalOrders: 0,
      activeRentals: 0,
      totalSpent: 0,
      addresses: [],
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    await customerRepo.create(profile);

    // Send email verification only when an email was provided. Never block signup.
    if (normalizedEmail) {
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
        await sendEmail({ to: normalizedEmail, subject: mail.subject, html: mail.html, text: mail.text });
      } catch (mailErr) {
        console.error('[api/auth/register] verification email failed', mailErr);
      }
    }

    await createSession({
      sub: user.id,
      email: normalizedEmail ?? '',
      name: user.name,
      role: 'CUSTOMER',
      phone: normPhone,
    });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: normalizedEmail ?? '',
          phone: normPhone,
          role: 'CUSTOMER',
          emailVerified: false,
        },
        profile,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[api/auth/register]', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
