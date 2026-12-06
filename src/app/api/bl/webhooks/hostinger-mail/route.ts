import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

// ── Signature verification ────────────────────────────────────────────────
function verifySignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.HOSTINGER_WEBHOOK_SECRET;
  if (!secret) return true; // skip in dev
  if (!signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  try {
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────
function extractEmail(from: string): string | null {
  const angled = from.match(/<([^>@\s]+@[^>@\s]+)>/);
  if (angled) return angled[1].toLowerCase();
  const bare = from.match(/([^\s<>,]+@[^\s<>,]+\.[^\s<>,]+)/);
  return bare ? bare[1].toLowerCase() : null;
}

function outreachFrom(): string {
  const name = process.env.OUTREACH_FROM_NAME || 'Zimedcare';
  const email = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
  return `${name} <${email}>`;
}

// ── AI reply generator ────────────────────────────────────────────────────
async function generateReply(params: {
  domain: string;
  originalSubject: string;
  originalBody: string;
  theirReply: string;
}): Promise<{ subject: string; body: string } | null> {
  const { domain, originalSubject, originalBody, theirReply } = params;

  const prompt = `You are Atiur from Zimedcare, replying to a response from a potential backlink/guest-post partner.

ABOUT ZIMEDCARE:
Zimedcare is a medical equipment provider in Mumbai, India, specialising in oxygen concentrators, CPAP/BiPAP machines, and home healthcare equipment. Website: www.zimedcare.com

THE SITE YOU CONTACTED: ${domain}

YOUR ORIGINAL EMAIL:
Subject: ${originalSubject}
${originalBody}

THEIR REPLY:
${theirReply}

BUSINESS RULES — weave these in naturally when relevant:
- Guest posting is 100% FREE — no charge to them, no charge from them. It is a pure content exchange.
- You can offer a RECIPROCAL LINK — Zimedcare will feature or link to one of their articles/blog posts in a future Zimedcare post. Mention this if it adds value or if they seem hesitant.
- If they ask about budget or payment: clarify this is a free exchange — their content expertise, our platform and audience.
- If they declined clearly: reply warmly, thank them, and leave the door open for the future. Keep it to 2-3 lines.

INSTRUCTIONS:
- Write a short, genuine, conversational reply (60–120 words max)
- Match their energy — if they are warm, be warm; if brief, be brief
- Do NOT re-pitch the whole idea — they have already read it
- Do NOT use hollow filler phrases
- Do NOT mention AI or that this was generated
- Sign off as: Atiur / Zimedcare
- Output ONLY valid JSON with no extra text:
{"subject":"Re: ${originalSubject}","body":"<reply body — use \\n for line breaks>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
    if (!parsed.subject || !parsed.body) return null;
    parsed.body = parsed.body.replace(/&#10;/g, '\n').replace(/&#13;/g, '');
    return parsed;
  } catch {
    return null;
  }
}

// ── Send reply via Resend ─────────────────────────────────────────────────
async function sendReply(params: {
  to: string;
  subject: string;
  body: string;
}): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return 'dev-skip';

  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.7;white-space:pre-wrap;max-width:600px;">${params.body}</pre>`;

  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: outreachFrom(),
      to: params.to,
      subject: params.subject,
      html,
      text: params.body,
    }),
  });

  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

// ── Payload type ──────────────────────────────────────────────────────────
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

// ── Handler ───────────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get('x-signature') ?? req.headers.get('x-webhook-signature');
    if (!verifySignature(rawBody, sig)) {
      console.warn('[hostinger-mail] Invalid signature — rejected');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const body = JSON.parse(rawBody) as HostingerPayload;
    if (body.event !== 'message.received') return NextResponse.json({ ok: true });

    const fromEmail = extractEmail(body.data?.from ?? '');
    if (!fromEmail) return NextResponse.json({ ok: true });

    // Deduplicate
    const dup = await prisma.bLEmail.findFirst({ where: { resendId: body.id } });
    if (dup) return NextResponse.json({ ok: true, duplicate: true });

    // Find matching prospect
    const prospect = await prisma.bLProspect.findFirst({
      where: { contactEmail: fromEmail },
      include: {
        emails: {
          where: { type: 'outreach' },
          orderBy: { createdAt: 'asc' },
          take: 1,
        },
      },
    });

    if (!prospect) {
      console.log(`[hostinger-mail] No prospect for ${fromEmail} — ignoring`);
      return NextResponse.json({ ok: true });
    }

    const theirReply = body.data.plainBody ?? '';

    // Save incoming reply
    await prisma.bLEmail.create({
      data: {
        prospectId: prospect.id,
        subject: body.data.subject ?? '(no subject)',
        body: theirReply,
        type: 'reply',
        sentAt: new Date(),
        resendId: body.id,
      },
    });

    // Advance status
    if (['emailed', 'followed_up'].includes(prospect.status)) {
      await prisma.bLProspect.update({
        where: { id: prospect.id },
        data: { status: 'replied' },
      });
    }

    // ── AI auto-reply ──────────────────────────────────────────────────
    const originalEmail = prospect.emails[0];
    if (originalEmail && theirReply.trim()) {
      const aiReply = await generateReply({
        domain: prospect.domain,
        originalSubject: originalEmail.subject,
        originalBody: originalEmail.body,
        theirReply,
      });

      if (aiReply) {
        try {
          const resendId = await sendReply({
            to: fromEmail,
            subject: aiReply.subject,
            body: aiReply.body,
          });

          await prisma.bLEmail.create({
            data: {
              prospectId: prospect.id,
              subject: aiReply.subject,
              body: aiReply.body,
              type: 'reply_sent',
              sentAt: new Date(),
              resendId,
            },
          });

          console.log(`[hostinger-mail] AI reply sent to ${fromEmail} (${prospect.domain})`);
        } catch (sendErr) {
          console.error(`[hostinger-mail] AI reply send failed for ${fromEmail}:`, sendErr);
        }
      }
    }

    return NextResponse.json({ ok: true, matched: prospect.domain });
  } catch (err) {
    console.error('[hostinger-mail]', err);
    return NextResponse.json({ ok: true }); // always 200
  }
}
