import { prisma } from '@/lib/prisma';

const GBP_API = 'https://mybusiness.googleapis.com/v4';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

export const GBP_SCOPES = [
  'https://www.googleapis.com/auth/business.manage',
].join(' ');

// ── OAuth helpers ──────────────────────────────────────────────────────────────

export function getOAuthUrl(redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: GBP_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

export async function exchangeCode(code: string, redirectUri: string) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });
  if (!res.ok) throw new Error(`Token exchange failed: ${await res.text()}`);
  return res.json() as Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
  }>;
}

export async function refreshAccessToken(refreshToken: string) {
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      refresh_token: refreshToken,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`Token refresh failed: ${await res.text()}`);
  return res.json() as Promise<{ access_token: string; expires_in: number }>;
}

// ── Token management ───────────────────────────────────────────────────────────

/** Returns a valid access token, refreshing if expired. */
export async function getValidToken(): Promise<string> {
  const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
  if (!conn) throw new Error('GBP not connected');

  if (conn.expiresAt > new Date()) return conn.accessToken;

  const { access_token, expires_in } = await refreshAccessToken(conn.refreshToken);
  await prisma.gBPConnection.update({
    where: { id: 'default' },
    data: {
      accessToken: access_token,
      expiresAt: new Date(Date.now() + expires_in * 1000),
    },
  });
  return access_token;
}

// ── GBP API calls ──────────────────────────────────────────────────────────────

async function gbpFetch(path: string, options: RequestInit = {}) {
  const token = await getValidToken();
  const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
  if (!conn) throw new Error('GBP not connected');

  const url = path.startsWith('http') ? path : `${GBP_API}/${conn.locationId}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  if (!res.ok) throw new Error(`GBP API error ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function listAccounts(token: string) {
  const res = await fetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(`List accounts failed: ${await res.text()}`);
  return res.json() as Promise<{ accounts: { name: string; accountName: string }[] }>;
}

export async function listLocations(token: string, accountId: string) {
  const res = await fetch(
    `https://mybusinessbusinessinformation.googleapis.com/v1/${accountId}/locations?readMask=name,title`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!res.ok) throw new Error(`List locations failed: ${await res.text()}`);
  return res.json() as Promise<{ locations: { name: string; title: string }[] }>;
}

export async function listReviews() {
  return gbpFetch('/reviews?pageSize=50') as Promise<{
    reviews: GBPReview[];
    totalReviewCount: number;
    averageRating: number;
  }>;
}

export async function replyToReview(reviewId: string, comment: string) {
  const conn = await prisma.gBPConnection.findUnique({ where: { id: 'default' } });
  if (!conn) throw new Error('GBP not connected');
  return gbpFetch(`/${conn.locationId}/reviews/${reviewId}/reply`, {
    method: 'PUT',
    body: JSON.stringify({ comment }),
  });
}

export async function createPost(summary: string, photoUrl?: string) {
  const body: Record<string, unknown> = {
    languageCode: 'en',
    summary,
    topicType: 'STANDARD',
  };
  if (photoUrl) {
    body.media = [{ mediaFormat: 'PHOTO', sourceUrl: photoUrl }];
  }
  return gbpFetch('/localPosts', { method: 'POST', body: JSON.stringify(body) });
}

export async function publishPhoto(sourceUrl: string) {
  return gbpFetch('/media', {
    method: 'POST',
    body: JSON.stringify({
      mediaFormat: 'PHOTO',
      locationAssociation: { category: 'ADDITIONAL' },
      sourceUrl,
    }),
  });
}

// ── Types ──────────────────────────────────────────────────────────────────────

export interface GBPReview {
  name: string;
  reviewId: string;
  reviewer: { displayName: string; profilePhotoUrl?: string };
  starRating: 'ONE' | 'TWO' | 'THREE' | 'FOUR' | 'FIVE';
  comment?: string;
  createTime: string;
  updateTime: string;
  reviewReply?: { comment: string; updateTime: string };
}

export const STAR_MAP: Record<GBPReview['starRating'], number> = {
  ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5,
};
