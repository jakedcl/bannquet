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
): string {
  const params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    zoom: '12',
  });
  return `/map/${mapType}?${params.toString()}`;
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