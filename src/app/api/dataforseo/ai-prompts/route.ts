import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface AiPromptsRequest {
  domain: string;
  confirmed: boolean;
  language_code?: string;
  location_code?: number;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: AiPromptsRequest = await req.json();
    if (!body.domain) return badRequest('domain is required');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost');

    const payload = [{
      target:        body.domain,
      language_code: body.language_code ?? 'en',
      location_code: body.location_code ?? 2356,
      confirmed:     true,
    }];

    const result = await dfsPost('content_analysis/ai_prompts/live', payload);

    const tasks = result.tasks ?? [];
    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r = row as Record<string, unknown>;
        await prisma.seoAiPrompt.create({
          data: {
            domain:        body.domain,
            prompt:        String(r['prompt'] ?? ''),
            platform:      String(r['platform'] ?? r['ai_provider'] ?? ''),
            isMentioned:   Boolean(r['is_mentioned']),
            aiSearchVolume: r['search_volume'] != null ? Number(r['search_volume']) : null,
            citedUrls:     (r['cited_urls'] ?? []) as never,
            competitors:   (r['competitors'] ?? []) as never,
            data:          r as never,
          },
        }).catch(() => {});
      }
    }

    return { tasks };
  });
}

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const domain = searchParams.get('domain');
    return prisma.seoAiPrompt.findMany({
      where:   domain ? { domain } : undefined,
      orderBy: { ranAt: 'desc' },
      take:    200,
    });
  });
}
