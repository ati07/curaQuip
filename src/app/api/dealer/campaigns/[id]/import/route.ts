import { prisma } from '@/lib/prisma';
import { handle, notFound, badRequest } from '@/lib/api-helpers';

export const dynamic = 'force-dynamic';

interface ImportRow {
  businessName?: string;
  city?: string;
  phone?: string;
  address?: string;
  email?: string;
  website?: string;
  contactName?: string;
  notes?: string;
}

function normaliseWebsite(raw: string): string | null {
  if (!raw?.trim()) return null;
  const url = raw.trim().startsWith('http') ? raw.trim() : `https://${raw.trim()}`;
  try { new URL(url); return url; } catch { return null; }
}

function extractDomain(url: string): string | null {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

function buildWhatsAppLink(phone: string | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `https://wa.me/91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `https://wa.me/${digits}`;
  return null;
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const body = await req.json() as { rows: ImportRow[] };
    if (!Array.isArray(body.rows) || body.rows.length === 0) {
      return badRequest('rows must be a non-empty array');
    }

    // Dedup: same phone OR same email within campaign
    const existing = await prisma.dealerProspect.findMany({
      where: { campaignId: id },
      select: { phone: true, contactEmail: true },
    });
    const existingPhones = new Set(existing.map((p) => p.phone?.replace(/\D/g, '')).filter(Boolean) as string[]);
    const existingEmails = new Set(existing.map((p) => p.contactEmail?.toLowerCase()).filter(Boolean) as string[]);

    let imported = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const row of body.rows.slice(0, 1000)) {
      const name = row.businessName?.trim();
      if (!name) { errors.push('Row missing business name — skipped'); continue; }

      const phone = row.phone?.trim() || null;
      const email = row.email?.trim().toLowerCase() || null;
      const phoneDigits = phone?.replace(/\D/g, '') ?? '';

      // Dedup check
      if (phoneDigits && existingPhones.has(phoneDigits)) { skipped++; continue; }
      if (email && existingEmails.has(email)) { skipped++; continue; }

      const website = normaliseWebsite(row.website ?? '');
      const domain = website ? extractDomain(website) : null;
      const whatsappLink = buildWhatsAppLink(phone ?? undefined);
      const hasContact = !!(email || phone);

      await prisma.dealerProspect.create({
        data: {
          campaignId: id,
          businessName: name,
          city: row.city?.trim() || campaign.city,
          phone,
          address: row.address?.trim() || null,
          contactEmail: email,
          contactName: row.contactName?.trim() || null,
          website,
          domain,
          whatsappLink,
          notes: row.notes?.trim() || null,
          source: 'excel_import',
          status: hasContact ? 'contact_found' : 'discovered',
        },
      });

      if (phoneDigits) existingPhones.add(phoneDigits);
      if (email) existingEmails.add(email);
      imported++;
    }

    return { imported, skipped, errors: errors.slice(0, 10) };
  });
}
