import * as cheerio from 'cheerio';

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const JUNK_DOMAINS = new Set(['sentry.io', 'wixpress.com', 'example.com', 'yourdomain.com', 'domain.com', 'email.com']);
// Image/media file extensions that appear after @ in responsive image filenames (e.g. image@2x.jpg, photo@mobile.avif)
const FILE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'tiff', 'pdf', 'zip', 'mp4', 'mp3', 'woff', 'woff2']);
const CONTACT_PATHS = ['/contact', '/contact-us', '/about', '/about-us', '/team', '/reach-us', '/get-in-touch', '/write-for-us'];

function cleanEmails(raw: string[]): string[] {
  return [...new Set(
    raw
      .map((e) => e.toLowerCase().trim())
      .filter((e) => {
        const domain = e.split('@')[1] ?? '';
        const tld = domain.split('.').pop() ?? '';
        return (
          domain.includes('.') &&
          !JUNK_DOMAINS.has(domain) &&
          !FILE_EXTS.has(tld) &&
          !e.includes('..') &&
          !e.startsWith('.') &&
          e.length < 80
        );
      })
  )];
}

async function fetchHtml(url: string, timeoutMs = 8000): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)',
        'Accept': 'text/html',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('html')) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function extractEmails(html: string): string[] {
  const $ = cheerio.load(html);
  // Remove script/style noise before scanning
  $('script, style, noscript').remove();
  const text = $.html();
  return cleanEmails(text.match(EMAIL_RE) ?? []);
}

function pickBestEmail(emails: string[], domain: string): string | null {
  if (!emails.length) return null;
  // Priority: common contact prefixes > domain match > first found
  const preferred = ['contact', 'editor', 'info', 'hello', 'hi', 'write', 'contribute', 'guest', 'submit'];
  for (const prefix of preferred) {
    const match = emails.find((e) => e.startsWith(`${prefix}@`) || e.startsWith(`${prefix}.`));
    if (match) return match;
  }
  // Prefer emails on the same domain
  const domainMatch = emails.find((e) => e.endsWith(`@${domain}`) || e.endsWith(`.${domain}`));
  if (domainMatch) return domainMatch;
  return emails[0];
}

export interface ScrapeResult {
  email: string | null;
  source: string; // which URL the email was found on
}

export async function scrapeContactEmail(baseUrl: string, domain: string): Promise<ScrapeResult> {
  const origin = (() => {
    try { return new URL(baseUrl).origin; } catch { return null; }
  })();
  if (!origin) return { email: null, source: '' };

  // Try homepage first
  const homepageHtml = await fetchHtml(baseUrl);
  if (homepageHtml) {
    const emails = extractEmails(homepageHtml);
    const best = pickBestEmail(emails, domain);
    if (best) return { email: best, source: baseUrl };
  }

  // Try contact/about subpages
  for (const path of CONTACT_PATHS) {
    const url = `${origin}${path}`;
    const html = await fetchHtml(url);
    if (!html) continue;
    const emails = extractEmails(html);
    const best = pickBestEmail(emails, domain);
    if (best) return { email: best, source: url };
  }

  return { email: null, source: '' };
}
