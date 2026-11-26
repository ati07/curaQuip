import 'server-only';

/**
 * Send a one-time password via sms.renflair.in.
 * Falls back to a console log when SMS_API_KEY is not set (local dev).
 */
export async function sendOtp(rawPhone: string, otp: string): Promise<void> {
  const api = process.env.SMS_API_KEY;

  // Strip country code (+91 / 91) and non-digits so the API receives 10 digits.
  const phone = rawPhone.replace(/\D/g, '').replace(/^91/, '');

  if (!api) {
    console.warn(`[sms] SMS_API_KEY not set — OTP not sent. Phone: ${phone}, OTP: ${otp}`);
    return;
  }

  const url = `https://sms.renflair.in/V1.php?API=${encodeURIComponent(api)}&PHONE=${phone}&OTP=${otp}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`[sms] HTTP ${res.status} from sms.renflair.in`);
  }

  const text = await res.text().catch(() => '');
  if (text) {
    try {
      const data = JSON.parse(text);
      if (data?.status === false || data?.error) {
        throw new Error(`[sms] Provider error: ${JSON.stringify(data)}`);
      }
    } catch (parseErr) {
      // Not JSON — provider returned a plain message; treat non-empty as success.
    }
  }
}
