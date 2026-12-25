import * as cheerio from 'cheerio';

const EMAIL_RE = /[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/g;
const JUNK_DOMAINS = new Set(['sentry.io', 'wixpress.com', 'example.com', 'yourdomain.com', 'domain.com', 'email.com']);
const FILE_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'ico', 'tiff', 'pdf', 'zip', 'mp4', 'mp3', 'woff', 'woff2']);

// Deduplicated priority list — tried in PARALLEL so count matters less than quality.
// Each fetch has a 4 s timeout; worst-case per domain ≈ 4 s (all miss) instead of
// 22 × 8 s = 176 s with the old sequential approach.
const CONTACT_PATHS = [
  '/contact', '/contact-us',
  '/write-for-us', '/guest-post', '/contribute',
  '/submit', '/about', '/about-us',
  '/authors', '/pitch',
];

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

async function fetchHtml(url: string, timeoutMs = 4000): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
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

// Decode Cloudflare email protection: data-cfemail attribute contains a hex-encoded email
function decodeCloudflareEmail(encoded: string): string | null {
  try {
    const r = parseInt(encoded.slice(0, 2), 16);
    let email = '';
    for (let i = 2; i < encoded.length; i += 2) {
      email += String.fromCharCode(parseInt(encoded.slice(i, i + 2), 16) ^ r);
    }
    return email.includes('@') ? email : null;
  } catch {
    return null;
  }
}

function extractEmails(html: string): string[] {
  const $ = cheerio.load(html);
  $('script, style, noscript').remove();

  const found: string[] = [];

  // 1. mailto: href links — most reliable source
  $('a[href^="mailto:"]').each((_, el) => {
    const href = $(el).attr('href') ?? '';
    const email = href.replace('mailto:', '').split('?')[0].trim();
    if (email.includes('@')) found.push(email);
  });

  // 2. Cloudflare email protection
  $('[data-cfemail]').each((_, el) => {
    const encoded = $(el).attr('data-cfemail') ?? '';
    const decoded = decodeCloudflareEmail(encoded);
    if (decoded) found.push(decoded);
  });

  // 3. Plain text emails in the remaining HTML
  const text = $.html();
  const plainEmails = text.match(EMAIL_RE) ?? [];
  found.push(...plainEmails);

  return cleanEmails(found);
}

function pickBestEmail(emails: string[], domain: string): string | null {
  if (!emails.length) return null;
  const preferred = ['contact', 'editor', 'info', 'hello', 'hi', 'write', 'contribute', 'guest', 'submit', 'pitch'];
  for (const prefix of preferred) {
    const match = emails.find((e) => e.startsWith(`${prefix}@`) || e.startsWith(`${prefix}.`));
    if (match) return match;
  }
  const domainMatch = emails.find((e) => e.endsWith(`@${domain}`) || e.endsWith(`.${domain}`));
  if (domainMatch) return domainMatch;
  return emails[0];
}

export interface ScrapeResult {
  email: string | null;
  source: string;
}

export async function scrapeContactEmail(baseUrl: string, domain: string): Promise<ScrapeResult> {
  const origin = (() => {
    try { return new URL(baseUrl).origin; } catch { return null; }
  })();
  if (!origin) return { email: null, source: '' };

  // Try the prospect URL first (may already be a /write-for-us page)
  const homepageHtml = await fetchHtml(baseUrl);
  if (homepageHtml) {
    const emails = extractEmails(homepageHtml);
    const best = pickBestEmail(emails, domain);
    if (best) return { email: best, source: baseUrl };
  }

  // Fire all paths in parallel — resolve to the first one that yields an email.
  // Worst-case wall-clock ≈ 4 s (all miss) vs. 22 × 8 s = 176 s sequentially.
  return new Promise((resolve) => {
    let settled = false;
    let pending = CONTACT_PATHS.length;

    for (const path of CONTACT_PATHS) {
      const url = `${origin}${path}`;
      fetchHtml(url).then((html) => {
        if (settled) return;
        pending--;
        if (html) {
          const best = pickBestEmail(extractEmails(html), domain);
          if (best) {
            settled = true;
            resolve({ email: best, source: url });
            return;
          }
        }
        if (pending === 0) resolve({ email: null, source: '' });
      });
    }
  });
}
