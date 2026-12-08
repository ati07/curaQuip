import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { createPost } from '@/lib/gbp';
import { COMPANY } from '@/lib/company';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const DEFAULT_TOPICS = [
  'oxygen concentrator rental benefits for home patients',
  'CPAP/BiPAP therapy for sleep apnea',
  'importance of regular medical equipment servicing',
  'hospital bed rental for post-surgery recovery',
  'signs your oxygen concentrator needs repair',
  'home healthcare equipment tips for caregivers',
  'BiPAP vs CPAP — which is right for you',
  'emergency oxygen equipment delivery in Mumbai',
  'benefits of renting vs buying medical equipment',
  'how to maintain your CPAP machine at home',
];

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(async () => runPostScheduler());
}

export async function POST() {
  return handle(async () => runPostScheduler());
}

export async function runPostScheduler() {
  const settings = await prisma.gBPAgentSettings.findUnique({ where: { id: 'default' } });
  if (!settings?.agentEnabled) return { skipped: true, reason: 'agent is off' };
  if (!settings.postsEnabled) return { skipped: true, reason: 'posts disabled' };

  const lastPost = await prisma.gBPPostLog.findFirst({
    where: { status: 'sent' },
    orderBy: { createdAt: 'desc' },
  });
  if (lastPost) {
    const daysSince = (Date.now() - lastPost.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    if (daysSince < 3) return { skipped: true, reason: `last post was ${daysSince.toFixed(1)} days ago` };
  }

  const customTopics = Array.isArray(settings.postTopics) && (settings.postTopics as string[]).length > 0
    ? (settings.postTopics as string[])
    : DEFAULT_TOPICS;

  const usedCount = await prisma.gBPPostLog.count({ where: { status: 'sent' } });
  const topic = customTopics[usedCount % customTopics.length];

  try {
    const content = await generatePost(topic, settings.aiProvider);
    const result = await createPost(content);
    await prisma.gBPPostLog.create({
      data: { googlePostId: result?.name ?? null, content, status: 'sent' },
    });
    return { posted: true, topic, preview: content.slice(0, 80) };
  } catch (err) {
    console.error('[gbp-posts] failed', err);
    await prisma.gBPPostLog.create({
      data: { content: `[generation failed] Topic: ${topic}`, status: 'failed' },
    });
    throw err;
  }
}

async function generatePost(topic: string, provider: string): Promise<string> {
  return generateText(
    `You are writing a Google Business Profile post for ${COMPANY.brandName}, a medical equipment company based in Bhayandar East, Mumbai.

We provide: oxygen concentrator rental, CPAP/BiPAP rental and sales, hospital bed rental, air mattress rental, suction machine rental, portable ventilator rental, and certified repair services. We serve Mumbai, Pune, and Lucknow. Phone: ${COMPANY.phone}.

Write a helpful, engaging GBP post about: "${topic}"

Rules:
- 100-150 words
- No emojis
- End with a soft call-to-action (call us, WhatsApp us, or visit our website)
- Do not invent certifications or statistics
- Write in a helpful, trustworthy tone
- Do not use markdown formatting

Write only the post text, nothing else.`,
    provider,
  );
}
