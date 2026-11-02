/**
 * Server-only WhatsApp admin alerts via CallMeBot (https://www.callmebot.com).
 *
 * CallMeBot is a free, best-effort relay that can only message numbers which
 * have opted in by sending its bot an activation phrase and receiving a personal
 * API key. That makes it suitable for pinging the store's OWN admin number(s) —
 * never for messaging customers. Plain `fetch`, no SDK, mirroring the Resend and
 * Razorpay helpers.
 *
 * Config (both required, else this no-ops like the email dev fallback):
 *   CALLMEBOT_PHONE   the admin WhatsApp number in international format, e.g.
 *                     917977336546 (no +, no spaces).
 *   CALLMEBOT_APIKEY  the key CallMeBot returns after the one-time opt-in.
 */
import 'server-only';

/**
 * Send a plain-text WhatsApp message to the configured admin number. Resolves
 * silently when unconfigured, and throws on a provider error so the caller's
 * try/catch can log it without the failure escaping.
 */
export async function sendAdminWhatsApp(text: string): Promise<void> {
  const phone = process.env.CALLMEBOT_PHONE?.trim();
  const apiKey = process.env.CALLMEBOT_APIKEY?.trim();

  if (!phone || !apiKey) {
    // Unconfigured — surface the message in the logs instead of sending.
    console.warn(`[whatsapp] CALLMEBOT_PHONE/CALLMEBOT_APIKEY not set — WhatsApp not sent.\n  ${text}`);
    return;
  }

  const url =
    `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}` +
    `&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url);
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`WhatsApp send failed (${res.status}): ${detail}`);
  }
}
