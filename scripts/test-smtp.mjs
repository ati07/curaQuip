import { readFileSync } from 'fs';
import { resolve } from 'path';

// Load .env manually
const envPath = resolve(process.cwd(), '.env');
const envText = readFileSync(envPath, 'utf8');
for (const line of envText.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq < 0) continue;
  const k = trimmed.slice(0, eq).trim();
  const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
  if (!process.env[k]) process.env[k] = v;
}

const token = process.env.HOSTINGER_SMTP_PASSWORD;
const mailboxId = process.env.HOSTINGER_MAILBOX_ID;
const fromEmail = process.env.OUTREACH_FROM_EMAIL || 'info@zimedcare.com';
const fromName = process.env.OUTREACH_FROM_NAME || 'Atiur | Zimedcare';
const API_BASE = 'https://api.mail.hostinger.com/api/v1/mailboxes';

if (!token) {
  console.error('HOSTINGER_SMTP_PASSWORD not set in .env');
  process.exit(1);
}

// Step 1: list mailboxes to find the resource ID
console.log('Fetching mailbox list...');
const listRes = await fetch(API_BASE, {
  headers: { Authorization: `Bearer ${token}` },
});
if (!listRes.ok) {
  console.error(`List mailboxes failed: ${listRes.status} ${await listRes.text()}`);
  process.exit(1);
}
const mailboxes = await listRes.json();
console.log('\nMailboxes:');
console.log(JSON.stringify(mailboxes, null, 2));

// Try to find the resource ID matching fromEmail
const found = Array.isArray(mailboxes)
  ? mailboxes.find(m => (m.address ?? m.email ?? '').toLowerCase() === fromEmail.toLowerCase())
  : null;

if (found) {
  const rid = found.id ?? found.resourceId ?? found.mailboxResourceId;
  console.log(`\n✓ Found mailbox for ${fromEmail}: resourceId = ${rid}`);
  console.log(`  Add to .env and Vercel: HOSTINGER_MAILBOX_ID=${rid}`);
} else {
  console.log(`\nCould not auto-detect resourceId for ${fromEmail} — check the list above`);
}

// Step 2: send test email if mailboxId is already set
if (!mailboxId) {
  console.log('\nSet HOSTINGER_MAILBOX_ID in .env then run again to send a test email.');
  process.exit(0);
}

console.log(`\nSending test email via mailbox ${mailboxId} ...`);
const sendRes = await fetch(`${API_BASE}/${mailboxId}/send`, {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    to: [fromEmail],
    displayName: fromName,
    subject: 'Hostinger API test — Zimedcare AI reply channel',
    text: 'If you see this, the Hostinger Email API is working.\n\nThis is the channel used for AI reply emails.',
    html: '<p>If you see this, the Hostinger Email API is working.</p><p>This is the channel used for AI reply emails.</p>',
  }),
});

if (sendRes.status === 204) {
  console.log(`✓ Test email accepted (204) — check inbox at ${fromEmail}`);
} else {
  const body = await sendRes.text();
  console.error(`✗ Send failed: ${sendRes.status} ${body}`);
}
