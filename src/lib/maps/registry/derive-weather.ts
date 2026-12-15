import { WEATHER_REGISTRY_ENTRIES } from '@/lib/maps/registry/entries-weather';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

function weatherRegistryRows() {
  return WEATHER_REGISTRY_ENTRIES.filter((entry) => entry.maps.weather != null).sort(
    (a, b) => a.maps.weather!.legendOrder - b.maps.weather!.legendOrder,
  );
}

const WEATHER_POINT_ORDER = [
  'places',
  'stations',
  'webcams',
  'snow',
  'avg-guidance',
  'lsr-snow',
  'observations',
  'forecast',
] as const;

const WEATHER_STATION_TYPE_ORDER = [
  'station:summit',
  'station:mountainside',
  'station:road',
  'station:airport',
  'station:weather',
  'station:observer',
] as const;

const WEATHER_AREA_ORDER = ['alerts', 'avalanche', 'forecast-zones', 'spc-outlook', 'air-quality'] as const;

const WEATHER_BACKGROUND_ORDER = [
  'imagery:radar',
  'imagery:goes-color',
  'imagery:goes-ir',
  'imagery:goes-lightning',
  'imagery:rain-24h',
  'imagery:nohrsc',
  'imagery:ndfd-temp-3h',
  'imagery:ndfd-temp-24h',
  'imagery:smoke',
] as const;

export type WeatherPointId = (typeof WEATHER_POINT_ORDER)[number];
export type WeatherStationTypeId = (typeof WEATHER_STATION_TYPE_ORDER)[number];
export type WeatherAreaId = (typeof WEATHER_AREA_ORDER)[number];
export type WeatherBackgroundId = (typeof WEATHER_BACKGROUND_ORDER)[number];

export const WEATHER_POINT_IDS: readonly WeatherPointId[] = WEATHER_POINT_ORDER;
export const WEATHER_STATION_TYPE_IDS: readonly WeatherStationTypeId[] = WEATHER_STATION_TYPE_ORDER;
export const WEATHER_AREA_IDS: readonly WeatherAreaId[] = WEATHER_AREA_ORDER;
export const WEATHER_BACKGROUND_IDS: readonly WeatherBackgroundId[] = WEATHER_BACKGROUND_ORDER;

function weatherEntries(control: NonNullable<MapLayerRegistryEntry['weather']>['control']): MapLayerRegistryEntry[] {
  return weatherRegistryRows().filter((entry) => entry.weather?.control === control);
}

function moreWeatherIds(control: NonNullable<MapLayerRegistryEntry['weather']>['control']): string[] {
  return weatherRegistryRows()
    .filter((entry) => entry.weather?.control === control && entry.maps.weather!.more)
    .map((entry) => entry.id);
}

export const WEATHER_MORE_POINT_IDS = new Set(moreWeatherIds('point'));
export const WEATHER_MORE_AREA_IDS = new Set(moreWeatherIds('area'));
export const WEATHER_MORE_BACKGROUND_IDS = new Set(moreWeatherIds('background'));

export const WEATHER_IMAGERY_LEGEND: { id: WeatherBackgroundId; label: string; gradient: readonly string[] }[] =
  WEATHER_BACKGROUND_ORDER.map((id) => {
    const entry = weatherEntries('background').find((row) => row.id === id)!;
    return { id, label: entry.label, gradient: entry.weather!.gradient! };
  });

export const WEATHER_STATION_SUBGROUPS: { id: WeatherStationTypeId; label: string }[] = WEATHER_STATION_TYPE_ORDER.map(
  (id) => {
    const entry = weatherEntries('stationType').find((row) => row.id === id)!;
    return { id, label: entry.label };
  },
);

/** Headings the Background picture list is split under (primary vs More groups). */
export const WEATHER_BACKGROUND_GROUPS: { title: string; ids: readonly WeatherBackgroundId[] }[] = [
  { title: 'Radar', ids: ['imagery:radar'] },
  {
    title: 'Satellite and lightning',
    ids: ['imagery:goes-color', 'imagery:goes-ir', 'imagery:goes-lightning'],
  },
  { title: 'Rain and snow', ids: ['imagery:rain-24h', 'imagery:nohrsc'] },
  {
    title: 'Forecast air',
    ids: ['imagery:ndfd-temp-3h', 'imagery:ndfd-temp-24h', 'imagery:smoke'],
  },
];

/** Registry point / area / background order must match these tuples (checked in tests). */
export const WEATHER_REGISTRY_ORDER = {
  point: WEATHER_POINT_ORDER,
  stationType: WEATHER_STATION_TYPE_ORDER,
  area: WEATHER_AREA_ORDER,
  background: WEATHER_BACKGROUND_ORDER,
} as const;