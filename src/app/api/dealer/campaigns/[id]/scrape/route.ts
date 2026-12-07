import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// ── Extractors ────────────────────────────────────────────────────────────────

function extractEmails(text: string): string[] {
  const matches = text.match(/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g) ?? [];
  return [...new Set(matches.map((e) => e.toLowerCase()))].filter(
    (e) => !e.endsWith('.png') && !e.endsWith('.jpg') && !e.includes('example'),
  );
}

function extractPhones(text: string): string[] {
  // Indian numbers: +91 XXXXX XXXXX, 0XXXXXXXXXX, 10-digit mobile, STD landline
  const patterns = [
    /(?:\+91[\s\-]?)?\d{5}[\s\-]?\d{5}/g,          // mobile
    /(?:\+91[\s\-]?)?\d{3,5}[\s\-]?\d{6,8}/g,       // landline with STD
    /0\d{2,4}[\s\-]?\d{6,8}/g,                       // STD code format
  ];
  const found = new Set<string>();
  for (const p of patterns) {
    const matches = text.match(p) ?? [];
    matches.forEach((m) => {
      const clean = m.replace(/[\s\-]/g, '');
      if (clean.length >= 10) found.add(clean);
    });
  }
  return [...found].slice(0, 5);
}

function extractAddress(text: string): string | null {
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  const addressKeywords = /address|location|find us|visit us|our office|reach us|contact us|shop|office/i;
  for (let i = 0; i < lines.length; i++) {
    if (addressKeywords.test(lines[i])) {
      // Grab next 2–3 lines as the address
      const addr = lines.slice(i + 1, i + 4).join(', ').trim();
      if (addr.length > 10 && addr.length < 300) return addr;
    }
  }
  // Fallback: look for lines containing pin codes (6-digit Indian)
  const pinLine = lines.find((l) => /\b\d{6}\b/.test(l) && l.length < 200);
  return pinLine ?? null;
}

function extractWhatsApp(html: string): string | null {
  const match = html.match(/wa\.me\/(\d{10,15})/);
  return match ? `https://wa.me/${match[1]}` : null;
}

function buildWhatsAppLink(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `https://wa.me/91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `https://wa.me/${digits}`;
  return null;
}

async function scrapeSite(url: string): Promise<{
  email: string | null;
  phones: string[];
  address: string | null;
  whatsappLink: string | null;
}> {
  const pagesToTry = [url, `${new URL(url).origin}/contact`, `${new URL(url).origin}/contact-us`, `${new URL(url).origin}/about`];
  const allEmails: string[] = [];
  const allPhones: string[] = [];
  let address: string | null = null;
  let whatsappLink: string | null = null;

  for (const pageUrl of pagesToTry) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const res = await fetch(pageUrl, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', Accept: 'text/html' },
      });
      clearTimeout(timer);
      if (!res.ok) continue;

      const html = await res.text();
      const $ = cheerio.load(html);

      // Extract mailto: links
      $('a[href^="mailto:"]').each((_, el) => {
        const email = $(el).attr('href')?.replace('mailto:', '').split('?')[0].trim();
        if (email) allEmails.push(email.toLowerCase());
      });

      // Extract tel: links
      $('a[href^="tel:"]').each((_, el) => {
        const phone = $(el).attr('href')?.replace('tel:', '').trim();
        if (phone) allPhones.push(phone);
      });

      // WhatsApp link
      if (!whatsappLink) whatsappLink = extractWhatsApp(html);

      // Plain text extraction
      $('script, style, noscript').remove();
      const text = $('body').text().replace(/\s+/g, ' ');

      allEmails.push(...extractEmails(text));
      allPhones.push(...extractPhones(text));
      if (!address) address = extractAddress($('body').text());

      // Stop early if we have enough
      if (allEmails.length > 0 && allPhones.length > 0 && address) break;
    } catch {
      // skip this page
    }
  }

  const uniqueEmails = [...new Set(allEmails)].filter((e) => !e.includes('sentry') && !e.includes('wixpress'));
  const uniquePhones = [...new Set(allPhones.map((p) => p.replace(/[\s\-]/g, '')))].filter((p) => p.length >= 10);

  // Build WhatsApp link from phone if no wa.me link found
  if (!whatsappLink && uniquePhones.length > 0) {
    whatsappLink = buildWhatsAppLink(uniquePhones[0]);
  }

  return {
    email: uniqueEmails[0] ?? null,
    phones: uniquePhones,
    address,
    whatsappLink,
  };
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    const campaign = await prisma.dealerCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    const prospects = await prisma.dealerProspect.findMany({
      where: { campaignId: id, status: 'discovered', website: { not: null } },
    });

    let scraped = 0;
    let found = 0;

    for (const prospect of prospects) {
      if (!prospect.website) continue;
      try {
        const { email, phones, address, whatsappLink } = await scrapeSite(prospect.website);
        const phone = phones.join(', ') || null;
        const hasContact = !!(email || phone);

        await prisma.dealerProspect.update({
          where: { id: prospect.id },
          data: {
            contactEmail: email,
            phone,
            address,
            whatsappLink,
            status: hasContact ? 'contact_found' : 'discovered',
          },
        });

        scraped++;
        if (hasContact) found++;
      } catch (err) {
        console.error(`[dealer-scrape] Failed for ${prospect.domain}:`, err);
      }
    }

    return { scraped, found };
  });
}
