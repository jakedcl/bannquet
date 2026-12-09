import type { Redirect } from 'next/dist/lib/load-custom-routes';

/**
 * Legacy /map and weather-map URLs → the maps hub layout (step 1).
 * `/map` with no matching query stays on the hub (no rule here).
 */
export function mapLegacyRedirects(): Redirect[] {
  const toCommunity: Redirect[] = [
    'pin',
    'track',
    'photo',
    'post',
    'lng',
    'lat',
    'zoom',
  ].map((key) => ({
    source: '/map',
    has: [{ type: 'query' as const, key }],
    destination: '/map/community',
    permanent: false,
  }));

  const basemapToCommunity: Redirect[] = (['satellite', 'topo', 'hybrid'] as const).map((value) => ({
    source: '/map',
    has: [{ type: 'query' as const, key: 'basemap', value }],
    destination: '/map/community',
    permanent: false,
  }));

  return [
    {
      source: '/map',
      has: [{ type: 'query', key: 'basemap', value: 'fishing' }],
      destination: '/map/fishing',
      permanent: false,
    },
    {
      source: '/map',
      has: [{ type: 'query', key: 'basemap', value: 'backcountry' }],
      destination: '/map/backcountry',
      permanent: false,
    },
    {
      source: '/map',
      has: [{ type: 'query', key: 'basemap', value: 'fishing-style' }],
      destination: '/map/fishing',
      permanent: false,
    },
    {
      source: '/map',
      has: [{ type: 'query', key: 'basemap', value: 'depth' }],
      destination: '/map/fishing',
      permanent: false,
    },
    ...basemapToCommunity,
    ...toCommunity,
    { source: '/weather/map', destination: '/map/weather', permanent: false },
  ];
}