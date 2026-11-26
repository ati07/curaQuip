import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { tokenRepo, userRepo } from '@/lib/repositories';
import { createToken, TOKEN_TTL } from '@/lib/tokens';
import { sendEmail, verificationEmail, siteUrl } from '@/lib/email';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Throttle resends per account.
    const limit = rateLimit(`resend-verify:${session.sub}`, 3, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Please wait a few minutes before requesting another email.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const user = await userRepo.findById(session.sub);
    if (!user || !user.isActive) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (user.emailVerified) {
      return NextResponse.json({ success: true, alreadyVerified: true });
    }
    if (!user.email) {
      return NextResponse.json({ error: 'No email address on this account.' }, { status: 400 });
    }

    // Invalidate any previous verification links, then issue a fresh one.
    await tokenRepo.deleteForUser(user.id, 'EMAIL_VERIFY');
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

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/auth/resend-verification]', err);
    return NextResponse.json({ error: 'Could not send the verification email.' }, { status: 500 });
  }
}
