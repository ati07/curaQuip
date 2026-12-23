import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface AiVisibilityRequest {
  domain: string;
  confirmed: boolean;
  language_code?: string;
  location_code?: number;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: AiVisibilityRequest = await req.json();
    if (!body.domain) return badRequest('domain is required');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost before proceeding');

    const payload = [{
      target:        body.domain,
      language_code: body.language_code ?? 'en',
      location_code: body.location_code ?? 2356,
      confirmed:     true,
    }];

    const result = await dfsPost('content_analysis/ai_visibility/live', payload);

    // Persist one row per AI platform in the result
    const tasks = result.tasks ?? [];
    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r = row as Record<string, unknown>;
        await prisma.seoAiVisibility.create({
          data: {
            domain:        body.domain,
            platform:      String(r['ai_provider'] ?? r['platform'] ?? ''),
            promptsTotal:  r['prompts_total'] != null ? Number(r['prompts_total']) : 0,
            mentionsCount: r['mentions_count'] != null ? Number(r['mentions_count']) : 0,
            avgPosition:   r['avg_position'] != null ? Number(r['avg_position']) : null,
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
    return prisma.seoAiVisibility.findMany({
      where:   domain ? { domain } : undefined,
      orderBy: { ranAt: 'desc' },
      take:    100,
    });
  });
}
