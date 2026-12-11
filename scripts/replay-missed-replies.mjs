import { readFileSync } from 'fs';
import { resolve } from 'path';

const envText = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
for (const line of envText.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq < 0) continue;
  const k = trimmed.slice(0, eq).trim();
  const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
  if (!process.env[k]) process.env[k] = v;
}

const { PrismaClient } = await import('@prisma/client');
const { GoogleGenerativeAI } = await import('@google/generative-ai');

const prisma = new PrismaClient();
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

function cleanBody(raw) {
  return raw.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
}

async function gemini(prompt) {
  const result = await genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' }).generateContent(prompt);
  return result.response.text().trim();
}

async function detectIntent(replyBody) {
  const raw = await gemini(`Classify the intent of this email reply from a potential dealer partner.

REPLY:
"${replyBody.slice(0, 500)}"

Classify as ONE of:
- positive: they agreed, expressed interest, said yes/sure/sounds good/let's discuss/we can try
- negative: they declined, said no, not interested, too busy, don't do referrals
- neutral: they asked a question, need more info, haven't decided, or said something unclear

Reply with ONLY one word: positive, negative, or neutral`);
  const word = raw.toLowerCase().split(/\s+/)[0];
  return ['positive', 'negative', 'neutral'].includes(word) ? word : 'neutral';
}

async function generateDealerReply({ businessName, originalSubject, originalBody, theirReply, intent, productCategory }) {
  const intentInstruction = intent === 'positive'
    ? `They are interested in the partnership. Confirm the arrangement clearly: when their customers need a repair or service for ${productCategory} equipment and can't do it in-house, they refer them to Zimedcare — we handle the service and pay them a referral fee for each completed job. Suggest connecting on WhatsApp or a quick call to finalise the details. Keep it warm and professional. 3-4 lines.`
    : intent === 'negative'
      ? 'They have declined or are not interested. Thank them briefly for their time, acknowledge their situation, and leave the door open. 2-3 lines max.'
      : 'They have a question or need clarification. Address it directly. Key facts: the referral partnership is free to join, there is no exclusivity, they simply refer customers who need a repair service to Zimedcare, and Zimedcare pays them per completed referral. 3-4 lines.';

  const raw = await gemini(`You are Ibrahim from Zimedcare, replying to a dealer (${businessName}) who responded to your partnership pitch.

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
- Workshop locations (use the most relevant one if they ask for an address):
  * Mumbai (Head Office): SHNO.B/112, Sheetal Shopping Center, B P Road, Near Saibaba Mandir, Bhayandar East, Mira-Bhayandar, Maharashtra 401105
  * Pune (Branch): Ganesh Complex, 445, New Mangalwar Peth, 15 August Chowk, Pune – 411 011
  * Lucknow (Branch): Tiwari Ganj, Plot No. B-4, Opposite Prime Rose Villa, Chinhat, Lucknow, Uttar Pradesh 226028
- Sign off as: Ibrahim / Zimedcare\\n+91 7977336546\\nwww.zimedcare.com

Output ONLY valid JSON:
{"subject":"Re: ${originalSubject}","body":"<reply — use \\n for line breaks>"}`);

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  const parsed = JSON.parse(jsonMatch[0]);
  if (!parsed.subject || !parsed.body) return null;
  parsed.body = cleanBody(parsed.body);
  return parsed;
}

async function sendViaHostinger(to, subject, body) {
  const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
  const token = process.env.HOSTINGER_SMTP_PASSWORD;
  const fromName = process.env.OUTREACH_FROM_NAME || 'Ibrahim | Zimedcare';
  const res = await fetch(`https://api.mail.hostinger.com/api/v1/mailboxes/${mailboxId}/send`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: [to], displayName: fromName, subject, text: body }),
  });
  if (res.status === 204) return 'sent';
  throw new Error(`Hostinger ${res.status}: ${await res.text()}`);
}

// Find dealer prospects with unanswered replies
const prospects = await prisma.dealerProspect.findMany({
  where: { emails: { some: { type: 'reply' } } },
  include: { campaign: true, emails: { orderBy: { createdAt: 'asc' } } },
});

const ownEmail = (process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com').toLowerCase();

for (const prospect of prospects) {
  const hasReplySent = prospect.emails.some(e => e.type === 'reply_sent');
  if (hasReplySent) { console.log(`⏭  ${prospect.businessName} — already replied`); continue; }

  // Skip self-emails (our own mailbox in the DB as a prospect)
  if (prospect.contactEmail?.toLowerCase().includes(ownEmail)) {
    console.log(`⏭  ${prospect.businessName} — self-email, skipping`);
    continue;
  }

  const outreach = prospect.emails.find(e => e.type === 'outreach');
  const theirReply = prospect.emails.filter(e => e.type === 'reply').at(-1);

  if (!outreach || !theirReply?.body?.trim()) {
    console.log(`⚠  ${prospect.businessName} — no outreach or empty reply, skipping`);
    continue;
  }

  console.log(`\n── ${prospect.businessName} (${prospect.contactEmail})`);
  console.log(`   Their reply: ${theirReply.body.slice(0, 100).replace(/\n/g, ' ')}...`);

  try {
    const intent = await detectIntent(theirReply.body);
    console.log(`   Intent: ${intent}`);

    const reply = await generateDealerReply({
      businessName: prospect.businessName,
      originalSubject: outreach.subject,
      originalBody: outreach.body,
      theirReply: theirReply.body,
      intent,
      productCategory: prospect.campaign.productCategory,
    });

    if (!reply) { console.log('   ✗ Reply generation returned null'); continue; }

    const toEmail = prospect.contactEmail.includes(';')
      ? prospect.contactEmail.split(';')[0].trim()
      : prospect.contactEmail;

    await sendViaHostinger(toEmail, reply.subject, reply.body);

    await prisma.dealerEmail.create({
      data: { prospectId: prospect.id, subject: reply.subject, body: reply.body, type: 'reply_sent', sentAt: new Date(), resendId: `replay-${Date.now()}` },
    });
    if (!['replied', 'partner', 'declined'].includes(prospect.status)) {
      await prisma.dealerProspect.update({ where: { id: prospect.id }, data: { status: 'replied' } });
    }
    console.log(`   ✓ Reply sent to ${toEmail}`);
  } catch (err) {
    console.error(`   ✗ Error: ${err.message}`);
  }
}

await prisma.$disconnect();
console.log('\nDone.');
