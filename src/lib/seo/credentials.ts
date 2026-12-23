import { GoogleAuth } from 'google-auth-library';

let _auth: GoogleAuth | null = null;

/** Returns a shared GoogleAuth instance loaded from GOOGLE_SA_JSON (base64) env var. */
export function getGoogleAuth(): GoogleAuth {
  if (_auth) return _auth;

  const b64 = process.env.GOOGLE_SA_JSON;
  if (!b64) throw new Error('GOOGLE_SA_JSON is not set. Add the base64-encoded service account JSON to .env');

  const json = JSON.parse(Buffer.from(b64, 'base64').toString('utf8'));

  _auth = new GoogleAuth({
    credentials: json,
    scopes: [
      'https://www.googleapis.com/auth/analytics.readonly',
      'https://www.googleapis.com/auth/webmasters.readonly',
    ],
  });

  return _auth;
}
