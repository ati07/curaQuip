import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { customerRepo, userRepo } from '@/lib/repositories';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const [account, profile] = await Promise.all([
    userRepo.findById(session.sub),
    session.role === 'CUSTOMER'
      ? (session.email ? customerRepo.getByEmail(session.email) : customerRepo.getByPhone(session.phone ?? ''))
      : Promise.resolve(null),
  ]);

  // Session cookie is still valid but the account was deleted/deactivated.
  if (!account || !account.isActive) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      phone: session.phone ?? profile?.phone ?? '',
      role: session.role,
      emailVerified: !!account.emailVerified,
    },
    profile,
  });
}
