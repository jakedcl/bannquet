import { freshnessOf, receiptState, RECEIPT_DOT, shortOrg, type ReceiptState } from '@/components/mountain-weather/kit';
import type { PageSourceRow } from '@/lib/mountain-weather/page-sources';

export type PageSourceRowState = ReceiptState | 'empty';

export function pageSourceRowState(row: PageSourceRow): PageSourceRowState {
  if (row.status === 'empty') return 'empty';
  return receiptState({ status: row.status, at: row.at, expectedEveryHours: row.expectedEveryHours });
}

const BRIEF_BY_KEY: Record<string, string> = {
  grid: 'NWS',
  nbm: 'NBM model',
  mtn: 'NWS mountain',
  afd: 'NWS discussion',
  hwo: 'NWS hazards',
  balloon: 'NWS ridge winds',
  wpc: 'WPC',
  nohrsc: 'NOHRSC',
  nerfc: 'NERFC',
  depth: 'Snow depth',
  pns: 'NWS PNS',
  lsr: 'NWS LSR',
  radar: 'NWS radar',
  satellite: 'GOES-19',
  alerts: 'NWS alerts',
  spc: 'SPC',
  usno: 'USNO',
  drought: 'USDM',
  'mmn-profile': 'NWS profile',
  'wfo-event-snow': 'NWS storm total',
};

/** Short name for inline source tags, e.g. `NWS` or `NBM model`. */
export function pageSourceBriefName(row: PageSourceRow): string {
  if (BRIEF_BY_KEY[row.key]) return BRIEF_BY_KEY[row.key];
  if (row.key.startsWith('avy-')) return row.key.slice(4);
  if (row.key.startsWith('avg-')) return 'NWS AVG';
  if (row.key.startsWith('rec-')) return 'NWS REC';
  if (row.key.startsWith('all-')) return 'NWS REC file';
  if (row.key.startsWith('webcam-')) return row.name.split('(')[0].trim();
  if (row.key.startsWith('stn-')) return row.name.replace(/^Station:\s*/, '').split(' (')[0];
  const org = shortOrg(row.org);
  if (org.length <= 24) return org;
  return row.product ? row.product.replace(/\s*\([^)]*\)\s*$/, '') : org;
}

/** Age phrase for a tag when the source is current; omits duplicate status words. */
export function pageSourceTagAge(row: PageSourceRow, state: PageSourceRowState): string | null {
  if (state === 'error') return 'unavailable';
  if (state === 'off') return 'off season';
  if (state === 'link') return null;
  const { ago } = freshnessOf(row.at);
  if (state === 'late') return ago ? `${ago} (stale)` : 'stale';
  return ago;
}

export function pageSourceTagDotClass(state: PageSourceRowState): string {
  if (state === 'empty') return RECEIPT_DOT.off;
  return RECEIPT_DOT[state];
}

export function pageSourceRowsForTabs(rows: PageSourceRow[], tabs: PageSourceRow['tab'][]): PageSourceRow[] {
  const set = new Set(tabs);
  return rows.filter((row) => set.has(row.tab) && row.status !== 'empty');
}

/** Live station rows already have per-card freshness; keep webcams and radar-family feeds only. */
export function pageSourceLiveStripRows(rows: PageSourceRow[]): PageSourceRow[] {
  return rows.filter((row) => {
    if (row.tab === 'radar') return true;
    if (row.tab !== 'live') return false;
    return row.key.startsWith('webcam-');
  });
}

/** One tag per feed key; when labels collide (e.g. two AVG bands), keep the freshest row. */
export function dedupePageSourceRowsForTags(rows: PageSourceRow[]): PageSourceRow[] {
  const byKey = new Map<string, PageSourceRow>();
  for (const row of rows) {
    if (!byKey.has(row.key)) byKey.set(row.key, row);
  }
  const byBrief = new Map<string, PageSourceRow>();
  for (const row of byKey.values()) {
    const brief = pageSourceBriefName(row);
    const prev = byBrief.get(brief);
    if (!prev) {
      byBrief.set(brief, row);
      continue;
    }
    const prevAt = prev.at ? Date.parse(prev.at) : 0;
    const rowAt = row.at ? Date.parse(row.at) : 0;
    if (rowAt >= prevAt) byBrief.set(brief, row);
  }
  return [...byBrief.values()];
}