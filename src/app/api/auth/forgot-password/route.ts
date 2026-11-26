import { NextResponse } from 'next/server';
import { userRepo, tokenRepo } from '@/lib/repositories';
import { createToken, TOKEN_TTL } from '@/lib/tokens';
import { sendEmail, passwordResetEmail, siteUrl } from '@/lib/email';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

// Always responds 200 with the same body regardless of whether the email exists,
// so this endpoint can't be used to enumerate registered accounts.
const GENERIC_OK = { success: true } as const;

export async function POST(req: Request) {
  try {
    const limit = rateLimit(`forgot:${clientIp(req)}`, 5, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again shortly.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const { email } = await req.json();
    if (!email?.trim()) {
      return NextResponse.json({ error: 'Email is required.' }, { status: 400 });
    }

    const user = await userRepo.findByEmail(String(email).trim().toLowerCase());
    if (user && user.isActive) {
      await tokenRepo.deleteForUser(user.id, 'PASSWORD_RESET');
      const { raw, hash } = createToken();
      await tokenRepo.create({
        userId: user.id,
        tokenHash: hash,
        type: 'PASSWORD_RESET',
        expiresAt: new Date(Date.now() + TOKEN_TTL.PASSWORD_RESET),
      });
      const link = `${siteUrl()}/auth/reset-password?token=${raw}`;
      const mail = passwordResetEmail(user.name, link);
      try {
        if (user.email) await sendEmail({ to: user.email, subject: mail.subject, html: mail.html, text: mail.text });
      } catch (mailErr) {
        console.error('[api/auth/forgot-password] email failed', mailErr);
      }
    }

    return NextResponse.json(GENERIC_OK);
  } catch (err) {
    console.error('[api/auth/forgot-password]', err);
    // Still return the generic OK shape — never reveal internal state here.
    return NextResponse.json(GENERIC_OK);
  }
}
