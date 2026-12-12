import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { generateText } from '@/lib/gbp-ai';
import { sendOutreachReply } from '@/lib/smtp-outreach';
import { WORKSHOP_LOCATIONS } from '@/lib/company';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function extractEmail(from: string): string | null {
  const angled = from.match(/<([^>@\s]+@[^>@\s]+)>/);
  if (angled) return angled[1].toLowerCase();
  const bare = from.match(/([^\s<>,]+@[^\s<>,]+\.[^\s<>,]+)/);
  return bare ? bare[1].toLowerCase() : null;
}

function cleanBody(raw: string): string {
  return raw.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
}

type Intent = 'positive' | 'negative' | 'neutral';

async function detectIntent(reply: string): Promise<Intent> {
  const prompt = `Classify the intent of this email reply from a potential dealer partner.

REPLY:
"${reply.slice(0, 500)}"

Classify as ONE of:
- positive: they agreed, expressed interest, said yes/sure/sounds good/let's discuss/we can try
- negative: they declined, said no, not interested, too busy, don't do referrals
- neutral: they asked a question, need more info, haven't decided, or said something unclear

Reply with ONLY one word: positive, negative, or neutral`;

  try {
    const result = await generateText(prompt, 'gemini');
    const word = result.trim().toLowerCase().split(/\s+/)[0];
    if (word === 'positive' || word === 'negative' || word === 'neutral') return word;
    return 'neutral';
  } catch {
    return 'neutral';
  }
}

async function generateDealerReply(params: {
  businessName: string;
  originalSubject: string;
  originalBody: string;
  theirReply: string;
  intent: Intent;
  productCategory: string;
}): Promise<{ subject: string; body: string } | null> {
  const { businessName, originalSubject, originalBody, theirReply, intent, productCategory } = params;

  const intentInstruction = intent === 'positive'
    ? `They are interested in the partnership. Confirm the arrangement clearly: when their customers need a repair or service for ${productCategory} equipment and can't do it in-house, they refer them to Zimedcare — we handle the service and pay them a referral fee for each completed job. Suggest connecting on WhatsApp or a quick call to finalise the details. Keep it warm and professional. 3-4 lines.`
    : intent === 'negative'
      ? 'They have declined or are not interested. Thank them briefly for their time, acknowledge their situation, and leave the door open — circumstances can change. 2-3 lines max.'
      : `They have a question or need clarification. Address it directly. Key facts: the referral partnership is free to join, there is no exclusivity, they simply refer customers who need a repair service to Zimedcare, and Zimedcare pays them per completed referral. 3-4 lines.`;

  const prompt = `You are Ibrahim from Zimedcare, replying to a dealer (${businessName}) who responded to your partnership pitch.

YOUR ORIGINAL EMAIL:
Subject: ${originalSubject}
${originalBody.slice(0, 400)}

THEIR REPLY:
${theirReply}

INTENT: ${intent}
INSTRUCTION: ${intentInstruction}

BUSINESS CONTEXT:
- Zimedcare is a home healthcare service company in Mumbai
- You pitched a repair referral partnership: when this dealer's customers need a repair for ${productCategory} equipment and they can't handle it in-house, they refer those customers to Zimedcare — Zimedcare services the equipment and pays the dealer a referral fee per completed job
- This is a service referral arrangement — not a guest post, ad, or sponsorship
- Workshop locations (use the most relevant one if they ask for an address):
${WORKSHOP_LOCATIONS.map((l) => `  * ${l.city} (${l.badge}): ${l.address}`).join('\n')}
- Sign off as: Ibrahim / Zimedcare\n+91 7977336546\nwww.zimedcare.com

Output ONLY valid JSON:
{"subject":"Re: ${originalSubject}","body":"<reply — use \\n for line breaks>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
    if (!parsed.subject || !parsed.body) return null;
    parsed.body = cleanBody(parsed.body);
    return parsed;
  } catch {
    return null;
  }
}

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
  };
}

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const body = JSON.parse(rawBody) as HostingerPayload;

    if (body.event !== 'message.received') return NextResponse.json({ ok: true });

    const fromEmail = extractEmail(body.data?.from ?? '');
    if (!fromEmail) return NextResponse.json({ ok: true });

    // Deduplicate
    const dup = await prisma.dealerEmail.findFirst({ where: { resendId: body.id } });
    if (dup) return NextResponse.json({ ok: true, duplicate: true });

    // Find matching dealer prospect — exact OR contains (handles semicolon-separated stored emails)
    const prospect = await prisma.dealerProspect.findFirst({
      where: { OR: [{ contactEmail: fromEmail }, { contactEmail: { contains: fromEmail } }] },
      include: {
        campaign: true,
        emails: { where: { type: 'outreach' }, orderBy: { createdAt: 'asc' }, take: 1 },
      },
    });

    if (!prospect) {
      console.log(`[dealer-webhook] No dealer prospect for ${fromEmail}`);
      return NextResponse.json({ ok: true });
    }

    const theirReply = (body.data.plainBody ?? '').trim();

    // Save incoming reply
    await prisma.dealerEmail.create({
      data: {
        prospectId: prospect.id,
        subject: body.data.subject ?? '(no subject)',
        body: theirReply,
        type: 'reply',
        sentAt: new Date(),
        resendId: body.id,
      },
    });

    // Never auto-reply to declined prospects — record the email but stop here.
    if (prospect.status === 'declined') {
      console.log(`[dealer-webhook] ${prospect.businessName} is declined — reply recorded, AI suppressed`);
      return NextResponse.json({ ok: true, matched: prospect.businessName, skipped: 'declined' });
    }

    if (!['replied', 'partner'].includes(prospect.status)) {
      await prisma.dealerProspect.update({ where: { id: prospect.id }, data: { status: 'replied' } });
    }

    if (!theirReply || !prospect.emails[0]) {
      return NextResponse.json({ ok: true, matched: prospect.businessName });
    }

    const originalEmail = prospect.emails[0];

    const intent = await detectIntent(theirReply);
    console.log(`[dealer-webhook] ${prospect.businessName} → intent: ${intent}`);

    const reply = await generateDealerReply({
      businessName: prospect.businessName,
      originalSubject: originalEmail.subject,
      originalBody: originalEmail.body,
      theirReply,
      intent,
      productCategory: prospect.campaign.productCategory,
    });

    if (reply) {
      try {
        const resendId = await sendOutreachReply(fromEmail, reply.subject, reply.body);
        await prisma.dealerEmail.create({
          data: {
            prospectId: prospect.id,
            subject: reply.subject,
            body: reply.body,
            type: 'reply_sent',
            sentAt: new Date(),
            resendId,
          },
        });
        console.log(`[dealer-webhook] ${intent} reply sent to ${fromEmail}`);
      } catch (sendErr) {
        console.error('[dealer-webhook] Reply send failed:', sendErr);
      }
    }

    return NextResponse.json({ ok: true, matched: prospect.businessName, intent });
  } catch (err) {
    console.error('[dealer-webhook]', err);
    return NextResponse.json({ ok: true });
  }
}
