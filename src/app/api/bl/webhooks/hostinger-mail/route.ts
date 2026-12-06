import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

interface HostingerPayload {
  id: string;
  event: string;
  data: {
    mailboxAddress: string;
    messageId: string;
    subject: string;
    from: string;
    to: string[];
    plainBody: string;
    plainHtml: string;
  };
}

function extractEmail(from: string): string | null {
  // Handles "Foo Bar <foo@example.com>" or bare "foo@example.com"
  const angled = from.match(/<([^>@\s]+@[^>@\s]+)>/);
  if (angled) return angled[1].toLowerCase();
  const bare = from.match(/([^\s<>,]+@[^\s<>,]+\.[^\s<>,]+)/);
  return bare ? bare[1].toLowerCase() : null;
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as HostingerPayload;

    if (body.event !== 'message.received') {
      return NextResponse.json({ ok: true });
    }

    const fromEmail = extractEmail(body.data?.from ?? '');
    if (!fromEmail) return NextResponse.json({ ok: true });

    // Deduplicate by Hostinger event ID
    const dup = await prisma.bLEmail.findFirst({ where: { resendId: body.id } });
    if (dup) return NextResponse.json({ ok: true, duplicate: true });

    // Find the prospect who sent this reply
    const prospect = await prisma.bLProspect.findFirst({
      where: { contactEmail: fromEmail },
    });

    if (!prospect) {
      console.log(`[hostinger-mail] No prospect for ${fromEmail} — ignoring`);
      return NextResponse.json({ ok: true });
    }

    // Save the reply as a BLEmail record for display in the CRM
    await prisma.bLEmail.create({
      data: {
        prospectId: prospect.id,
        subject: body.data.subject ?? '(no subject)',
        body: body.data.plainBody ?? '',
        type: 'reply',
        sentAt: new Date(),
        resendId: body.id, // Hostinger event ID — used for dedup
      },
    });

    // Only advance status if still in an "awaiting reply" stage
    if (['emailed', 'followed_up'].includes(prospect.status)) {
      await prisma.bLProspect.update({
        where: { id: prospect.id },
        data: { status: 'replied' },
      });
    }

    console.log(`[hostinger-mail] Reply from ${fromEmail} → ${prospect.domain} (${prospect.status})`);
    return NextResponse.json({ ok: true, matched: prospect.domain });
  } catch (err) {
    console.error('[hostinger-mail]', err);
    return NextResponse.json({ ok: true }); // always 200 so Hostinger doesn't retry
  }
}
