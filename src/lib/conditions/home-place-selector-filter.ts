import { normalizeSearchText } from '@/lib/site-search';
import type { PlaceKind } from '@/lib/places-directory';

export type HomePlaceFilterRow = {
  name: string;
  stateName: string;
  sectionTitle: string;
  kind: PlaceKind;
};

/** Same match rules as the home / place hero picker search box and kind chips. */
export function homePlaceRowMatchesFilter(
  row: HomePlaceFilterRow,
  kindFilter: PlaceKind | 'all',
  normalizedQuery: string,
): boolean {
  if (kindFilter !== 'all' && row.kind !== kindFilter) return false;
  if (!normalizedQuery) return true;
  const hay = normalizeSearchText(`${row.name} ${row.stateName} ${row.sectionTitle}`);
  return hay.includes(normalizedQuery);
}