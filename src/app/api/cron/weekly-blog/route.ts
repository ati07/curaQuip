import { prisma } from '@/lib/prisma';
import { handle, unauthorized } from '@/lib/api-helpers';
import { generateText } from '@/lib/gbp-ai';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

// Rotating topic pool for Zimedcare — covers respiratory + home healthcare
const TOPICS = [
  'How to Choose the Right Oxygen Concentrator for Home Use in India',
  'CPAP vs BiPAP: Which Machine Is Right for Sleep Apnea Patients?',
  'Home Oxygen Therapy: A Complete Guide for Patients and Caregivers',
  'Nebulizer vs Inhaler: When to Use Each for Asthma and COPD',
  'Setting Up a Home ICU: Equipment Checklist for Post-Surgery Recovery',
  'Suction Machine for Home Care: Everything You Need to Know',
  'Pulse Oximeter Readings: What They Mean and When to Worry',
  'Wheelchair Selection Guide: Manual vs Electric for Indian Homes',
  'Air Mattress for Bedridden Patients: Preventing Pressure Sores',
  'Hospital Bed Rental vs Purchase: What Indian Families Should Know',
  'Breathing Exercises to Improve Lung Capacity at Home',
  'Managing COPD at Home: Devices, Routine, and Lifestyle Changes',
];

function pickTopic(weekNumber: number): string {
  return TOPICS[weekNumber % TOPICS.length];
}

function getWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  return Math.floor((now.getTime() - start.getTime()) / (7 * 24 * 60 * 60 * 1000));
}

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function readingTime(content: string): string {
  const words = content.split(/\s+/).length;
  return `${Math.ceil(words / 200)} min read`;
}

function cleanBody(raw: string): string {
  return raw.replace(/&#10;/g, '\n').replace(/&#13;/g, '').trim();
}

interface GeneratedPost {
  title: string;
  excerpt: string;
  content: string;
  tags: string[];
  category: string;
  faqs: Array<{ question: string; answer: string }>;
  seoTitle: string;
  seoDescription: string;
}

async function generateBlogPost(topic: string): Promise<GeneratedPost | null> {
  const prompt = `Write a comprehensive, SEO-optimised blog post for Zimedcare — Mumbai's leading provider of home healthcare equipment (oxygen concentrators, CPAP/BiPAP, nebulizers, wheelchairs, hospital beds).

TOPIC: "${topic}"

REQUIREMENTS:
- Length: 900–1200 words
- Audience: Indian patients, caregivers, and families researching home healthcare
- Tone: informative, compassionate, practical — not salesy
- Structure: clear ## headings, short paragraphs
- Naturally mention Zimedcare once mid-article (e.g. "Available from providers like Zimedcare in Mumbai")
- Include 2–3 FAQs at the end

OUTPUT: Valid JSON only, no extra text, use \\n for line breaks:
{
  "title": "<SEO-friendly title>",
  "excerpt": "<2-sentence meta description, 150-160 chars>",
  "content": "<full article, ## headings, \\n for newlines>",
  "tags": ["<tag1>", "<tag2>", "<tag3>", "<tag4>"],
  "category": "<one of: Health Tips, Equipment Guide, Patient Care, COPD & Respiratory, Sleep Health>",
  "faqs": [{"question":"<q>","answer":"<a>"},{"question":"<q>","answer":"<a>"}],
  "seoTitle": "<title tag, 50-60 chars>",
  "seoDescription": "<meta description, 150-160 chars>"
}`;

  try {
    const raw = await generateText(prompt, 'gemini');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as GeneratedPost;
    if (!parsed.title || !parsed.content) return null;
    parsed.content = cleanBody(parsed.content);
    parsed.excerpt = cleanBody(parsed.excerpt);
    return parsed;
  } catch {
    return null;
  }
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return unauthorized('Invalid cron secret');
  }
  return handle(() => runWeeklyBlog());
}

// POST: manual trigger from admin (no auth needed beyond proxy middleware)
export async function POST() {
  return handle(() => runWeeklyBlog());
}

export async function runWeeklyBlog(): Promise<{ ok: boolean; slug?: string; skipped?: boolean; error?: string }> {
  // Only run on Mondays (day 1) — called daily from the main cron
  const dayOfWeek = new Date().getDay();
  if (dayOfWeek !== 1) {
    return { ok: true, skipped: true };
  }

  const topic = pickTopic(getWeekNumber());
  const baseSlug = slugify(topic);

  // Skip if we already generated a post with this slug this week
  const existing = await prisma.blogPost.findUnique({ where: { slug: baseSlug } });
  if (existing) {
    return { ok: true, skipped: true, slug: baseSlug };
  }

  const generated = await generateBlogPost(topic);
  if (!generated) {
    return { ok: false, error: 'AI generation failed' };
  }

  const today = new Date().toISOString().split('T')[0];
  const post = {
    id: `blog-${Date.now()}`,
    title: generated.title,
    slug: baseSlug,
    excerpt: generated.excerpt,
    content: generated.content,
    featuredImage: '/images/blog/default-healthcare.jpg',
    author: {
      name: 'Atiur Rahman',
      role: 'Home Healthcare Specialist',
      bio: "Atiur is a home healthcare specialist at Zimedcare, Mumbai's leading provider of oxygen concentrators and respiratory equipment.",
    },
    category: generated.category,
    tags: generated.tags,
    readingTime: readingTime(generated.content),
    publishedAt: today,
    status: 'draft' as const,
    seo: {
      title: generated.seoTitle,
      description: generated.seoDescription,
      keywords: generated.tags,
    },
    faqs: generated.faqs,
  };

  await prisma.blogPost.create({
    data: {
      id: post.id,
      slug: post.slug,
      status: post.status,
      isMockData: false,
      data: JSON.parse(JSON.stringify(post)),
      publishedAt: new Date(post.publishedAt),
    },
  });

  return { ok: true, slug: post.slug };
}
