import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// 1×1 transparent PNG
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

export async function GET(_req: Request, { params }: { params: Promise<{ emailId: string }> }) {
  const { emailId: rawId } = await params;
  // Strip .png extension — the pixel URL is built as /track/{id}.png
  const emailId = rawId.replace(/\.png$/i, '');

  // Fire-and-forget — don't block the pixel response
  prisma.bLEmail.update({
    where: { id: emailId },
    data: { openedAt: new Date() },
  }).catch(() => { /* already opened or invalid id — ignore */ });

  return new NextResponse(PIXEL, {
    status: 200,
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'Pragma': 'no-cache',
    },
  });
}
