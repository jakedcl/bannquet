import type { Redirect } from 'next/dist/lib/load-custom-routes';

/** Same string as `MAP_LAYERS_QUERY_PARAM` in map-layers-url.ts (literal here: next.config loads this file without `@/` aliases). */
const MAP_LAYERS_QUERY_PARAM = 'layers';

const MAP_PRESET_HREF = {
  hike: '/map?preset=hike',
  fish: '/map?preset=fish',
  weather: '/map?preset=weather',
  community: '/map?preset=community',
} as const;

/** Unified map preset query param (`map-presets.ts` uses the same name). */
export const MAP_LEGACY_PRESET_QUERY_KEY = 'preset';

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

/** `?basemap=` values that resolve to `/map` with a preset (documented for tests). */
export const MAP_LEGACY_BASEMAP_DESTINATIONS: Readonly<Record<string, string>> = {
  fishing: MAP_PRESET_HREF.fish,
  backcountry: MAP_PRESET_HREF.hike,
  depth: MAP_PRESET_HREF.fish,
  satellite: MAP_PRESET_HREF.community,
  topo: MAP_PRESET_HREF.community,
  hybrid: MAP_PRESET_HREF.community,
  standard: MAP_PRESET_HREF.community,
};

const MAP_TYPE_REDIRECTS: { source: string; destination: string }[] = [
  { source: '/map/backcountry', destination: MAP_PRESET_HREF.hike },
  { source: '/map/fishing', destination: MAP_PRESET_HREF.fish },
  { source: '/map/weather', destination: MAP_PRESET_HREF.weather },
  { source: '/map/community', destination: MAP_PRESET_HREF.community },
];

/** Only add a preset when the URL does not already have one (avoids redirect loops). */
const PRESET_NOT_SET = [{ type: 'query' as const, key: MAP_LEGACY_PRESET_QUERY_KEY }] as const;

/** Deep links that already choose layers must not be rewritten to preset-only URLs. */
const LAYERS_NOT_SET = [{ type: 'query' as const, key: MAP_LAYERS_QUERY_PARAM }] as const;

/**
 * Legacy `/map` URLs, the four per-map routes, and weather-map → the one map at `/map`.
 */
export function mapLegacyRedirects(): Redirect[] {
  const toCommunity: Redirect[] = MAP_LEGACY_COMMUNITY_QUERY_KEYS.map((key) => ({
    source: '/map',
    has: [{ type: 'query' as const, key }],
    missing: [...PRESET_NOT_SET, ...LAYERS_NOT_SET],
    destination: MAP_PRESET_HREF.community,
    permanent: false,
  }));

  const basemapRules: Redirect[] = Object.entries(MAP_LEGACY_BASEMAP_DESTINATIONS).map(([value, destination]) => ({
    source: '/map',
    has: [{ type: 'query' as const, key: 'basemap', value }],
    missing: [...PRESET_NOT_SET],
    destination,
    permanent: false,
  }));

  const mapTypeRules: Redirect[] = MAP_TYPE_REDIRECTS.map((rule) => ({
    ...rule,
    permanent: false,
  }));

  return [
    ...mapTypeRules,
    ...basemapRules,
    ...toCommunity,
    { source: '/weather/map', destination: MAP_PRESET_HREF.weather, permanent: false },
  ];
}