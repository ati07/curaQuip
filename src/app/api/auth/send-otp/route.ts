import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendOtp } from '@/lib/sms';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/** Normalise phone: strip non-digits, strip leading country code 91. */
function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits;
}

export async function POST(req: Request) {
  try {
    const { phone } = await req.json();
    if (!phone?.trim()) {
      return NextResponse.json({ error: 'Phone number is required.' }, { status: 400 });
    }

    const normPhone = normalisePhone(String(phone).trim());
    if (normPhone.length !== 10) {
      return NextResponse.json({ error: 'Enter a valid 10-digit Indian mobile number.' }, { status: 400 });
    }

    // Rate limit: 3 OTP requests per phone per 10 minutes.
    const ipLimit = rateLimit(`send-otp:ip:${clientIp(req)}`, 10, 10 * 60_000);
    const phoneLimit = rateLimit(`send-otp:phone:${normPhone}`, 3, 10 * 60_000);
    if (!ipLimit.allowed || !phoneLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many OTP requests. Please wait a few minutes before trying again.' },
        { status: 429 }
      );
    }

    // Delete previous unverified OTPs for this phone.
    await prisma.otpCode.deleteMany({ where: { phone: normPhone, verified: false } });

    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60_000); // 5 minutes

    await prisma.otpCode.create({
      data: { phone: normPhone, code: otp, expiresAt },
    });

    await sendOtp(normPhone, otp);

    return NextResponse.json({ sent: true });
  } catch (err) {
    console.error('[api/auth/send-otp]', err);
    return NextResponse.json({ error: 'Failed to send OTP. Please try again.' }, { status: 500 });
  }
}
