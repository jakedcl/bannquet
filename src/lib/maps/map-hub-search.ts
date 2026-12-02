export const MAP_HUB_SEARCH_GROUPS = [
  'pin',
  'route',
  'peak',
  'weather_place',
  'member',
  'freshwater',
  'saltwater',
] as const;

export type MapHubSearchGroup = (typeof MAP_HUB_SEARCH_GROUPS)[number];

export const MAP_HUB_SEARCH_GROUP_LABELS: Record<MapHubSearchGroup, string> = {
  pin: 'Pins',
  route: 'Routes',
  peak: 'Peaks',
  weather_place: 'Weather places',
  member: 'Members',
  freshwater: 'Freshwater',
  saltwater: 'Saltwater',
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

export function mapOpenHref(mapType: 'community' | 'weather' | 'fishing', lat: number, lng: number): string {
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

export function searchMapHubIndex(
  items: MapHubSearchItem[],
  query: string,
  perGroup = 6,
): MapHubSearchGroupResult[] {
  const needle = query.trim();
  if (!needle) return [];

  const buckets = new Map<MapHubSearchGroup, MapHubSearchItem[]>();
  for (const item of items) {
    if (!matchesMapHubQuery(item, needle)) continue;
    const list = buckets.get(item.group) ?? [];
    if (list.length >= perGroup) continue;
    list.push(item);
    buckets.set(item.group, list);
  }

  return MAP_HUB_SEARCH_GROUPS.flatMap((group) => {
    const groupItems = buckets.get(group);
    if (!groupItems?.length) return [];
    return [{ group, label: MAP_HUB_SEARCH_GROUP_LABELS[group], items: groupItems }];
  });
}