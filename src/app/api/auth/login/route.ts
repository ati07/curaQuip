import { NextResponse } from 'next/server';
import { userRepo, customerRepo } from '@/lib/repositories';
import { verifyPassword, createSession } from '@/lib/auth';
import type { Role } from '@/lib/jwt';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();
    if (!email?.trim() || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const user = await userRepo.findByEmail(String(email).trim().toLowerCase());
    // Same generic message whether the email is unknown or the password is wrong.
    // Also reject if the account has no password (OTP-only user).
    if (!user || !user.isActive || !user.passwordHash || !(await verifyPassword(String(password), user.passwordHash))) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const profile = user.role === 'CUSTOMER' ? await customerRepo.getByEmail(user.email ?? '') : null;
    const phone = profile?.phone ?? user.phone ?? '';

    await createSession({ sub: user.id, email: user.email ?? '', name: user.name, role: user.role as Role, phone });

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone,
        role: user.role,
        emailVerified: !!user.emailVerified,
      },
      profile,
    });
  } catch (err) {
    console.error('[api/auth/login]', err);
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 });
  }
}
