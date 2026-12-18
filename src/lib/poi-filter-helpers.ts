import type { PoiBrowseRow } from '@/lib/poi-browse-data';
import { isPlaceStateCode, PLACE_STATE_CODES, PLACE_STATE_LABELS, type PlaceStateCode } from '@/lib/places-regions';
import type { PlaceKind } from '@/lib/places-directory';

export const POI_KIND_LABELS: Record<PlaceKind, string> = {
  mountain: 'Mountains',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
};

export const POI_KIND_FILTER_OPTIONS: { id: PlaceKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'mountain', label: POI_KIND_LABELS.mountain },
  { id: 'freshwater', label: POI_KIND_LABELS.freshwater },
  { id: 'saltwater', label: POI_KIND_LABELS.saltwater },
];

export function rowsForPoiKind(rows: PoiBrowseRow[], kind: string) {
  if (kind === 'all') return rows;
  return rows.filter((row) => row.kind === kind);
}

export function stateCodesInPoiRows(rows: PoiBrowseRow[]): PlaceStateCode[] {
  const present = new Set(rows.map((row) => row.state.toLowerCase()));
  return PLACE_STATE_CODES.filter((code) => present.has(code));
}

export function regionsInPoiRows(rows: PoiBrowseRow[]): [string, string][] {
  const ids = new Map<string, string>();
  for (const row of rows) {
    if (row.sectionId) ids.set(row.sectionId, row.sectionTitle);
  }
  return [...ids.entries()].sort((a, b) => a[1].localeCompare(b[1]));
}

export function poiStateFilterOptions(rows: PoiBrowseRow[]) {
  const codes = stateCodesInPoiRows(rows);
  return [
    { id: 'all', label: 'All states' },
    ...codes.map((code) => ({ id: code, label: PLACE_STATE_LABELS[code] })),
  ];
}

export function isPoiKind(raw: string | undefined): raw is PlaceKind | 'all' {
  return raw === 'all' || raw === 'mountain' || raw === 'freshwater' || raw === 'saltwater';
}

export function readPoiKind(raw: string | undefined): PlaceKind | 'all' {
  const key = raw?.trim().toLowerCase() ?? 'all';
  return isPoiKind(key) ? key : 'all';
}

export function readPoiState(raw: string | undefined): string {
  const key = raw?.trim().toLowerCase() ?? 'all';
  return key !== 'all' && isPlaceStateCode(key) ? key : 'all';
}