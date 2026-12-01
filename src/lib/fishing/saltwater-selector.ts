import { SHORE_SPOTS, type ShoreSpot } from '@/lib/fishing/shore-spots';
import { POPULAR_STATION_IDS, stationQueryParam, type SaltwaterPlace } from '@/lib/fishing/saltwater-place';
import { STATEN_ISLAND_AREA_STATION_IDS } from '@/lib/fishing/staten-island-hub';
import { saltwaterHref, type SaltwaterStateFilter } from '@/lib/fishing/saltwater-rows';

export type SaltwaterPickerKind = 'tide' | 'shore';

export type SaltwaterPickerEntry = {
  id: string;
  kind: SaltwaterPickerKind;
  label: string;
  detail: string;
  state: string;
  href: string;
  /** CO-OPS id when kind is tide, or nearest tide id for shore. */
  tideStationId: string;
  pinned: boolean;
};

export type StationIndexRow = {
  id: string;
  name: string;
  state: string;
  slug: string | null;
  waterTemp: boolean;
  popular: boolean;
};

function stationDetail(row: StationIndexRow): string {
  const parts = [row.state, row.id];
  if (row.waterTemp) parts.push('water temp sensor');
  return parts.join(' · ');
}

function stationEntry(
  row: StationIndexRow,
  coastState: SaltwaterStateFilter,
  pinned: boolean,
): SaltwaterPickerEntry {
  const param = row.slug ?? row.id;
  return {
    id: `tide-${row.id}`,
    kind: 'tide',
    label: row.name,
    detail: stationDetail(row),
    state: row.state,
    href: saltwaterHref(coastState, param),
    tideStationId: row.id,
    pinned,
  };
}

function shoreEntry(spot: ShoreSpot, coastState: SaltwaterStateFilter, pinned: boolean): SaltwaterPickerEntry {
  return {
    id: `shore-${spot.slug}`,
    kind: 'shore',
    label: spot.name,
    detail: `Shore access · ${spot.access}`,
    state: 'NY',
    href: `/fishing/saltwater/${spot.slug}`,
    tideStationId: '',
    pinned,
  };
}

export function buildSaltwaterPickerEntries(
  stations: StationIndexRow[],
  coastState: SaltwaterStateFilter,
): SaltwaterPickerEntry[] {
  /** Staten Island harbor set includes Sandy Hook (NJ); popular shortcuts share the same pinned list. */
  const pinnedTide = new Set<string>([...STATEN_ISLAND_AREA_STATION_IDS, ...POPULAR_STATION_IDS]);

  const tideEntries = stations.map((row) =>
    stationEntry(row, coastState, pinnedTide.has(row.id)),
  );

  const shoreEntries = SHORE_SPOTS.map((spot) => shoreEntry(spot, coastState, false));

  return [...tideEntries, ...shoreEntries];
}

export function filterSaltwaterPickerEntries(
  entries: SaltwaterPickerEntry[],
  query: string,
  limit = 80,
): SaltwaterPickerEntry[] {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    const pinned = entries.filter((entry) => entry.pinned);
    const rest = entries.filter((entry) => !entry.pinned);
    return [...pinned, ...rest].slice(0, limit);
  }
  return entries
    .filter((entry) => {
      const haystack = `${entry.label} ${entry.detail} ${entry.state} ${entry.id}`.toLowerCase();
      return haystack.includes(needle);
    })
    .slice(0, limit);
}

export function pickerEntryMatchesStation(
  entry: SaltwaterPickerEntry,
  place: SaltwaterPlace,
  shoreSlug?: string | null,
): boolean {
  if (entry.kind === 'shore' && shoreSlug) {
    return entry.id === `shore-${shoreSlug}`;
  }
  if (entry.kind === 'tide') {
    const param = stationQueryParam(place);
    return entry.href.includes(`station=${param}`) || entry.tideStationId === place.id;
  }
  return false;
}
