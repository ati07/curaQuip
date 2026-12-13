import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import Anthropic from '@anthropic-ai/sdk';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.zimedcare.com').replace(/\/$/, '');

// ── Topic pool ────────────────────────────────────────────────────────────────
// Each entry has a title (used as the AI prompt topic), a category, and an
// Unsplash photo ID for the featured image.
type Topic = { title: string; category: string; imageId: string };

const TOPICS: Topic[] = [
  { title: 'Nebulizer for Home Use in India — Types, Prices & How to Choose', category: 'Equipment Guide', imageId: '1584820927498-cfe5211fd8bf' },
  { title: 'Suction Machine at Home — When You Need One and How to Use It Safely', category: 'Patient Care', imageId: '1559757148-5c350d0d3c56' },
  { title: 'Pulse Oximeter Readings Explained — What SpO₂ Numbers Mean for Home Oxygen Patients', category: 'Health Tips', imageId: '1576091160399-112ba8d25d1d' },
  { title: 'Wheelchair on Rent in Mumbai — Types, Prices and Same-Day Delivery', category: 'Equipment Guide', imageId: '1532938911079-1b06ac7ceec7' },
  { title: 'Anti-Decubitus Air Mattress — Preventing Pressure Sores in Bedridden Patients at Home', category: 'Patient Care', imageId: '1581056771107-24ca5f033842' },
  { title: 'Managing COPD at Home in India — Devices, Daily Routine and Warning Signs', category: 'COPD & Respiratory', imageId: '1559757148-5c350d0d3c56' },
  { title: 'Portable vs Stationary Oxygen Concentrator — Which to Choose for Travel and Home Use', category: 'COPD & Respiratory', imageId: '1645273474732-8fd9c63a148f' },
  { title: 'Hospital Bed on Rent in Pune — Fowler, Electric and Full-Electric Types Compared', category: 'Equipment Guide', imageId: '1581056771107-24ca5f033842' },
  { title: 'Breathing Exercises for COPD Patients — Pursed Lip and Diaphragmatic Techniques', category: 'Health Tips', imageId: '1559757148-5c350d0d3c56' },
  { title: 'Oxygen Cylinder vs Oxygen Concentrator for Home Use in India — Full Comparison', category: 'COPD & Respiratory', imageId: '1645273474732-8fd9c63a148f' },
  { title: 'Sleep Apnea Diagnosis in India — Symptoms, Sleep Study and Treatment Path', category: 'Sleep Health', imageId: '1552650272-b8a34e21bc4b' },
  { title: 'Medical Equipment on Rent in Pune — Oxygen Concentrators, Beds and Wheelchairs', category: 'Equipment Guide', imageId: '1614101062781-09a8dfb90dce' },
  { title: 'CPAP Mask Types in India — Nasal, Full Face and Nasal Pillow Compared', category: 'Sleep Health', imageId: '1552650272-b8a34e21bc4b' },
  { title: 'Tracheostomy Home Care — Suction Machine Use and Daily Caregiver Routine', category: 'Patient Care', imageId: '1576091160399-112ba8d25d1d' },
  { title: 'Post-Surgery Room Setup at Home — Equipment, Space Planning and Caregiver Checklist', category: 'Patient Care', imageId: '1581056771107-24ca5f033842' },
];

function pickTopic(weekNumber: number): Topic {
  return TOPICS[weekNumber % TOPICS.length];
}

function getWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  return Math.floor((now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function readingTime(content: string): string {
  return `${Math.ceil(content.split(/\s+/).length / 200)} min read`;
}

function unsplashUrl(id: string): string {
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;
}

// ── Types ─────────────────────────────────────────────────────────────────────
interface HowToStep { name: string; text: string }
interface GeneratedPost {
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  category: string;
  faqs: Array<{ question: string; answer: string }>;
  howTo: { name: string; description: string; step: HowToStep[] } | null;
  seoTitle: string;
  seoDescription: string;
}

// ── AI generation ─────────────────────────────────────────────────────────────
async function generateBlogPost(topic: Topic): Promise<GeneratedPost | null> {
  const model = process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-4-5-20251001';
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const prompt = `You are writing a blog article for Zimedcare (zimedcare.com) — a home medical equipment service in India providing rental, repair, and purchase of oxygen concentrators, CPAP/BiPAP, hospital beds, wheelchairs, and related devices across Mumbai, Pune, and Lucknow.

TOPIC: "${topic.title}"

REQUIREMENTS:
- Length: 1,200–1,500 words
- Audience: Indian home patients, family caregivers, and small clinics
- Tone: warm, clinical, trustworthy — like a knowledgeable care coordinator
- Mention Zimedcare naturally 2–3 times with CTAs to call +91 7977336546
- Include cities: Mumbai, Pune, Lucknow (wherever relevant)
- All prices must carry the anchor "(December 2026 prices)"

STRUCTURE (follow exactly):
1. First sentence must be a declarative factual statement — NOT "If you..." or "When you..." — start with the subject entity defined
2. Immediately after the intro paragraph: a Key Takeaways blockquote (use > **Key Takeaways** markdown, 4–5 bullet points, each self-contained)
3. Use ## for section headings throughout
4. Include at least one Markdown comparison table where appropriate
5. If the topic has a step-based process (how to choose, how to set up, how to rent, how to do), write a numbered step section (1. 2. 3. etc.) with bolded step names
6. End with a brief CTA paragraph mentioning Zimedcare and +91 7977336546

GENERATE exactly this JSON (no markdown wrapper, no extra text):
{
  "title": "<SEO title with year 2026, max 70 chars>",
  "excerpt": "<2-sentence summary, 140-160 chars total>",
  "content": "<full article markdown — use \\n for newlines>",
  "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>", "<tag5>"],
  "category": "${topic.category}",
  "faqs": [
    {"question": "<question>", "answer": "<detailed answer, 50-80 words>"},
    {"question": "<question>", "answer": "<detailed answer>"},
    {"question": "<question>", "answer": "<detailed answer>"},
    {"question": "<question>", "answer": "<detailed answer>"},
    {"question": "<question>", "answer": "<detailed answer>"}
  ],
  "howTo": <if the article has a numbered step section, output: {"name": "<HowTo name>", "description": "<one sentence>", "step": [{"name": "<step name>", "text": "<step text, 30-50 words>"}, ...]}; otherwise output null>,
  "seoTitle": "<title tag, 50-60 chars>",
  "seoDescription": "<meta description, 145-160 chars>"
}`;

  try {
    const msg = await client.messages.create({
      model,
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const block = msg.content[0];
    if (block.type !== 'text') return null;

    // Extract JSON — handle markdown code fences if the model wraps it
    const raw = block.text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]) as GeneratedPost;
    if (!parsed.title || !parsed.content) return null;

    // Sanitise newline escapes some models emit literally
    parsed.content = parsed.content.replace(/\\n/g, '\n').replace(/\\r/g, '').trim();
    parsed.excerpt = parsed.excerpt.replace(/\\n/g, ' ').trim();

    return parsed;
  } catch (err) {
    console.error('[weekly-blog] generation error:', err);
    return null;
  }
}

// ── Main runner ───────────────────────────────────────────────────────────────
export async function runWeeklyBlog(): Promise<{ ok: boolean; slug?: string; skipped?: boolean; error?: string }> {
  // Only run on Mondays (day 1)
  if (new Date().getDay() !== 1) return { ok: true, skipped: true };

  const topic = pickTopic(getWeekNumber());
  const baseSlug = slugify(topic.title);

  // Skip if this topic's slug already exists
  const existing = await prisma.blogPost.findUnique({ where: { slug: baseSlug } });
  if (existing) return { ok: true, skipped: true, slug: baseSlug };

  const generated = await generateBlogPost(topic);
  if (!generated) return { ok: false, error: 'AI generation failed' };

  // Use the AI title's slug if it differs meaningfully, fall back to topic slug
  const aiSlug = slugify(generated.title);
  const finalSlug = aiSlug.length >= 20 ? aiSlug : baseSlug;

  // Guard against AI slug collision too
  const aiSlugExists = finalSlug !== baseSlug
    ? await prisma.blogPost.findUnique({ where: { slug: finalSlug } })
    : null;
  if (aiSlugExists) return { ok: true, skipped: true, slug: finalSlug };

  const today = new Date().toISOString().split('T')[0];
  const postData = {
    id: `blog-${Date.now()}`,
    title: generated.title,
    slug: finalSlug,
    excerpt: generated.excerpt,
    content: generated.content,
    featuredImage: unsplashUrl(topic.imageId),
    author: {
      name: 'Atiurrahman',
      role: 'Home Healthcare Specialist',
      bio: 'Atiurrahman is the founder of Zimedcare by Madina Medical Services, a home medical equipment provider serving Mumbai, Pune, and Lucknow with certified biomedical technicians and 24/7 equipment support.',
    },
    category: generated.category,
    tags: generated.tags,
    readingTime: readingTime(generated.content),
    publishedAt: today,
    status: 'draft' as const,
    seo: {
      metaTitle: generated.seoTitle,
      metaDescription: generated.seoDescription,
      canonicalUrl: `${SITE_URL}/blog/${finalSlug}`,
    },
    faqs: generated.faqs,
    ...(generated.howTo ? { howTo: generated.howTo } : {}),
  };

  await prisma.blogPost.create({
    data: {
      id: postData.id,
      slug: finalSlug,
      status: postData.status,
      isMockData: false,
      data: JSON.parse(JSON.stringify(postData)),
      publishedAt: new Date(postData.publishedAt),
    },
  });

  return { ok: true, slug: finalSlug };
}

// ── Route handlers ────────────────────────────────────────────────────────────
export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(() => runWeeklyBlog());
}

// POST: manual trigger from admin dashboard
export async function POST() {
  return handle(() => runWeeklyBlog());
}
