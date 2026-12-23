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
      type:          'domain',
      language_code: body.language_code ?? 'en',
      location_code: body.location_code ?? 2356,
    }];

    const result = await dfsPost('ai_optimization/llm_mentions/target_metrics/live', payload);

    // Each task result contains metrics_by_platform (one entry per LLM platform)
    const tasks = result.tasks ?? [];
    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r = row as Record<string, unknown>;
        const byPlatform = (r['metrics_by_platform'] ?? []) as Array<Record<string, unknown>>;

        if (byPlatform.length === 0) {
          // No per-platform breakdown — save a single summary row
          await prisma.seoAiVisibility.create({
            data: {
              domain:        body.domain,
              platform:      'all',
              promptsTotal:  r['total_count'] != null ? Number(r['total_count']) : 0,
              mentionsCount: r['mentions_count'] != null ? Number(r['mentions_count']) : 0,
              avgPosition:   r['avg_position'] != null ? Number(r['avg_position']) : null,
              data:          r as never,
            },
          }).catch(() => {});
        } else {
          for (const p of byPlatform) {
            await prisma.seoAiVisibility.create({
              data: {
                domain:        body.domain,
                platform:      String(p['platform'] ?? p['ai_provider'] ?? 'unknown'),
                promptsTotal:  p['total_count'] != null ? Number(p['total_count']) : 0,
                mentionsCount: p['mentions_count'] != null ? Number(p['mentions_count']) : 0,
                avgPosition:   p['avg_position'] != null ? Number(p['avg_position']) : null,
                data:          p as never,
              },
            }).catch(() => {});
          }
        }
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
