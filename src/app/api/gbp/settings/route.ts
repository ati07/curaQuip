import { prisma } from '@/lib/prisma';
import { handle, badRequest } from '@/lib/api-helpers';
import { getActiveModels } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(async () => {
    const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
    const settings = await prisma.gBPAgentSettings.findUnique({ where: { id: 'default' } });
    return { connected: !!conn, connection: conn, settings, models: getActiveModels() };
  });
}

export async function PATCH(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const { agentEnabled, aiProvider, reviewsEnabled, postsEnabled, photosEnabled, replyTone, postTopics } = body;

    const data: Record<string, unknown> = {};
    if (typeof agentEnabled === 'boolean') data.agentEnabled = agentEnabled;
    if (aiProvider === 'gemini' || aiProvider === 'anthropic') data.aiProvider = aiProvider;
    if (typeof reviewsEnabled === 'boolean') data.reviewsEnabled = reviewsEnabled;
    if (typeof postsEnabled === 'boolean') data.postsEnabled = postsEnabled;
    if (typeof photosEnabled === 'boolean') data.photosEnabled = photosEnabled;
    if (typeof replyTone === 'string') data.replyTone = replyTone;
    if (Array.isArray(postTopics)) data.postTopics = postTopics;

    if (!Object.keys(data).length) return badRequest('No fields to update');

    const settings = await prisma.gBPAgentSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...data },
      update: data,
    });
    return settings;
  });
}
