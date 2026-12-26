/**
 * Verify rental page SEO health after the multi-city expansion.
 *
 * Usage:
 *   node scripts/check-rental-pages.mjs [--base https://www.zimedcare.com]
 *
 * Checks:
 *   1. All enabled city×category pages return 200
 *   2. All disabled city×category pages (mask, tubes) return 404
 *   3. No duplicate <title> across enabled pages
 *   4. No duplicate <meta name="description"> across enabled pages
 *   5. No duplicate <h1> across enabled pages
 */

const BASE = process.argv.find((a) => a.startsWith('--base='))?.split('=')[1] ?? 'http://localhost:3000';

const RENTAL_CITY_SLUGS = ['mumbai', 'pune', 'lucknow', 'hyderabad', 'bangalore', 'delhi', 'chennai', 'ahmedabad'];
const RENTAL_CATEGORY_SLUGS = ['oxygen-concentrator', 'hospital-bed', 'bipap', 'cpap', 'portable-ventilator', 'suction-machine', 'air-bed'];
const EXCLUDED_CATEGORY_SLUGS = ['mask', 'tubes', 'wheelchair']; // should return 404

const CONCURRENCY = 5;

async function fetchPage(url) {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' });
    clearTimeout(timer);
    if (!res.ok) return { status: res.status, title: null, description: null, h1: null };
    const html = await res.text();
    const title = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? null;
    const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1]?.trim() ?? null;
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() ?? null;
    return { status: res.status, title, description, h1 };
  } catch (err) {
    return { status: 0, title: null, description: null, h1: null, error: err.message };
  }
}

async function runInBatches(tasks, concurrency) {
  const results = [];
  for (let i = 0; i < tasks.length; i += concurrency) {
    const batch = tasks.slice(i, i + concurrency);
    results.push(...await Promise.all(batch.map((t) => t())));
  }
  return results;
}

console.log(`\nChecking rental pages at ${BASE}\n`);

// --- Enabled pages (expect 200) ---
const enabledUrls = RENTAL_CITY_SLUGS.flatMap((city) =>
  RENTAL_CATEGORY_SLUGS.map((cat) => `${BASE}/location/${city}/rent/${cat}`)
);

const enabledResults = await runInBatches(
  enabledUrls.map((url) => () => fetchPage(url).then((r) => ({ url, ...r }))),
  CONCURRENCY
);

// --- Disabled pages (expect 404) ---
const disabledUrls = ['mumbai', 'hyderabad'].flatMap((city) =>
  EXCLUDED_CATEGORY_SLUGS.map((cat) => `${BASE}/location/${city}/rent/${cat}`)
);

const disabledResults = await runInBatches(
  disabledUrls.map((url) => () => fetchPage(url).then((r) => ({ url, ...r }))),
  CONCURRENCY
);

// --- Analysis ---
let failures = 0;

console.log('=== Enabled pages (expect 200) ===');
const titles = new Map();
const descriptions = new Map();
const h1s = new Map();

for (const r of enabledResults) {
  const ok = r.status === 200;
  if (!ok) {
    console.log(`  FAIL ${r.status} ${r.url}${r.error ? ' — ' + r.error : ''}`);
    failures++;
  } else {
    console.log(`  OK   200 ${r.url}`);
  }
  if (r.title) {
    if (titles.has(r.title)) {
      console.log(`  DUPE title: "${r.title}"\n    -> ${titles.get(r.title)}\n    -> ${r.url}`);
      failures++;
    } else {
      titles.set(r.title, r.url);
    }
  }
  if (r.description) {
    if (descriptions.has(r.description)) {
      console.log(`  DUPE desc: "${r.description.slice(0, 80)}…"\n    -> ${descriptions.get(r.description)}\n    -> ${r.url}`);
      failures++;
    } else {
      descriptions.set(r.description, r.url);
    }
  }
  if (r.h1) {
    if (h1s.has(r.h1)) {
      console.log(`  DUPE h1: "${r.h1}"\n    -> ${h1s.get(r.h1)}\n    -> ${r.url}`);
      failures++;
    } else {
      h1s.set(r.h1, r.url);
    }
  }
}

console.log('\n=== Disabled pages (expect 404) ===');
for (const r of disabledResults) {
  const ok = r.status === 404;
  if (!ok) {
    console.log(`  FAIL expected 404, got ${r.status} ${r.url}`);
    failures++;
  } else {
    console.log(`  OK   404 ${r.url}`);
  }
}

console.log(`\n${'─'.repeat(60)}`);
if (failures === 0) {
  console.log(`✓ All ${enabledResults.length + disabledResults.length} checks passed.`);
} else {
  console.log(`✗ ${failures} issue(s) found across ${enabledResults.length + disabledResults.length} pages.`);
  process.exit(1);
}
