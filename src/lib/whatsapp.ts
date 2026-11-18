/**
 * Server-only WhatsApp messaging via Meta WhatsApp Business Cloud API.
 *
 * All messages are sent FROM the registered business number
 * (WHATSAPP_PHONE_NUMBER_ID) using pre-approved message templates.
 * Template messages work any time — no 24-hour session window required.
 *
 * Required env vars (all server-only, never exposed to the browser):
 *   WHATSAPP_PHONE_NUMBER_ID  — the numeric ID from Meta App → WhatsApp → API Setup
 *   WHATSAPP_ACCESS_TOKEN     — permanent System User token from Meta Business Manager
 *   WHATSAPP_ADMIN_PHONE      — destination for admin alerts, international format,
 *                               no + or spaces e.g. 919876543210
 *
 * When any var is missing this module no-ops and logs a warning, matching the
 * behaviour of the email/Razorpay helpers in dev.
 */
import 'server-only';

const GRAPH_API = 'https://graph.facebook.com/v21.0';

/** Normalise an Indian mobile number to international format without +.
 *  Accepts: 9876543210, 09876543210, +919876543210, 919876543210 */
function normalisePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 11) return '91' + digits.slice(1);
  if (digits.length === 10) return '91' + digits;
  return digits;
}

interface TemplateComponent {
  type: 'body';
  parameters: { type: 'text'; text: string }[];
}

/**
 * Send a WhatsApp template message to any number.
 *
 * @param to           Recipient phone — any common Indian format is accepted.
 * @param templateName Exact name of the approved template in WhatsApp Manager.
 * @param bodyParams   Ordered list of values for {{1}}, {{2}}, … in the template body.
 * @param languageCode Template language code, defaults to "en".
 */
export async function sendWhatsAppTemplate(
  to: string,
  templateName: string,
  bodyParams: string[],
  languageCode = 'en',
): Promise<void> {
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();

  if (!phoneNumberId || !accessToken) {
    console.warn(
      `[whatsapp] WHATSAPP_PHONE_NUMBER_ID/WHATSAPP_ACCESS_TOKEN not set — message not sent.\n  template=${templateName} to=${to}`,
    );
    return;
  }

  const components: TemplateComponent[] = bodyParams.length
    ? [
        {
          type: 'body',
          parameters: bodyParams.map((text) => ({ type: 'text', text })),
        },
      ]
    : [];

  const payload = {
    messaging_product: 'whatsapp',
    to: normalisePhone(to),
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      ...(components.length && { components }),
    },
  };

  const res = await fetch(`${GRAPH_API}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(
      `[whatsapp] Template send failed (${res.status}): ${JSON.stringify(detail)}`,
    );
  }
}

/**
 * Send an admin alert to WHATSAPP_ADMIN_PHONE using the `admin_alert` template.
 *
 * Template body (create this in WhatsApp Manager):
 *   Name: admin_alert  |  Category: UTILITY  |  Body: {{1}}
 */
export async function sendAdminWhatsApp(text: string): Promise<void> {
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE?.trim();

  if (!adminPhone) {
    console.warn(`[whatsapp] WHATSAPP_ADMIN_PHONE not set — admin alert not sent.\n  ${text}`);
    return;
  }

  await sendWhatsAppTemplate(adminPhone, 'admin_alert', [text]);
}
