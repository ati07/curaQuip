import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

interface ImportRow {
  url: string;
  email?: string;
  title?: string;
}

function extractDomain(raw: string): string | null {
  try {
    const url = raw.startsWith('http') ? raw : `https://${raw}`;
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function normaliseUrl(raw: string): string {
  if (raw.startsWith('http')) return raw.trim();
  return `https://${raw.trim()}`;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const body = await req.json() as { rows: ImportRow[] };
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      return badRequest('rows must be a non-empty array');
    }

    // Get existing domains in this campaign to dedup
    const existing = await prisma.bLProspect.findMany({
      where: { campaignId: id },
      select: { domain: true },
    });
    const existingDomains = new Set(existing.map((p) => p.domain));

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const row of body.rows.slice(0, 500)) {
      if (!row.url?.trim()) continue;

      const domain = extractDomain(row.url.trim());
      if (!domain) {
        errors.push(`Invalid URL: ${row.url}`);
        continue;
      }

      if (existingDomains.has(domain)) {
        skipped++;
        continue;
      }

      const email = row.email?.trim() || null;
      const status = email ? 'email_found' : 'discovered';

      await prisma.bLProspect.create({
        data: {
          campaignId: id,
          url: normaliseUrl(row.url.trim()),
          domain,
          title: row.title?.trim() || null,
          contactEmail: email,
          status,
        },
      });

      existingDomains.add(domain);
      imported++;
    }

    return { imported, skipped, errors: errors.slice(0, 10) };
  });
}
