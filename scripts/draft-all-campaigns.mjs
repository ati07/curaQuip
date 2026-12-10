/**
 * Template-based email drafter — no AI, no API calls.
 * Drafts outreach emails for all prospects in contact_found status with no existing draft.
 */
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
const prisma = new PrismaClient();

const CITY_LABELS = { mumbai: 'Mumbai', pune: 'Pune', lucknow: 'Lucknow' };

function buildEmail(businessName, city, contactName, variation) {
  const name = businessName.trim();
  const cityLabel = CITY_LABELS[city] ?? city ?? 'your city';
  const greeting = contactName ? `Hi ${contactName},` : 'Hi,';
  const sign = `Ibrahim / Zimedcare\n+91 7977336546`;

  if (variation === 0) {
    return {
      subject: `Repair referral partnership — ${name}`,
      body: `${greeting}

I wanted to reach out about a referral arrangement that might be useful for ${name}.

Most dealers in ${cityLabel} sell and rent oxygen concentrators, but repairs are a different story. When a customer's machine breaks down and the dealer can't help, that customer is lost.

We're Zimedcare — a home healthcare company. We repair oxygen concentrators, CPAPs, and nebulizers in-house with certified technicians, usually within 2–3 days.

What we're proposing: whenever your customers ask about repairs, refer them to us. We complete the job, and you earn on every referral. No fees or commitments on your side.

If this sounds like a fit, just reply here or call us and we can sort out the details quickly.

Warm regards,
${sign}`,
    };
  }

  if (variation === 1) {
    return {
      subject: `Quick question for ${name} — do you handle equipment repairs?`,
      body: `${greeting}

Do customers ever ask ${name} about repairing their oxygen concentrators or other home medical equipment?

Most dealers we speak to in ${cityLabel} don't do repairs in-house — and their customers genuinely don't know where to go. We built Zimedcare specifically to fill that gap. We service oxygen concentrators, CPAP/BiPAP machines, and nebulizers using certified technicians.

Here's the arrangement we're offering: you refer your repair customers to us, we handle everything, and you receive a share of every completed job. Simple, no paperwork, no cost to you.

If this sounds like something worth exploring, reply to this email or give us a call. Happy to keep it brief.

Regards,
${sign}`,
    };
  }

  // variation === 2
  return {
    subject: `Repair referral partnership — ${name}`,
    body: `${greeting}

I'm reaching out because we're partnering with medical equipment dealers across ${cityLabel}, and ${name} came up in our search.

We're Zimedcare. We specialise in repairing home medical equipment — oxygen concentrators, CPAP/BiPAP, nebulizers — with our own in-house technicians. Quick turnaround, honest pricing.

The pitch is straightforward: most dealers in the city don't do repairs, so customers with broken machines hit a dead end. We want to be the place those customers go — and we want to get there through dealer referrals. Every completed repair earns you a referral commission. No sign-up, no obligation.

Interested in a quick chat? Reply here or call us at your convenience.

Best,
${sign}`,
  };
}

// Process all campaigns
const campaigns = await prisma.dealerCampaign.findMany();

let grandTotal = 0;

for (const campaign of campaigns) {
  const needDraft = await prisma.dealerProspect.findMany({
    where: { campaignId: campaign.id, status: 'contact_found', contactEmail: { not: null } },
    include: { emails: { where: { type: 'outreach' } } },
    orderBy: { createdAt: 'asc' },
  });

  const toDraft = needDraft.filter(p => p.emails.length === 0);

  if (toDraft.length === 0) {
    console.log(`⏭  ${campaign.name} — no drafts needed`);
    continue;
  }

  console.log(`\n── ${campaign.name} (${campaign.city}) — drafting ${toDraft.length} emails`);

  let drafted = 0;
  for (let i = 0; i < toDraft.length; i++) {
    const prospect = toDraft[i];
    const variation = i % 3;
    const city = prospect.city ?? campaign.city;
    const { subject, body } = buildEmail(prospect.businessName, city, prospect.contactName, variation);

    await prisma.dealerEmail.create({
      data: { prospectId: prospect.id, subject, body, type: 'outreach' },
    });
    drafted++;
  }

  console.log(`   ✓ ${drafted} drafts saved`);
  grandTotal += drafted;
}

await prisma.$disconnect();
console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
console.log(` Total drafted: ${grandTotal}`);
console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
