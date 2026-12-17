import type { MountainBrowseRow } from '@/lib/mountains-browse';

export type MountainBrowseTypeFilter = 'all' | 'summits' | 'valleys' | 'notches';

export const MOUNTAIN_TYPE_FILTER_OPTIONS: Array<{ id: MountainBrowseTypeFilter; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'summits', label: 'Summits' },
  { id: 'valleys', label: 'Valleys & Towns' },
  { id: 'notches', label: 'Notches' },
];

export function mountainBrowseType(row: MountainBrowseRow): Exclude<MountainBrowseTypeFilter, 'all'> {
  if (/notch/i.test(row.name)) return 'notches';
  if (row.isBase) return 'valleys';
  return 'summits';
}

export function parseMountainBrowseType(raw: string | undefined): MountainBrowseTypeFilter {
  if (raw === 'summits' || raw === 'valleys' || raw === 'notches') return raw;
  return 'all';
}

export function matchesMountainBrowseType(row: MountainBrowseRow, type: string): boolean {
  if (type === 'all' || !type) return true;
  return mountainBrowseType(row) === type;
}