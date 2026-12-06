import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json() as { type?: string; data?: { email_id?: string } };

    if (body.type === 'email.opened' && body.data?.email_id) {
      await prisma.bLEmail.updateMany({
        where: { resendId: body.data.email_id, openedAt: null },
        data: { openedAt: new Date() },
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: true }); // always 200 to Resend
  }
}
