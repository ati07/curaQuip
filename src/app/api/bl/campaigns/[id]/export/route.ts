import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const campaign = await prisma.bLCampaign.findUnique({
    where: { id },
    include: {
      prospects: {
        include: { emails: { orderBy: { createdAt: 'asc' } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!campaign) return notFound('Campaign not found');

  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;

  const header = ['Domain', 'URL', 'Email', 'Status', 'Emails Sent', 'Opened', 'First Sent At'];
  const rows = campaign.prospects.map((p) => {
    const sent = p.emails.filter((e) => e.sentAt);
    const opened = p.emails.some((e) => e.openedAt);
    const firstSentAt = sent[0]?.sentAt?.toISOString().replace('T', ' ').slice(0, 19) ?? '';
    return [p.domain, p.url, p.contactEmail ?? '', p.status, String(sent.length), opened ? 'Yes' : 'No', firstSentAt];
  });

  const csv = [header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
  const slug = campaign.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="campaign-${slug}.csv"`,
    },
  });
}
