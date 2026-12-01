export interface GeoInfo {
  city?: string;
  region?: string;
  country?: string;
  ip?: string;
}

export function getGeoFromRequest(req: Request): GeoInfo {
  const h = req.headers;
  const rawCity = h.get('x-vercel-ip-city');
  return {
    city: rawCity ? decodeURIComponent(rawCity) : undefined,
    region: h.get('x-vercel-ip-region') ?? undefined,
    country: h.get('x-vercel-ip-country') ?? undefined,
    ip: (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined,
  };
}
