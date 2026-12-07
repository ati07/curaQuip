import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const RESEND_ENDPOINT = 'https://api.resend.com/emails';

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

async function sendEmail(to: string, subject: string, body: string): Promise<string | null> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return 'dev-skip';
  const html = `<pre style="font-family:Georgia,serif;font-size:14px;line-height:1.8;white-space:pre-wrap;max-width:680px;">${body}</pre>`;
  const res = await fetch(RESEND_ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: outreachFrom(), to, subject, html, text: body }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text().catch(() => '')}`);
  const data = await res.json() as { id?: string };
  return data.id ?? null;
}

function cleanBody(raw: string): string {
  return raw.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
}

// ── 1. Intent detection ───────────────────────────────────────────────────
type Intent = 'positive' | 'negative' | 'neutral';

async function detectIntent(reply: string): Promise<Intent> {
  const prompt = `Classify the intent of this email reply from a potential guest post partner.

REPLY:
"${reply.slice(0, 500)}"

Classify as ONE of:
- positive: they agreed, expressed interest, asked for the article, said yes/sure/sounds good/send it over
- negative: they declined, said no, not interested, too busy, not accepting guest posts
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

// ── 2a. Smart article lookup — adapt an existing published post ───────────
async function findAndAdaptArticle(params: {
  domain: string;
  keyword: string;
  posts: Array<{ title: string; content: string; excerpt: string; tags: string[] }>;
}): Promise<{ articleTitle: string; articleBody: string } | null> {
  const { domain, keyword, posts } = params;
  if (!posts.length) return null;

  const summaries = posts
    .slice(0, 15)
    .map((p, i) => `${i + 1}. "${p.title}" — tags: ${p.tags.join(', ')}`)
    .join('\n');

  const pickPrompt = `We are doing guest post outreach to ${domain} for the keyword "${keyword}".
Which of these existing Zimedcare blog posts is MOST relevant to repurpose as a guest post for them?
Reply with just the number (1–${Math.min(15, posts.length)}) or "none" if none are relevant.

${summaries}`;

  let chosenIndex: number | null = null;
  try {
    const pick = await generateText(pickPrompt, 'gemini');
    const num = parseInt(pick.trim(), 10);
    if (!isNaN(num) && num >= 1 && num <= posts.length) chosenIndex = num - 1;
  } catch { return null; }

  if (chosenIndex === null) return null;

  const chosen = posts[chosenIndex];
  const adaptPrompt = `Adapt this Zimedcare blog post as a guest post for ${domain}.

ORIGINAL TITLE: ${chosen.title}
ORIGINAL CONTENT:
${chosen.content.slice(0, 2000)}

ADAPTATION REQUIREMENTS:
- Rewrite for the audience of ${domain} — keep the substance but adjust tone and examples
- Length: 750–950 words
- Keep one natural link to zimedcare.com mid-article
- End with this author bio (do not modify):

---
*About the author: Atiur Rahman is a home healthcare specialist at [Zimedcare](https://www.zimedcare.com), Mumbai's leading provider of oxygen concentrators and CPAP/BiPAP equipment. He writes about respiratory health and home-based care in India.*
---

OUTPUT: Valid JSON only:
{"articleTitle":"<title>","articleBody":"<full article — use \\n for line breaks, ## for headings>"}`;

  try {
    const raw = await generateText(adaptPrompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as { articleTitle: string; articleBody: string };
    if (!parsed.articleTitle || !parsed.articleBody) return null;
    return {
      articleTitle: parsed.articleTitle.trim(),
      articleBody: cleanBody(parsed.articleBody),
    };
  } catch {
    return null;
  }
}

// ── 2b. Fresh article generation ─────────────────────────────────────────
async function generateArticle(params: {
  domain: string;
  title: string | null;
  keyword: string;
}): Promise<{ articleTitle: string; articleBody: string } | null> {
  const { domain, title, keyword } = params;

  const prompt = `Write a high-quality guest post article for ${domain} (${title ?? domain}).

ABOUT THE AUTHOR: Atiur Rahman, home healthcare specialist at Zimedcare — Mumbai's leading provider of oxygen concentrators, CPAP/BiPAP machines, and home healthcare equipment (www.zimedcare.com).

TARGET KEYWORD: ${keyword}

ARTICLE REQUIREMENTS:
- Length: 750–950 words
- Well-structured with clear sections (use ## for section headings)
- Written for the audience of ${domain} — practical, informative, not promotional
- Naturally include zimedcare.com as a link in ONE relevant sentence mid-article (e.g. "providers like [Zimedcare](https://www.zimedcare.com) in Mumbai")
- Anchor text must be natural — use "Zimedcare", "home oxygen specialists", or "oxygen concentrator providers in India"
- End with this author bio (do not modify):

---
*About the author: Atiur Rahman is a home healthcare specialist at [Zimedcare](https://www.zimedcare.com), Mumbai's leading provider of oxygen concentrators and CPAP/BiPAP equipment. He writes about respiratory health and home-based care in India.*
---

OUTPUT: Valid JSON only, no extra text:
{"articleTitle":"<title>","articleBody":"<full article — use \\n for line breaks, ## for headings>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as { articleTitle: string; articleBody: string };
    if (!parsed.articleTitle || !parsed.articleBody) return null;
    return {
      articleTitle: parsed.articleTitle.trim(),
      articleBody: cleanBody(parsed.articleBody),
    };
  } catch {
    return null;
  }
}

// ── 3. AI article review ──────────────────────────────────────────────────
async function reviewArticle(articleBody: string, domain: string): Promise<{ approved: boolean; feedback: string }> {
  const wordCount = articleBody.split(/\s+/).length;

  const prompt = `Review this guest post article written for ${domain}.

ARTICLE:
${articleBody.slice(0, 2000)}

CHECK ALL of the following:
1. Does it contain a link to zimedcare.com or www.zimedcare.com? (required)
2. Is it at least 600 words? (current: ~${wordCount} words)
3. Is the tone informative and not overly self-promotional?
4. Does it have clear structure with headings?
5. Is the author bio present at the end?

Reply with JSON only:
{"approved": true/false, "feedback": "<one sentence — what passed or what needs fixing>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return { approved: true, feedback: 'Review skipped' };
    const parsed = JSON.parse(jsonMatch[0]) as { approved: boolean; feedback: string };
    return { approved: Boolean(parsed.approved), feedback: parsed.feedback ?? '' };
  } catch {
    return { approved: true, feedback: 'Review error — sending anyway' };
  }
}

// ── 4. Conversational reply (for neutral/negative) ────────────────────────
async function generateConversationalReply(params: {
  domain: string;
  originalSubject: string;
  originalBody: string;
  theirReply: string;
  intent: Intent;
}): Promise<{ subject: string; body: string } | null> {
  const { domain, originalSubject, originalBody, theirReply, intent } = params;

  const intentInstruction = intent === 'negative'
    ? 'They have declined. Reply warmly, thank them for their time, and leave the door open for the future. Keep it to 2-3 lines.'
    : `They need more information or have a question. Address their query naturally. Remind them this is free and you can offer a reciprocal link to their content from Zimedcare's blog.`;

  const prompt = `You are Atiur from Zimedcare, replying to a response from ${domain}.

YOUR ORIGINAL EMAIL:
Subject: ${originalSubject}
${originalBody.slice(0, 400)}

THEIR REPLY:
${theirReply}

INTENT: ${intent}
INSTRUCTION: ${intentInstruction}

BUSINESS CONTEXT:
- Guest posting is 100% FREE — no charge either way
- You can offer a reciprocal link: Zimedcare will link to one of their articles in a Zimedcare blog post
- Sign off as: Atiur / Zimedcare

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

// ── 5. Dealer reply handler ───────────────────────────────────────────────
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
    ? `They are interested in the partnership. Confirm the arrangement clearly: when their customers need a repair or service for ${productCategory} equipment and can't do it in-house, they refer them to Zimedcare — we handle the service and pay them a referral fee for each completed job. Suggest connecting on WhatsApp or a quick call to finalise details. Keep it warm and professional. 3-4 lines.`
    : intent === 'negative'
      ? 'They have declined or are not interested. Thank them briefly for their time, acknowledge their situation, and leave the door open — circumstances can change. 2-3 lines max.'
      : `They have a question or need clarification. Address it directly. Key facts: the referral partnership is free to join, there is no exclusivity, they simply refer customers who need a repair service to Zimedcare, and Zimedcare pays them per completed referral. 3-4 lines.`;

  const prompt = `You are Atiur from Zimedcare, replying to a dealer (${businessName}) who responded to your partnership pitch.

YOUR ORIGINAL EMAIL:
Subject: ${originalSubject}
${originalBody.slice(0, 400)}

THEIR REPLY:
${theirReply}

INTENT: ${intent}
INSTRUCTION: ${intentInstruction}

BUSINESS CONTEXT:
- Zimedcare is a home healthcare service company in Mumbai
- You are pitching a repair referral partnership: when this dealer's customers need a repair for ${productCategory} equipment, the dealer refers them to Zimedcare — Zimedcare services the equipment and pays the dealer a referral fee
- This is NOT a guest post or content deal — it is a service referral arrangement
- Sign off as: Atiur / Zimedcare (www.zimedcare.com)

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

async function handleDealerReply(
  fromEmail: string,
  theirReply: string,
  subject: string,
  hostingerId: string,
): Promise<{ matched: string; intent: string } | null> {
  const dealerProspect = await prisma.dealerProspect.findFirst({
    where: { contactEmail: fromEmail },
    include: {
      campaign: true,
      emails: { where: { type: 'outreach' }, orderBy: { createdAt: 'asc' }, take: 1 },
    },
  });

  if (!dealerProspect) return null;

  await prisma.dealerEmail.create({
    data: {
      prospectId: dealerProspect.id,
      subject: subject ?? '(no subject)',
      body: theirReply,
      type: 'reply',
      sentAt: new Date(),
      resendId: hostingerId,
    },
  });

  if (['emailed', 'followed_up'].includes(dealerProspect.status)) {
    await prisma.dealerProspect.update({ where: { id: dealerProspect.id }, data: { status: 'replied' } });
  }

  if (!theirReply || !dealerProspect.emails[0]) {
    return { matched: dealerProspect.businessName, intent: 'saved' };
  }

  const intent = await detectIntent(theirReply);
  console.log(`[hostinger-mail][dealer] ${dealerProspect.businessName} → intent: ${intent}`);

  const originalEmail = dealerProspect.emails[0];
  const reply = await generateDealerReply({
    businessName: dealerProspect.businessName,
    originalSubject: originalEmail.subject,
    originalBody: originalEmail.body,
    theirReply,
    intent,
    productCategory: dealerProspect.campaign.productCategory,
  });

  if (reply) {
    try {
      const resendId = await sendEmail(fromEmail, reply.subject, reply.body);
      await prisma.dealerEmail.create({
        data: {
          prospectId: dealerProspect.id,
          subject: reply.subject,
          body: reply.body,
          type: 'reply_sent',
          sentAt: new Date(),
          resendId,
        },
      });
      console.log(`[hostinger-mail][dealer] ${intent} reply sent to ${fromEmail}`);
    } catch (sendErr) {
      console.error(`[hostinger-mail][dealer] Reply send failed:`, sendErr);
    }
  }

  return { matched: dealerProspect.businessName, intent };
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

// ── Main handler ──────────────────────────────────────────────────────────
export async function POST(req: Request) {
  try {
    const rawBody = await req.text();

    const body = JSON.parse(rawBody) as HostingerPayload;
    if (body.event !== 'message.received') return NextResponse.json({ ok: true });

    const fromEmail = extractEmail(body.data?.from ?? '');
    if (!fromEmail) return NextResponse.json({ ok: true });

    // Deduplicate across both BL and Dealer tables
    const [blDup, dealerDup] = await Promise.all([
      prisma.bLEmail.findFirst({ where: { resendId: body.id } }),
      prisma.dealerEmail.findFirst({ where: { resendId: body.id } }),
    ]);
    if (blDup || dealerDup) return NextResponse.json({ ok: true, duplicate: true });

    // Find matching prospect + original outreach email
    const prospect = await prisma.bLProspect.findFirst({
      where: { contactEmail: fromEmail },
      include: {
        campaign: true,
        emails: { where: { type: 'outreach' }, orderBy: { createdAt: 'asc' }, take: 1 },
      },
    });

    // No BL match — try dealer
    if (!prospect) {
      const theirReply = (body.data.plainBody ?? '').trim();
      const dealerResult = await handleDealerReply(fromEmail, theirReply, body.data.subject, body.id);
      if (!dealerResult) console.log(`[hostinger-mail] No BL or dealer prospect for ${fromEmail}`);
      return NextResponse.json({ ok: true, ...(dealerResult ?? {}) });
    }

    const theirReply = (body.data.plainBody ?? '').trim();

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

    if (['emailed', 'followed_up'].includes(prospect.status)) {
      await prisma.bLProspect.update({ where: { id: prospect.id }, data: { status: 'replied' } });
    }

    if (!theirReply || !prospect.emails[0]) {
      return NextResponse.json({ ok: true, matched: prospect.domain });
    }

    const originalEmail = prospect.emails[0];

    // ── Detect intent ──────────────────────────────────────────────────
    const intent = await detectIntent(theirReply);
    console.log(`[hostinger-mail] ${prospect.domain} → intent: ${intent}`);

    if (intent === 'positive') {
      // ── Positive: smart lookup → adapt or generate → review → send ─
      let article: { articleTitle: string; articleBody: string } | null = null;

      // Try to adapt an existing published blog post first
      try {
        const publishedPosts = await prisma.blogPost.findMany({
          where: { status: 'published', isMockData: false },
          select: { data: true },
          orderBy: { publishedAt: 'desc' },
          take: 20,
        });
        const posts = publishedPosts.map((r) => {
          const d = r.data as Record<string, unknown>;
          return {
            title: String(d.title ?? ''),
            content: String(d.content ?? ''),
            excerpt: String(d.excerpt ?? ''),
            tags: Array.isArray(d.tags) ? (d.tags as string[]) : [],
          };
        });
        article = await findAndAdaptArticle({
          domain: prospect.domain,
          keyword: prospect.campaign.keyword,
          posts,
        });
        if (article) console.log(`[hostinger-mail] Using adapted existing post for ${prospect.domain}`);
      } catch (lookupErr) {
        console.warn('[hostinger-mail] Smart lookup failed, falling back to fresh generation:', lookupErr);
      }

      // Fall back to fresh generation if no suitable existing post
      if (!article) {
        article = await generateArticle({
          domain: prospect.domain,
          title: prospect.title,
          keyword: prospect.campaign.keyword,
        });
      }

      if (article) {
        const review = await reviewArticle(article.articleBody, prospect.domain);
        console.log(`[hostinger-mail] Article review: ${review.approved ? 'APPROVED' : 'REJECTED'} — ${review.feedback}`);

        // Send even if review flagged issues — log it but don't block
        const emailBody = `Hi,\n\nThank you for being open to this — here is the article draft:\n\n${'─'.repeat(60)}\n\n${article.articleTitle}\n\n${article.articleBody}\n\n${'─'.repeat(60)}\n\nFeel free to edit for style, length, or tone — this is just a starting point. If you would like a different angle, topic, or format, happy to adjust.\n\nLooking forward to seeing it published!\n\nBest,\nAtiur / Zimedcare\nwww.zimedcare.com`;

        const subject = `Re: ${originalEmail.subject} — Article Draft`;

        try {
          const resendId = await sendEmail(fromEmail, subject, emailBody);
          await prisma.bLEmail.create({
            data: {
              prospectId: prospect.id,
              subject,
              body: emailBody,
              type: 'article_sent',
              sentAt: new Date(),
              resendId,
            },
          });
          await prisma.bLProspect.update({
            where: { id: prospect.id },
            data: { status: 'article_sent' },
          });
          console.log(`[hostinger-mail] Article sent to ${fromEmail} — review: ${review.feedback}`);
        } catch (sendErr) {
          console.error(`[hostinger-mail] Article send failed:`, sendErr);
        }
      } else {
        console.error(`[hostinger-mail] Article generation failed for ${prospect.domain}`);
      }
    } else {
      // ── Neutral or negative: conversational reply ──────────────────
      const reply = await generateConversationalReply({
        domain: prospect.domain,
        originalSubject: originalEmail.subject,
        originalBody: originalEmail.body,
        theirReply,
        intent,
      });

      if (reply) {
        try {
          const resendId = await sendEmail(fromEmail, reply.subject, reply.body);
          await prisma.bLEmail.create({
            data: {
              prospectId: prospect.id,
              subject: reply.subject,
              body: reply.body,
              type: 'reply_sent',
              sentAt: new Date(),
              resendId,
            },
          });
          console.log(`[hostinger-mail] ${intent} reply sent to ${fromEmail}`);
        } catch (sendErr) {
          console.error(`[hostinger-mail] Reply send failed:`, sendErr);
        }
      }
    }

    return NextResponse.json({ ok: true, matched: prospect.domain, intent });
  } catch (err) {
    console.error('[hostinger-mail]', err);
    return NextResponse.json({ ok: true });
  }
}
