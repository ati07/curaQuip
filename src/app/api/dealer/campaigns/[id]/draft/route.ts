import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const CATEGORY_LABELS: Record<string, string> = {
  oxygen_concentrator: 'oxygen concentrators',
  cpap_bipap: 'CPAP and BiPAP machines',
  nebulizer: 'nebulizers',
  all: 'medical equipment',
};

const CITY_LABELS: Record<string, string> = {
  mumbai: 'Mumbai',
  pune: 'Pune',
  lucknow: 'Lucknow',
};

async function draftPartnershipEmail(params: {
  businessName: string;
  city: string;
  productCategory: string;
  contactName: string | null;
  website: string | null;
}): Promise<{ subject: string; body: string } | null> {
  const { businessName, city, productCategory, contactName, website } = params;
  const product = CATEGORY_LABELS[productCategory] ?? 'medical equipment';
  const cityLabel = CITY_LABELS[city] ?? city;
  const greeting = contactName ? `Hi ${contactName},` : 'Hi,';

  const prompt = `Write a short, plain B2B partnership pitch email from Zimedcare to a medical equipment dealer.

ABOUT ZIMEDCARE: Home healthcare company in Mumbai offering three services — Repair, Rent, and Buy for oxygen concentrators, CPAP/BiPAP, nebulizers, and other medical devices. We have certified technicians and handle all repair work in-house.

TARGET DEALER:
- Business: ${businessName}
- City: ${cityLabel}
- They sell/rent: ${product}
- Website: ${website ?? 'unknown'}

PITCH: Most dealers only offer rent and buy — they can't repair equipment. When their customers bring in a broken machine, they lose that customer. We're offering to handle all those repair referrals. The dealer earns a percentage of every job completed through their referral. Zero investment on their side.

WRITING RULES:
- Start with: ${greeting}
- 100–130 words max
- Plain, direct — like one local business owner writing to another
- No corporate jargon, no "leverage", "synergy", "innovative", "seamlessly"
- Do NOT mention any specific percentage, amount, or price
- Do NOT mention Resend, cron, automation, or AI
- Mention that most dealers don't do repair — this is their gap we fill
- One clear call to action at the end (reply to this email or call)
- Sign off: Ibrahim / Zimedcare\n+91 7977336546

Output ONLY valid JSON, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]) as { subject: string; body: string };
    if (!parsed.subject || !parsed.body) return null;
    parsed.body = parsed.body.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
    return { subject: parsed.subject.trim(), body: parsed.body };
  } catch {
    return null;
  }
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const needDraft = await prisma.dealerProspect.findMany({
      where: {
        campaignId: id,
        status: 'contact_found',
        contactEmail: { not: null },
      },
      include: { emails: { where: { type: 'outreach' } } },
    });

    const toDraft = needDraft.filter((p) => p.emails.length === 0);
    let drafted = 0;

    for (const prospect of toDraft) {
      try {
        const email = await draftPartnershipEmail({
          businessName: prospect.businessName,
          city: prospect.city ?? campaign.city,
          productCategory: campaign.productCategory,
          contactName: prospect.contactName,
          website: prospect.website,
        });
        if (!email) continue;

        await prisma.dealerEmail.create({
          data: {
            prospectId: prospect.id,
            subject: email.subject,
            body: email.body,
            type: 'outreach',
          },
        });
        drafted++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[dealer-draft] Failed for ${prospect.businessName}:`, msg);
        // Surface AI quota/billing errors immediately rather than silently returning 0
        if (msg.includes('402') || msg.includes('quota') || msg.includes('billing') || msg.includes('API key')) {
          throw new Error(`AI error: ${msg}`);
        }
      }
    }

    return { drafted };
  });
}
