import { handle, badRequest } from '@/lib/api-helpers';
import { getSeoConfig, saveSeoConfig } from '@/lib/seo/seo-settings';

export const dynamic = 'force-dynamic';

export async function GET() {
  return handle(() => getSeoConfig());
}

export async function PUT(req: Request) {
  return handle(async () => {
    const body = await req.json();
    const { reportStart, reportEnd, compareStart, compareEnd, brandTerms, leadEvents } = body;

    if (reportStart && !/^\d{4}-\d{2}-\d{2}$/.test(reportStart))
      return badRequest('reportStart must be YYYY-MM-DD');
    if (reportEnd && !/^\d{4}-\d{2}-\d{2}$/.test(reportEnd))
      return badRequest('reportEnd must be YYYY-MM-DD');
    if (reportStart && reportEnd && reportStart > reportEnd)
      return badRequest('reportStart must be before reportEnd');

    await saveSeoConfig({ reportStart, reportEnd, compareStart, compareEnd, brandTerms, leadEvents });
    return getSeoConfig();
  });
}
