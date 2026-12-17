import mainPlaces from '../../../config/mountain-weather/main-places.json';

export type PlacesSort = 'elevation' | 'name' | 'warmest' | 'windiest';

export type PlaceBrowseRow = {
  id: string;
  name: string;
  href: string;
  state: string;
  stateName: string;
  sectionId: string;
  sectionTitle: string;
  elevationFt: number | null;
  isBase: boolean;
  lat: number;
  lng: number;
  tempF: number | null;
  wind: string | null;
  /** Peak-list short names, e.g. "NH 48". */
  lists: string[];
  /** The mountain's peak-list page, shown as a child link. Null when it is on no list. */
  peakHref: string | null;
  /** The most serious active NWS alert over the mountain's point, if any. */
  alert?: { event: string; more: number } | null;
  /** Measured snow depth from a close sensor at a similar height, when there is one. */
  snow?: { inches: number; label: string; distanceMi: number; stationName: string } | null;
  /** False for a list-only mountain: it has no weather page yet, so its row links to the peak page. */
  hasForecast: boolean;
};

export const MAIN_PLACE_IDS: readonly string[] = mainPlaces.ids;

/** Highest mph in a wind label such as "NW 20 G 35 mph"; null when there is none. */
export function windMph(wind: string | null): number | null {
  if (!wind) return null;
  const nums = wind.match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) : null;
}

function desc(a: number | null, b: number | null): number {
  // Missing values sort last.
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  return b - a;
}

export function sortPlaces(rows: PlaceBrowseRow[], sort: PlacesSort): PlaceBrowseRow[] {
  const copy = rows.slice();
  const byName = (a: PlaceBrowseRow, b: PlaceBrowseRow) => a.name.localeCompare(b.name);
  switch (sort) {
    case 'name': return copy.sort(byName);
    case 'warmest': return copy.sort((a, b) => desc(a.tempF, b.tempF) || byName(a, b));
    case 'windiest': return copy.sort((a, b) => desc(windMph(a.wind), windMph(b.wind)) || byName(a, b));
    default: return copy.sort((a, b) => desc(a.elevationFt, b.elevationFt) || byName(a, b));
  }
}

/** With no search and no state picked, only the main mountains show; bases only appear in search or a state. */
export function filterPlaces(
  rows: PlaceBrowseRow[],
  opts: { query: string; state: string; region?: string; kind?: string },
): PlaceBrowseRow[] {
  const q = opts.query.trim().toLowerCase();
  const region = opts.region?.trim() || 'all';
  const kind = opts.kind?.trim() || 'all';
  const browsing = !q && opts.state === 'all' && region === 'all' && kind === 'all';
  return rows.filter((r) => {
    const rowKind = 'kind' in r ? String((r as { kind?: string }).kind ?? 'mountain') : 'mountain';
    if (browsing) return true;
    if (kind !== 'all' && rowKind !== kind) return false;
    if (opts.state !== 'all' && r.state !== opts.state) return false;
    if (region !== 'all' && r.sectionId !== region) return false;
    if (!q) return true;
    return `${r.name} ${r.sectionTitle} ${r.stateName} ${r.lists.join(' ')} ${rowKind}`.toLowerCase().includes(q);
  });
}

export function isBrowsing(opts: { query: string; state: string; region?: string; kind?: string }): boolean {
  const region = opts.region?.trim() || 'all';
  const kind = opts.kind?.trim() || 'all';
  return !opts.query.trim() && opts.state === 'all' && region === 'all' && kind === 'all';
}
