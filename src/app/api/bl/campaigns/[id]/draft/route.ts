import { prisma } from '@/lib/prisma';
import { handle, notFound } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';
import * as cheerio from 'cheerio';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const GOAL_CONTEXT: Record<string, string> = {
  guest_post:    'The goal is to pitch a guest post contribution to this website.',
  link_insert:   'The goal is to suggest adding a link to our website on a relevant page of theirs.',
  resource_page: 'The goal is to get our website listed on their resources or tools page.',
  broken_link:   'The goal is to suggest replacing a broken link on their site with our URL.',
};

async function fetchSiteSnippet(url: string): Promise<string> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Accept': 'text/html' },
    });
    clearTimeout(timer);
    if (!res.ok) return '';
    const html = await res.text();
    const $ = cheerio.load(html);
    $('script, style, noscript, header, footer, nav').remove();
    // Grab main content — prefer article/main, fall back to body
    const content = ($('article, main').first().text() || $('body').text())
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);
    return content;
  } catch {
    return '';
  }
}

function buildPrompt(params: {
  domain: string;
  title: string | null;
  siteSnippet: string;
  goal: string;
  keyword: string;
  template: string | null;
}): string {
  const { domain, title, siteSnippet, goal, keyword, template } = params;
  const goalCtx = GOAL_CONTEXT[goal] ?? goal;

  return `Write a cold outreach email for Zimedcare — a home healthcare equipment company in Mumbai (oxygen concentrators, CPAP/BiPAP, nebulizers).

TARGET WEBSITE: ${domain}
Page title: ${title ?? '(unknown)'}
${siteSnippet ? `Content: "${siteSnippet.slice(0, 400)}"` : ''}

GOAL: ${goalCtx}
KEYWORD: ${keyword}
${template ? `\nTEMPLATE (use as reference, don't copy):\n${template}` : ''}

WRITING STYLE — this is critical:
- Write like a real person, not a marketing email
- Use short, plain sentences — the kind you would type quickly
- Do NOT use fancy words: no "leverage", "synergy", "innovative", "comprehensive", "seamlessly", "foster", "elevate", "cutting-edge", "proactive", "utilize"
- Do NOT start with "I hope this email finds you well" or similar filler
- Do NOT use em dashes (—) or semicolons
- Vary sentence length — mix short and medium
- It is okay to be slightly informal, like you are emailing a colleague
- 120 to 160 words max
- Reference something real from their site to show you actually looked
- Sign off as: Ibrahim / Zimedcare\n+91 7977336546 — no placeholders
- One clear, easy call to action at the end

Output ONLY valid JSON, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;
}

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;

    const campaign = await prisma.bLCampaign.findUnique({ where: { id } });
    if (!campaign) return notFound('Campaign not found');

    // Only draft for prospects that have an email but no draft yet
    const prospects = await prisma.bLProspect.findMany({
      where: { campaignId: id, status: 'email_found' },
      include: { emails: { where: { type: 'outreach' } } },
    });

    const toDraft = prospects.filter((p) => p.emails.length === 0);

    if (!toDraft.length) {
      return { drafted: 0, message: 'No prospects ready for drafting (need email_found status with no existing draft).' };
    }

    let drafted = 0;
    let failed = 0;

    for (const prospect of toDraft) {
      try {
        const siteSnippet = await fetchSiteSnippet(prospect.url);

        const prompt = buildPrompt({
          domain: prospect.domain,
          title: prospect.title,
          siteSnippet,
          goal: campaign.goal,
          keyword: campaign.keyword,
          template: campaign.template,
        });

        const raw = await generateText(prompt, 'gemini');

        // Extract JSON — Gemini sometimes wraps in ```json fences
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error(`Gemini did not return JSON: ${raw.slice(0, 100)}`);
        const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
        const subject = parsed.subject;
        // Gemini sometimes returns &#10; (HTML entity) instead of real newlines
        const body = parsed.body.replace(/&#10;/g, '\n').replace(/&#13;/g, '');

        if (!subject || !body) throw new Error('Missing subject or body in Gemini response');

        await prisma.bLEmail.create({
          data: {
            prospectId: prospect.id,
            subject: subject.trim(),
            body: body.trim(),
            type: 'outreach',
          },
        });

        drafted++;
      } catch (err) {
        console.error(`[bl/draft] Failed for ${prospect.domain}:`, err);
        failed++;
      }
    }

    return { drafted, failed, total: toDraft.length };
  });
}
