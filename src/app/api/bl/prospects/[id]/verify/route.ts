import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';

const TARGET_DOMAINS = ['zimedcare.com', 'www.zimedcare.com'];

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 10000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Accept': 'text/html' },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function findBacklink(html: string): { found: boolean; anchor: string | null } {
  const $ = cheerio.load(html);
  let anchor: string | null = null;

  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    const isZimedcare = TARGET_DOMAINS.some((d) => href.includes(d));
    if (isZimedcare) {
      anchor = $(el).text().trim() || null;
      return false; // break
    }
  });

  return { found: anchor !== null, anchor };
}

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return handle(async () => {
    const { id } = await params;

    const prospect = await prisma.bLProspect.findUnique({ where: { id } });
    if (!prospect) return notFound('Prospect not found');
    if (!prospect.linkedUrl) return badRequest('No linkedUrl set — provide URL first');

    const html = await fetchHtml(prospect.linkedUrl);
    if (!html) {
      return { verified: false, reason: 'Could not fetch the page — check URL is public' };
    }

    const { found, anchor } = findBacklink(html);

    if (found) {
      await prisma.bLProspect.update({
        where: { id },
        data: { linkedAnchor: anchor, verifiedAt: new Date() },
      });
    }

    return { verified: found, anchor, url: prospect.linkedUrl };
  });
}
