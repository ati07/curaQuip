import { NextResponse } from 'next/server';
import { tokenRepo, userRepo } from '@/lib/repositories';
import { hashToken } from '@/lib/tokens';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { token } = await req.json();
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Verification token is required.' }, { status: 400 });
    }

    const userId = await tokenRepo.consume(hashToken(token), 'EMAIL_VERIFY');
    if (!userId) {
      return NextResponse.json({ error: 'This verification link is invalid or has expired.' }, { status: 400 });
    }

    await userRepo.markEmailVerified(userId);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/auth/verify-email]', err);
    return NextResponse.json({ error: 'Verification failed.' }, { status: 500 });
  }
}
