import { NextResponse } from 'next/server';
import { tokenRepo, userRepo } from '@/lib/repositories';
import { hashToken } from '@/lib/tokens';
import { hashPassword, destroySession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { token, password } = await req.json();
    if (!token || typeof token !== 'string') {
      return NextResponse.json({ error: 'Reset token is required.' }, { status: 400 });
    }
    if (!password || String(password).length < 8) {
      return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 });
    }

    const userId = await tokenRepo.consume(hashToken(token), 'PASSWORD_RESET');
    if (!userId) {
      return NextResponse.json({ error: 'This reset link is invalid or has expired.' }, { status: 400 });
    }

    const passwordHash = await hashPassword(String(password));
    await userRepo.updatePassword(userId, passwordHash);

    // Drop any session on this device so the user re-authenticates with the new
    // password. (Other devices keep their JWT until it expires — acceptable for
    // this phase; a token-version column would allow global revocation.)
    await destroySession();

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[api/auth/reset-password]', err);
    return NextResponse.json({ error: 'Password reset failed.' }, { status: 500 });
  }
}
