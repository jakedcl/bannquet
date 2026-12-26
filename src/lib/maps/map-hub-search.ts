export const MAP_HUB_SEARCH_GROUPS = [
  'pin',
  'route',
  'peak',
  'weather_place',
  'member',
  'freshwater',
  'saltwater',
  'backcountry_trails',
  'backcountry_land',
  'backcountry_sites',
  'weather_station',
  'weather_webcam',
] as const;

export type MapHubSearchGroup = (typeof MAP_HUB_SEARCH_GROUPS)[number];

/** Groups searchable on the community map (same item families as the community legend). */
export const COMMUNITY_MAP_SEARCH_GROUPS = ['pin', 'route', 'peak'] as const satisfies readonly MapHubSearchGroup[];

/** Groups searchable on the fishing map (freshwater + saltwater waters only). */
export const FISHING_MAP_SEARCH_GROUPS = ['freshwater', 'saltwater'] as const satisfies readonly MapHubSearchGroup[];

/** Groups searchable on the backcountry map (trails, land, and sites). */
export const BACKCOUNTRY_MAP_SEARCH_GROUPS = [
  'backcountry_trails',
  'backcountry_land',
  'backcountry_sites',
] as const satisfies readonly MapHubSearchGroup[];

/** Groups searchable on the weather map (places, stations, webcams with coordinates). */
export const WEATHER_MAP_SEARCH_GROUPS = [
  'weather_place',
  'weather_station',
  'weather_webcam',
] as const satisfies readonly MapHubSearchGroup[];

export const MAP_HUB_SEARCH_GROUP_LABELS: Record<MapHubSearchGroup, string> = {
  pin: 'Pins',
  route: 'Routes',
  peak: 'Peaks',
  weather_place: 'Weather places',
  member: 'Members',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
  backcountry_trails: 'Trails',
  backcountry_land: 'Public land',
  backcountry_sites: 'Sites',
  weather_station: 'Stations',
  weather_webcam: 'Webcams',
};

export type MapHubSearchItem = {
  id: string;
  group: MapHubSearchGroup;
  title: string;
  subtitle: string | null;
  href: string | null;
  mapHref: string | null;
  search: string;
  /** Catalog webcam still, when the hub row is a camera. */
  stillUrl?: string | null;
};

export type MapHubSearchGroupResult = {
  group: MapHubSearchGroup;
  label: string;
  items: MapHubSearchItem[];
};

export function mapOpenHref(
  mapType: 'community' | 'weather' | 'fishing' | 'backcountry',
  lat: number,
  lng: number,
  selected?: string | null,
): string {
  const preset = mapType === 'backcountry' ? 'hike' : mapType === 'fishing' ? 'fish' : mapType;
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    zoom: '12',
    preset,
  });
  if (selected?.trim()) params.set('selected', selected.trim());
  return `/map?${params.toString()}`;
}

export function matchesMapHubQuery(item: MapHubSearchItem, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  return item.search.includes(needle);
}

export type SearchMapHubIndexOptions = {
  /** When set, only these groups are returned (order preserved). */
  groups?: readonly MapHubSearchGroup[];
};

export function searchMapHubIndex(
  items: MapHubSearchItem[],
  query: string,
  perGroup = 6,
  options?: SearchMapHubIndexOptions,
): MapHubSearchGroupResult[] {
  const needle = query.trim();
  if (!needle) return [];

  const allowed = options?.groups ? new Set(options.groups) : null;
  const order = options?.groups ?? MAP_HUB_SEARCH_GROUPS;

  const buckets = new Map<MapHubSearchGroup, MapHubSearchItem[]>();
  for (const item of items) {
    if (allowed && !allowed.has(item.group)) continue;
    if (!matchesMapHubQuery(item, needle)) continue;
    const list = buckets.get(item.group) ?? [];
    if (list.length >= perGroup) continue;
    list.push(item);
    buckets.set(item.group, list);
  }

  return order.flatMap((group) => {
    const groupItems = buckets.get(group);
    if (!groupItems?.length) return [];
    return [{ group, label: MAP_HUB_SEARCH_GROUP_LABELS[group], items: groupItems }];
  });
}
/** Per-map slices of the hub search index. The unscoped hub Find uses every group. */
export const MAP_HUB_SEARCH_SLICES = {
  community: COMMUNITY_MAP_SEARCH_GROUPS,
  fishing: FISHING_MAP_SEARCH_GROUPS,
  backcountry: BACKCOUNTRY_MAP_SEARCH_GROUPS,
  weather: WEATHER_MAP_SEARCH_GROUPS,
} as const;

export type MapHubSearchSlice = keyof typeof MAP_HUB_SEARCH_SLICES;

export const MAP_HUB_SEARCH_CACHE_CONTROL =
  'public, max-age=600, s-maxage=600, stale-while-revalidate=3600';

export function isMapHubSearchSlice(value: string): value is MapHubSearchSlice {
  return value in MAP_HUB_SEARCH_SLICES;
}

/** `null` means the full (hub) index. `undefined` means an unknown `map` value. */
export function parseMapHubSearchSlice(value: string | null | undefined): MapHubSearchSlice | null | undefined {
  if (value == null || value === '') return null;
  if (isMapHubSearchSlice(value)) return value;
  return undefined;
}

export function sliceMapHubSearchItems(
  items: MapHubSearchItem[],
  slice: MapHubSearchSlice | null,
): MapHubSearchItem[] {
  if (!slice) return items;
  const allowed = new Set<MapHubSearchGroup>(MAP_HUB_SEARCH_SLICES[slice]);
  return items.filter((item) => allowed.has(item.group));
}

export function mapHubSearchIndexPath(slice?: MapHubSearchSlice | null): string {
  if (!slice) return '/api/map/hub-search';
  return `/api/map/hub-search?map=${slice}`;
}
