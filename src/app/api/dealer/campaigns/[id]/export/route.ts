import { prisma } from '@/lib/prisma';
import { notFound } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

function csvRow(fields: (string | number | null | undefined)[]): string {
  return fields.map((f) => {
    const s = String(f ?? '').replace(/"/g, '""');
    return /[,"\n\r]/.test(s) ? `"${s}"` : s;
  }).join(',');
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await prisma.dealerCampaign.findUnique({
    where: { id },
    include: {
      prospects: {
        orderBy: { createdAt: 'desc' },
        include: { emails: { orderBy: { createdAt: 'asc' } }, _count: { select: { referrals: true } } },
      },
    },
  });
  if (!campaign) return notFound('Campaign not found');

  const headers = [
    'Business Name', 'City', 'Website', 'Domain', 'Email', 'Phone',
    'WhatsApp', 'Address', 'Contact Name', 'Status', 'Is Partner',
    'Source', 'Emails Sent', 'Last Email Type', 'Referrals', 'Notes',
  ];

  const rows = campaign.prospects.map((p) => {
    const sent = p.emails.filter((e) => e.sentAt);
    const lastEmail = sent[sent.length - 1];
    return csvRow([
      p.businessName, p.city, p.website, p.domain,
      p.contactEmail, p.phone, p.whatsappLink, p.address,
      p.contactName, p.status, p.isPartner ? 'Yes' : 'No',
      p.source, sent.length, lastEmail?.type ?? '',
      p._count.referrals, p.notes,
    ]);
  });

  const csv = [csvRow(headers), ...rows].join('\r\n');
  const filename = `dealer-campaign-${campaign.name.toLowerCase().replace(/\s+/g, '-')}.csv`;

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
