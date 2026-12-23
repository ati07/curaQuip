import { BetaAnalyticsDataClient } from '@google-analytics/data';
import { getGoogleAuth } from './credentials';

let _client: BetaAnalyticsDataClient | null = null;

function getClient(): BetaAnalyticsDataClient {
  if (!_client) {
    const auth = getGoogleAuth();
    _client = new BetaAnalyticsDataClient({ auth } as never);
  }
  return _client;
}

export interface Ga4Row { [key: string]: string | number }

/** Organic-only filter: sessionSource=google AND sessionMedium=organic */
export function organicFilter() {
  return {
    andGroup: {
      expressions: [
        { filter: { fieldName: 'sessionSource', stringFilter: { value: 'google', matchType: 'EXACT' } } },
        { filter: { fieldName: 'sessionMedium', stringFilter: { value: 'organic', matchType: 'EXACT' } } },
      ],
    },
  };
}

export async function ga4Rows(
  propertyId: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  metrics: string[],
  dimensionFilter?: object,
  limit = 100_000,
): Promise<Ga4Row[]> {
  const client = getClient();
  const [response] = await client.runReport({
    property: `properties/${propertyId}`,
    dateRanges: [{ startDate, endDate }],
    dimensions: dimensions.map(name => ({ name })),
    metrics: metrics.map(name => ({ name })),
    dimensionFilter,
    limit,
  });

  const dimHeaders = (response.dimensionHeaders ?? []).map(h => h.name ?? '');
  const metHeaders = (response.metricHeaders ?? []).map(h => h.name ?? '');

  return (response.rows ?? []).map(row => {
    const item: Ga4Row = {};
    dimHeaders.forEach((h, i) => { item[h] = row.dimensionValues?.[i]?.value ?? ''; });
    metHeaders.forEach((h, i) => {
      const raw = row.metricValues?.[i]?.value ?? '0';
      item[h] = isNaN(Number(raw)) ? raw : Number(raw);
    });
    return item;
  });
}
