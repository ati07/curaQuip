import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { customerRepo } from '@/lib/repositories';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const profile = session.role === 'CUSTOMER' ? await customerRepo.getByEmail(session.email) : null;

  return NextResponse.json({
    user: {
      id: session.sub,
      name: session.name,
      email: session.email,
      phone: session.phone ?? profile?.phone ?? '',
      role: session.role,
    },
    profile,
  });
}
