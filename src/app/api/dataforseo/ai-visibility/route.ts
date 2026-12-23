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

    // target is an array of entity objects — domain type uses { domain, search_filter }
    const payload = [{
      target: [{ domain: body.domain, search_filter: 'include', include_subdomains: true }],
      language_code: body.language_code ?? 'en',
      location_code: body.location_code ?? 2356,
    }];

    const result = await dfsPost('ai_optimization/llm_mentions/target_metrics/live', payload);

    // Response: result[0].aggregated_metrics.platform[] = [{key, mentions, ai_search_volume}]
    //           result[0].aggregated_metrics.total      = {mentions, ai_search_volume}
    const tasks = result.tasks ?? [];
    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r         = row as Record<string, unknown>;
        const agg       = r['aggregated_metrics'] as Record<string, unknown> | undefined;
        const total     = agg?.['total'] as Record<string, unknown> | undefined;
        const platforms = (agg?.['platform'] ?? []) as Array<Record<string, unknown>>;

        if (platforms.length === 0) {
          await prisma.seoAiVisibility.create({
            data: {
              domain:        body.domain,
              platform:      'all',
              promptsTotal:  total?.['ai_search_volume'] != null ? Number(total['ai_search_volume']) : 0,
              mentionsCount: total?.['mentions'] != null ? Number(total['mentions']) : 0,
              avgPosition:   null,
              data:          r as never,
            },
          }).catch(() => {});
        } else {
          const totalSearchVol = total?.['ai_search_volume'] != null ? Number(total['ai_search_volume']) : 0;
          for (const p of platforms) {
            await prisma.seoAiVisibility.create({
              data: {
                domain:        body.domain,
                platform:      String(p['key'] ?? 'unknown'),
                promptsTotal:  totalSearchVol,
                mentionsCount: p['mentions'] != null ? Number(p['mentions']) : 0,
                avgPosition:   null,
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
