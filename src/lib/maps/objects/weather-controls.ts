import type { MapLegendGroupId } from './types';

/**
 * The three kinds of control on the weather map. The map still draws from the old per-layer ids (`places`,
 * `alerts`, `imagery:radar`, ...); these controls only change how a person picks them.
 *
 *  - Points you tap: any number at once. Stations are ONE toggle, with the six station types as a filter.
 *  - Shaded area: ONE at a time (two shaded areas on top of each other are unreadable).
 *  - Background picture: ONE at a time (radar, satellite and the snow graphics).
 */
export const WEATHER_POINT_IDS = [
  'places',
  'stations',
  'webcams',
  'snow',
  'avg-guidance',
  'lsr-snow',
  'observations',
  'forecast',
] as const;
export type WeatherPointId = (typeof WEATHER_POINT_IDS)[number];

export const WEATHER_STATION_TYPE_IDS = [
  'station:summit',
  'station:mountainside',
  'station:road',
  'station:airport',
  'station:weather',
  'station:observer',
] as const;
export type WeatherStationTypeId = (typeof WEATHER_STATION_TYPE_IDS)[number];

/** Order matters: when old saved choices had several areas on, the first one in this list wins. */
export const WEATHER_AREA_IDS = [
  'alerts',
  'avalanche',
  'forecast-zones',
  'spc-outlook',
  'drought',
  'air-quality',
] as const;
export type WeatherAreaId = (typeof WEATHER_AREA_IDS)[number];

/** Order matters in the same way as `WEATHER_AREA_IDS`. */
export const WEATHER_BACKGROUND_IDS = [
  // Radar and satellite
  'imagery:radar',
  'imagery:goes-color',
  'imagery:goes-ir',
  'imagery:goes-airmass',
  'imagery:goes-lightning',
  // Rain and snow
  'imagery:rain-24h',
  'imagery:nohrsc',
  'imagery:ims-snow',
  'imagery:wpc-snow',
  'imagery:nerfc-snow',
  // Forecast and air
  'imagery:ndfd-temp-3h',
  'imagery:ndfd-temp-24h',
  'imagery:smoke',
  'imagery:ozone',
  'imagery:pm25',
] as const;
export type WeatherBackgroundId = (typeof WEATHER_BACKGROUND_IDS)[number];

export type WeatherControls = {
  /** Point layers that are on. Includes `stations` when the stations toggle is on. */
  points: ReadonlySet<WeatherPointId>;
  /** Which station types show when stations are on. Never empty. */
  stationTypes: ReadonlySet<WeatherStationTypeId>;
  /** The one shaded area, or null for none. */
  area: WeatherAreaId | null;
  /** The one background picture, or null for none. */
  background: WeatherBackgroundId | null;
};

export type WeatherControlKind = 'point' | 'stationType' | 'area' | 'background';

const POINT_SET: ReadonlySet<string> = new Set(WEATHER_POINT_IDS);
const STATION_TYPE_SET: ReadonlySet<string> = new Set(WEATHER_STATION_TYPE_IDS);
const AREA_SET: ReadonlySet<string> = new Set(WEATHER_AREA_IDS);
const BACKGROUND_SET: ReadonlySet<string> = new Set(WEATHER_BACKGROUND_IDS);

/** Which control covers an old layer / legend id, or null when none does (nothing should be null). */
export function weatherControlForLayerId(id: MapLegendGroupId): WeatherControlKind | null {
  if (POINT_SET.has(id)) return 'point';
  if (STATION_TYPE_SET.has(id)) return 'stationType';
  if (AREA_SET.has(id)) return 'area';
  if (BACKGROUND_SET.has(id)) return 'background';
  return null;
}

/** First paint: mountains and the avalanche zones, same as before. Alerts and the rest load when picked. */
export function defaultWeatherControls(): WeatherControls {
  return {
    points: new Set<WeatherPointId>(['places']),
    stationTypes: new Set(WEATHER_STATION_TYPE_IDS),
    area: 'avalanche',
    background: null,
  };
}

/** The old per-layer id set the map canvas, the lazy loader and the search filter already understand. */
export function weatherEnabledFromControls(controls: WeatherControls): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>(controls.points);
  if (controls.points.has('stations')) {
    for (const id of controls.stationTypes) enabled.add(id);
  }
  if (controls.area) enabled.add(controls.area);
  if (controls.background) enabled.add(controls.background);
  return enabled;
}

/** What is saved in `bannquet:map-legend:weather`: the same flat list of ids it always held. */
export function weatherCheckedIdsFromControls(controls: WeatherControls): string[] {
  const ids: string[] = [...controls.points];
  for (const id of WEATHER_STATION_TYPE_IDS) if (controls.stationTypes.has(id)) ids.push(id);
  if (controls.area) ids.push(controls.area);
  if (controls.background) ids.push(controls.background);
  return ids;
}

/**
 * Read a saved id list, new or old. Old lists could have several shaded areas or pictures on at once; the first
 * in priority order is kept (the single-choice controls cannot show two). Old lists only held station types while
 * stations were on, and an empty set of types meant "all", so both read as all six.
 */
export function weatherControlsFromSavedIds(saved: Iterable<string>): WeatherControls {
  const ids = new Set(saved);
  const points = new Set<WeatherPointId>();
  for (const id of WEATHER_POINT_IDS) if (ids.has(id)) points.add(id);
  const types = new Set<WeatherStationTypeId>();
  for (const id of WEATHER_STATION_TYPE_IDS) if (ids.has(id)) types.add(id);
  return {
    points,
    stationTypes: types.size > 0 ? types : new Set(WEATHER_STATION_TYPE_IDS),
    area: WEATHER_AREA_IDS.find((id) => ids.has(id)) ?? null,
    background: WEATHER_BACKGROUND_IDS.find((id) => ids.has(id)) ?? null,
  };
}

export function toggleWeatherPoint(controls: WeatherControls, id: WeatherPointId): WeatherControls {
  const points = new Set(controls.points);
  if (points.has(id)) points.delete(id);
  else points.add(id);
  return { ...controls, points };
}

/** Turning off the last station type turns stations off and puts all six types back for next time. */
export function toggleWeatherStationType(controls: WeatherControls, id: WeatherStationTypeId): WeatherControls {
  const types = new Set(controls.stationTypes);
  if (types.has(id)) types.delete(id);
  else types.add(id);
  if (types.size === 0) {
    const points = new Set(controls.points);
    points.delete('stations');
    return { ...controls, points, stationTypes: new Set(WEATHER_STATION_TYPE_IDS) };
  }
  return { ...controls, stationTypes: types };
}

export function setWeatherArea(controls: WeatherControls, area: WeatherAreaId | null): WeatherControls {
  return { ...controls, area };
}

export function setWeatherBackground(controls: WeatherControls, background: WeatherBackgroundId | null): WeatherControls {
  return { ...controls, background };
}
