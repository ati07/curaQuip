import { google } from 'googleapis';
import { getGoogleAuth } from './credentials';

export interface GscRow { [key: string]: string | number | string[] }

export async function gscRows(
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  pageFilter?: string,
): Promise<GscRow[]> {
  const auth = getGoogleAuth();
  // Cast needed because @google-analytics/data bundles its own google-auth-library copy
  // causing duplicate-declaration TS errors — runtime is identical.
  const client = google.searchconsole({ version: 'v1', auth: auth as never });

  const rows: GscRow[] = [];
  let startRow = 0;

  while (true) {
    const body: Record<string, unknown> = {
      startDate,
      endDate,
      dimensions,
      rowLimit: 25_000,
      startRow,
      dataState: 'final',
    };

    if (pageFilter) {
      body.dimensionFilterGroups = [{
        groupType: 'and',
        filters: [{ dimension: 'page', operator: 'equals', expression: pageFilter }],
      }];
    }

    const res = await client.searchanalytics.query({ siteUrl, requestBody: body });
    const batch = res.data.rows ?? [];
    rows.push(...(batch as GscRow[]));
    if (batch.length < 25_000) break;
    startRow += batch.length;
  }

  return rows;
}
