import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';
import type { Prisma } from '@prisma/client';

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
      target: [{ domain: body.domain, search_filter: 'include', search_scope: ['sources'], include_subdomains: true }],
      language_code: body.language_code ?? 'en',
      location_code: body.location_code ?? 2356,
      limit: 100,
    }];

    const result = await dfsPost('ai_optimization/llm_mentions/search_mentions/live', payload);

    const tasks = result.tasks ?? [];
    const rows: Prisma.SeoAiPromptCreateManyInput[] = [];

    for (const task of tasks) {
      const items = (task.result?.[0] as Record<string, unknown> | undefined)?.['items'] as Array<Record<string, unknown>> ?? [];
      for (const item of items) {
        const sources = (item['sources'] ?? []) as Array<Record<string, unknown>>;
        rows.push({
          domain:         body.domain,
          prompt:         String(item['question'] ?? ''),
          platform:       String(item['platform'] ?? ''),
          isMentioned:    true,
          aiSearchVolume: item['ai_search_volume'] != null ? Number(item['ai_search_volume']) : null,
          responseText:   item['answer']           != null ? String(item['answer'])           : null,
          citedUrls:      sources.map(s => String(s['url'] ?? s['domain'] ?? '')).filter(Boolean) as never,
          competitors:    (item['brand_entities'] ?? []) as never,
          firstSeen:      item['first_response_at'] != null ? new Date(String(item['first_response_at'])) : null,
          lastSeen:       item['last_response_at']  != null ? new Date(String(item['last_response_at']))  : null,
          data:           item as never,
        });
      }
    }

    if (rows.length > 0) {
      await prisma.seoAiPrompt.createMany({ data: rows });
    }

    return { count: rows.length };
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
