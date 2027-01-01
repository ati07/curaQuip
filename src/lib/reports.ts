export const IST_MS = 5.5 * 60 * 60 * 1000;

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function istToUtc(year: number, month0: number, day: number, h: number, mi: number, s: number): Date {
  return new Date(Date.UTC(year, month0, day, h, mi, s, 0) - IST_MS);
}

export interface PeriodRange {
  start: Date; end: Date;
  prevStart: Date; prevEnd: Date;
  label: string; prevLabel: string;
}

export function getPeriodRange(period: string, params: {
  anchor?: string; start?: string; end?: string;
}): PeriodRange {
  if (period === 'custom' && params.start && params.end) {
    const [sy, sm0, sd] = params.start.split('-').map(Number).map((n, i) => i === 1 ? n - 1 : n);
    const [ey, em0, ed] = params.end.split('-').map(Number).map((n, i) => i === 1 ? n - 1 : n);

    const start = istToUtc(sy, sm0, sd, 0, 0, 0);
    const end   = istToUtc(ey, em0, ed, 23, 59, 59);

    // Previous window = same length ending day before start
    const lengthMs  = end.getTime() - start.getTime() + 1000; // +1s to include end second
    const prevEnd   = new Date(start.getTime() - 1000); // 1 second before start
    const prevStart = new Date(prevEnd.getTime() - lengthMs + 1000);

    const fmtDate = (d: Date) => {
      const ist = new Date(d.getTime() + IST_MS);
      return `${ist.getUTCDate()} ${MONTH_NAMES[ist.getUTCMonth()]} ${ist.getUTCFullYear()}`;
    };

    return {
      start, end, prevStart, prevEnd,
      label:     `${fmtDate(start)} – ${fmtDate(end)}`,
      prevLabel: `${fmtDate(prevStart)} – ${fmtDate(prevEnd)}`,
    };
  }

  const anchor = params.anchor ?? new Date().toISOString().slice(0, 10);
  const parts = anchor.split('-').map(Number);
  const ay = parts[0], am0 = parts[1] - 1, ad = parts[2];

  if (period === 'weekly') {
    const dow = new Date(Date.UTC(ay, am0, ad)).getUTCDay();
    const daysFromMon = (dow + 6) % 7;
    const monUtcTs = Date.UTC(ay, am0, ad - daysFromMon);
    const mon = new Date(monUtcTs);
    const sun = new Date(monUtcTs + 6 * 86400000);

    const start = istToUtc(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate(), 0, 0, 0);
    const end   = istToUtc(sun.getUTCFullYear(), sun.getUTCMonth(), sun.getUTCDate(), 23, 59, 59);

    const prevMonTs = monUtcTs - 7 * 86400000;
    const prevMon = new Date(prevMonTs);
    const prevSun = new Date(prevMonTs + 6 * 86400000);
    const prevStart = istToUtc(prevMon.getUTCFullYear(), prevMon.getUTCMonth(), prevMon.getUTCDate(), 0, 0, 0);
    const prevEnd   = istToUtc(prevSun.getUTCFullYear(), prevSun.getUTCMonth(), prevSun.getUTCDate(), 23, 59, 59);

    const fmt = (d: Date) => `${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]}`;
    return {
      start, end, prevStart, prevEnd,
      label:     `${fmt(mon)} – ${fmt(sun)} ${sun.getUTCFullYear()}`,
      prevLabel: `${fmt(prevMon)} – ${fmt(prevSun)} ${prevSun.getUTCFullYear()}`,
    };
  }

  if (period === 'monthly') {
    const start     = istToUtc(ay, am0, 1, 0, 0, 0);
    const end       = istToUtc(ay, am0 + 1, 0, 23, 59, 59);
    const prevStart = istToUtc(ay, am0 - 1, 1, 0, 0, 0);
    const prevEnd   = istToUtc(ay, am0, 0, 23, 59, 59);

    const prevStartD = new Date(Date.UTC(ay, am0 - 1, 1));
    return {
      start, end, prevStart, prevEnd,
      label:     `${MONTH_NAMES[am0]} ${ay}`,
      prevLabel: `${MONTH_NAMES[prevStartD.getUTCMonth()]} ${prevStartD.getUTCFullYear()}`,
    };
  }

  // yearly
  return {
    start:     istToUtc(ay, 0, 1, 0, 0, 0),
    end:       istToUtc(ay, 11, 31, 23, 59, 59),
    prevStart: istToUtc(ay - 1, 0, 1, 0, 0, 0),
    prevEnd:   istToUtc(ay - 1, 11, 31, 23, 59, 59),
    label:     String(ay),
    prevLabel: String(ay - 1),
  };
}

// ── Aggregation helpers ────────────────────────────────────────────────────────

export type Rec = Record<string, unknown>;

export function tally(values: string[]): { label: string; count: number }[] {
  const map = new Map<string, number>();
  for (const v of values) if (v) map.set(v, (map.get(v) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([label, count]) => ({ label, count }));
}

export function countPaid(rows: Rec[], statusField: string): number {
  return rows.filter((r) => String(r[statusField] ?? '').toLowerCase() === 'paid').length;
}

// Removes cancelled, returned, and refunded records from any collection.
// Works for orders (checks paymentStatus='refunded'), rentals, and repairs
// (rentalPaymentStatus / repairPaymentStatus don't use 'refunded', so the
// paymentStatus check is a no-op for them — only the status field matters).
export function filterActive(rows: Rec[]): Rec[] {
  return rows.filter((r) => {
    const status    = String(r.status ?? '').toLowerCase();
    const payStatus = String(r.paymentStatus ?? '').toLowerCase();
    return (
      status !== 'cancelled' &&
      status !== 'returned'  &&
      status !== 'refunded'  &&
      payStatus !== 'refunded'
    );
  });
}

export function revenueWherePaid(rows: Rec[], statusField: string, amountField: string): number {
  return rows
    .filter((r) => String(r[statusField] ?? '').toLowerCase() === 'paid')
    .reduce((acc, r) => acc + (Number(r[amountField]) || 0), 0);
}

// Convert UTC DB timestamp → IST date string "DD MMM YYYY HH:MM"
export function toISTString(date: Date): string {
  const ist = new Date(date.getTime() + IST_MS);
  const d   = ist.getUTCDate().toString().padStart(2, '0');
  const mon = MONTH_NAMES[ist.getUTCMonth()];
  const y   = ist.getUTCFullYear();
  const h   = ist.getUTCHours().toString().padStart(2, '0');
  const mi  = ist.getUTCMinutes().toString().padStart(2, '0');
  return `${d} ${mon} ${y} ${h}:${mi}`;
}
