'use client';

import type { PlaceBrowseTableRow } from '@/lib/places-browse-data';
import { isPlaceStateCode, PLACE_STATE_CODES, PLACE_STATE_LABELS, type PlaceStateCode } from '@/lib/places-regions';

export const PLACES_KIND_LABELS: Record<string, string> = {
  mountain: 'Mountain',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
};

export function pushPlacesFilters(
  router: { push: (href: string) => void },
  pathname: string,
  startTransition: (fn: () => void) => void,
  next: { state: string; region: string; kind: string; view?: string },
) {
  const params = new URLSearchParams();
  if (next.state !== 'all' && isPlaceStateCode(next.state)) params.set('state', next.state);
  if (next.region !== 'all') params.set('region', next.region);
  if (next.kind !== 'all') params.set('kind', next.kind);
  if (next.view === 'map') params.set('view', 'map');
  const q = params.toString();
  startTransition(() => router.push(q ? `${pathname}?${q}` : pathname));
}

export function rowsForKind(rows: PlaceBrowseTableRow[], kind: string) {
  if (kind === 'all') return rows;
  return rows.filter((row) => row.kind === kind);
}

export function stateCodesInRows(rows: PlaceBrowseTableRow[]): PlaceStateCode[] {
  const present = new Set(rows.map((row) => row.state.toLowerCase()));
  return PLACE_STATE_CODES.filter((code) => present.has(code));
}

export function regionsInRows(rows: PlaceBrowseTableRow[]): [string, string][] {
  const ids = new Map<string, string>();
  for (const row of rows) {
    if (row.sectionId) ids.set(row.sectionId, row.sectionTitle);
  }
  return [...ids.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}

export function placeStateFilterOptions(rows: PlaceBrowseTableRow[]) {
  const codes = stateCodesInRows(rows);
  return [
    { id: 'all', label: 'All' },
    ...codes.map((code) => ({ id: code, label: PLACE_STATE_LABELS[code] })),
  ];
}