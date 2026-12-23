import { handle, badRequest } from '@/lib/api-helpers';
import { dfsPost } from '@/lib/seo/dataforseo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface PromptResearchRequest {
  seed: string;
  keywords?: string[];
  confirmed: boolean;
  language?: string;
  location?: string;
  location_code?: number;
}

export async function POST(req: Request) {
  return handle(async () => {
    const body: PromptResearchRequest = await req.json();
    if (!body.seed) return badRequest('seed keyword is required');
    if (!body.confirmed) return badRequest('confirmed must be true — user must acknowledge cost');

    const keywords = body.keywords ?? [body.seed];
    const payload = keywords.map(kw => ({
      keyword:       kw,
      language_code: 'en',
      location_code: body.location_code ?? 2356,
      confirmed:     true,
    }));

    const result = await dfsPost('keywords_data/google_ads/search_volume/live', payload);

    // Create parent research record
    const research = await prisma.seoPromptResearch.create({
      data: {
        seed:     body.seed,
        language: body.language ?? 'en',
        location: body.location ?? 'India',
        data:     result as never,
      },
    });

    // Insert keyword rows
    const rows: Array<{ keyword: string; searchVolume: number | null; cpc: number | null; competition: number | null; intent: string | null }> = [];
    const tasks = result.tasks ?? [];
    for (const task of tasks) {
      for (const row of (task.result ?? [])) {
        const r = row as Record<string, unknown>;
        const kw: typeof rows[number] = {
          keyword:      String(r['keyword'] ?? ''),
          searchVolume: r['search_volume'] != null ? Number(r['search_volume']) : null,
          cpc:          r['cpc'] != null ? Number(r['cpc']) : null,
          competition:  r['competition'] != null ? Number(r['competition']) : null,
          intent:       r['search_intent'] != null ? String(r['search_intent']) : null,
        };
        rows.push(kw);
      }
    }

    if (rows.length > 0) {
      await prisma.seoKeywordRow.createMany({
        data: rows.map(r => ({ ...r, researchId: research.id })),
      });
    }

    return { researchId: research.id, count: rows.length, keywords: rows };
  });
}

export async function GET(req: Request) {
  return handle(async () => {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('researchId');
    if (id) {
      return prisma.seoKeywordRow.findMany({
        where: { researchId: id },
        orderBy: [{ searchVolume: 'desc' }],
      });
    }
    return prisma.seoPromptResearch.findMany({
      orderBy: { ranAt: 'desc' },
      take:    50,
      include: { _count: { select: { keywords: true } } },
    });
  });
}
