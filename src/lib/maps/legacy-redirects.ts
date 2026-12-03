import type { Redirect } from 'next/dist/lib/load-custom-routes';

/** Query keys on legacy `/map?…` that imply the community explorer (other params pass through). */
export const MAP_LEGACY_COMMUNITY_QUERY_KEYS = [
  'pin',
  'track',
  'photo',
  'post',
  'lng',
  'lat',
  'zoom',
] as const;

/** `?basemap=` values that resolve to a `/map/<type>` route (documented for hub PRs and tests). */
export const MAP_LEGACY_BASEMAP_DESTINATIONS: Readonly<Record<string, string>> = {
  fishing: '/map/fishing',
  backcountry: '/map/backcountry',
  depth: '/map/fishing',
  satellite: '/map/community',
  topo: '/map/community',
  hybrid: '/map/community',
  standard: '/map/community',
};

/**
 * Legacy `/map` and weather-map URLs → the maps hub layout.
 * `/map` with no matching query stays on the hub (no rule here).
 */
export function mapLegacyRedirects(): Redirect[] {
  const toCommunity: Redirect[] = MAP_LEGACY_COMMUNITY_QUERY_KEYS.map((key) => ({
    source: '/map',
    has: [{ type: 'query' as const, key }],
    destination: '/map/community',
    permanent: false,
  }));

  const basemapRules: Redirect[] = Object.entries(MAP_LEGACY_BASEMAP_DESTINATIONS).map(([value, destination]) => ({
    source: '/map',
    has: [{ type: 'query' as const, key: 'basemap', value }],
    destination,
    permanent: false,
  }));

  return [
    ...basemapRules,
    ...toCommunity,
    { source: '/weather/map', destination: '/map/weather', permanent: false },
  ];
}