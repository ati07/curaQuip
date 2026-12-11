import { GoogleGenerativeAI } from '@google/generative-ai';
import Anthropic from '@anthropic-ai/sdk';

// Models are read from env vars so you can swap without redeploying.
// Set these in Vercel / .env:
//   GEMINI_MODEL=gemini-3.5-flash-lite
//   GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
//   ANTHROPIC_MODEL=claude-haiku-4-5-20251001
//   ANTHROPIC_FALLBACK_MODEL=claude-haiku-4-5-20251001

// ── Gemini rate limiter ────────────────────────────────────────────────────────
// Gemini free tier limit: 15 RPM. We enforce 1 call per 5 s = 12 RPM max,
// leaving a 3-call buffer. This prevents 429s when the cron fires many drafts
// and eligibility checks in rapid succession.
const GEMINI_MIN_INTERVAL_MS = 5_000; // 5 seconds between calls = 12 RPM
let lastGeminiCallAt = 0;

async function throttleGemini(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastGeminiCallAt;
  if (elapsed < GEMINI_MIN_INTERVAL_MS) {
    await new Promise((r) => setTimeout(r, GEMINI_MIN_INTERVAL_MS - elapsed));
  }
  lastGeminiCallAt = Date.now();
}

function geminiModels(): string[] {
  const primary = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const fallback = process.env.GEMINI_FALLBACK_MODEL?.trim() || 'gemini-3.1-flash-lite';
  return primary === fallback ? [primary] : [primary, fallback];
}

function anthropicModels(): string[] {
  const primary = process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-4-5-20251001';
  const fallback = process.env.ANTHROPIC_FALLBACK_MODEL?.trim() || 'claude-haiku-4-5-20251001';
  return primary === fallback ? [primary] : [primary, fallback];
}

function isExhausted(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate_limit') ||
    msg.includes('rate limit') ||
    msg.includes('overloaded') ||
    msg.includes('too many requests')
  );
}

async function callGemini(model: string, prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');
  await throttleGemini();
  const genAI = new GoogleGenerativeAI(apiKey);
  try {
    const result = await genAI.getGenerativeModel({ model }).generateContent(prompt);
    return result.response.text().trim();
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error(typeof err === 'string' ? err : JSON.stringify(err));
  }
}

async function callAnthropic(model: string, prompt: string): Promise<string> {
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const msg = await client.messages.create({
    model,
    max_tokens: 300,
    messages: [{ role: 'user', content: prompt }],
  });
  const block = msg.content[0];
  if (block.type !== 'text') throw new Error('Unexpected Anthropic response type');
  return block.text.trim();
}

/** Generate text using the configured provider, falling back on quota exhaustion. */
export async function generateText(prompt: string, provider: string): Promise<string> {
  const models = provider === 'anthropic' ? anthropicModels() : geminiModels();
  const caller = provider === 'anthropic' ? callAnthropic : callGemini;

  let lastErr: unknown;
  for (const model of models) {
    try {
      const text = await caller(model, prompt);
      return text;
    } catch (err) {
      lastErr = err;
      if (isExhausted(err)) {
        console.warn(`[gbp-ai] ${provider}/${model} exhausted — trying next model`);
        continue;
      }
      // Non-quota error (bad API key, network, etc.) — don't retry
      throw err;
    }
  }

  throw lastErr;
}

/** Returns the active model names (for display in admin dashboard). */
export function getActiveModels() {
  return {
    gemini: {
      primary: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
      fallback: process.env.GEMINI_FALLBACK_MODEL?.trim() || 'gemini-3.1-flash-lite',
    },
    anthropic: {
      primary: process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-4-5-20251001',
      fallback: process.env.ANTHROPIC_FALLBACK_MODEL?.trim() || 'claude-haiku-4-5-20251001',
    },
  };
}
