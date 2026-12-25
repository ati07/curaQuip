import * as cheerio from 'cheerio';
import { generateText } from '@/lib/gbp-ai';

const GOAL_CONTEXT: Record<string, string> = {
  guest_post:    'The goal is to pitch a guest post contribution to this website.',
  link_insert:   'The goal is to suggest adding a link to our website on a relevant page of theirs.',
  resource_page: 'The goal is to get our website listed on their resources or tools page.',
  broken_link:   'The goal is to suggest replacing a broken link on their site with our URL.',
};

export async function fetchSiteSnippet(url: string): Promise<string> {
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
    return ($('article, main').first().text() || $('body').text())
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);
  } catch {
    return '';
  }
}

function isWarm(template: string | null): boolean {
  if (!template) return false;
  const t = template.toLowerCase();
  return t.includes('you link') || t.includes('i noticed you linked') || t.includes('already link');
}

export function buildDraftPrompt(params: {
  domain: string;
  title: string | null;
  siteSnippet: string;
  goal: string;
  keyword: string;
  template: string | null;
}): string {
  const { domain, title, siteSnippet, goal, keyword, template } = params;

  if (isWarm(template)) {
    return `Write a warm link-insert outreach email for Zimedcare — a home medical equipment company in Mumbai offering rental, sale, and repair of oxygen concentrators, CPAP/BiPAP, nebulizers, wheelchairs, and more.

TARGET WEBSITE: ${domain}
Page title: ${title ?? '(unknown)'}
${siteSnippet ? `Content snippet: "${siteSnippet.slice(0, 400)}"` : ''}

CONTEXT (the relationship — use this to personalise): ${template ?? ''}

WRITING RULES — follow exactly:
- This is a WARM email: they already link to our competitor. Skip all introductions about what home medical equipment is.
- Open by naming the competitor link you spotted (use the competitor domain from the context above)
- Pitch Zimedcare as a good companion listing — "alongside them", NOT "instead of them"
- 70 to 100 words total — shorter is better here
- Write like a real person: short sentences, plain words
- Forbidden words: leverage, synergy, innovative, comprehensive, seamlessly, foster, elevate, cutting-edge, proactive, utilize
- Do NOT open with "I hope this finds you well" or any filler
- No em dashes (—) and no semicolons
- Sign off exactly as: Ibrahim / Zimedcare\\n+91 7977336546
- End with a single direct ask: "Would you consider adding us?"

Output ONLY valid JSON, no markdown fences, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;
  }

  // Cold outreach
  const goalCtx = GOAL_CONTEXT[goal] ?? goal;
  return `Write a cold outreach email for Zimedcare — a home medical equipment company in Mumbai offering rental, sale, and repair of oxygen concentrators, CPAP/BiPAP, nebulizers, wheelchairs, and more.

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
- Sign off as: Ibrahim / Zimedcare\\n+91 7977336546 — no placeholders
- One clear, easy call to action at the end

Output ONLY valid JSON, no extra text:
{"subject":"<subject line>","body":"<email body — use \\n for line breaks>"}`;
}

export interface DraftResult {
  subject: string;
  body: string;
}

export async function generateDraft(params: {
  domain: string;
  title: string | null;
  url: string;
  goal: string;
  keyword: string;
  template: string | null;
}): Promise<DraftResult> {
  const siteSnippet = await fetchSiteSnippet(params.url);

  const prompt = buildDraftPrompt({
    domain: params.domain,
    title: params.title,
    siteSnippet,
    goal: params.goal,
    keyword: params.keyword,
    template: params.template,
  });

  const raw = await generateText(prompt, 'gemini');

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error(`Gemini did not return JSON: ${raw.slice(0, 100)}`);
  const parsed = JSON.parse(jsonMatch[0]) as { subject: string; body: string };
  const subject = parsed.subject?.trim();
  const body = parsed.body?.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
  if (!subject || !body) throw new Error('Missing subject or body in Gemini response');
  return { subject, body };
}
