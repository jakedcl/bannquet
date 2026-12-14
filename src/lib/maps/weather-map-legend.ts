import { weatherLegendGroups, WEATHER_STATION_SUBGROUPS } from '@/lib/maps/objects/weather-legend';
import {
  weatherEnabledFromControls,
  WEATHER_AREA_IDS,
  WEATHER_BACKGROUND_IDS,
  WEATHER_POINT_IDS,
  type WeatherBackgroundId,
  type WeatherControls,
  type WeatherPointId,
  type WeatherStationTypeId,
} from '@/lib/maps/objects/weather-controls';
import type { WeatherLegendLayerId } from '@/lib/maps/objects/weather';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';
import type { MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';
import { WEATHER_MAP_PIN_COLORS, WEATHER_MAP_OVERLAY_FILLS } from '@/lib/maps/objects/weather-map-paint';

export const WEATHER_MAP_LEGEND_ID = 'weather';

export const WEATHER_IMAGERY_LEGEND: { id: WeatherBackgroundId; label: string; gradient: readonly string[] }[] = [
  { id: 'imagery:radar', label: 'Radar', gradient: ['#0a1628', '#2a5a8a', '#8eb8e8', '#f4e04d'] },
  { id: 'imagery:goes-color', label: 'Satellite, true colour', gradient: ['#0a1a28', '#1a4a6a', '#4a8aaa', '#c8d8f0'] },
  { id: 'imagery:goes-ir', label: 'Satellite, infrared (clouds day and night)', gradient: ['#101820', '#4a5a6a', '#b0bccb', '#ffffff'] },
  { id: 'imagery:goes-airmass', label: 'Satellite, air masses (dry and moist air)', gradient: ['#2a6a2a', '#d8c848', '#c05a2a', '#6a2a8a'] },
  { id: 'imagery:goes-lightning', label: 'Lightning', gradient: ['#1a1030', '#5a2a8a', '#d878f0', '#fff8ff'] },
  { id: 'imagery:rain-24h', label: 'Rain, last 24 hours', gradient: ['#d8eed8', '#6ac86a', '#2a8a9a', '#1a2a8a'] },
  { id: 'imagery:nohrsc', label: 'Snow on the ground', gradient: ['#e8f0f8', '#88b8d8', '#2a6a98', '#102848'] },
  { id: 'imagery:ims-snow', label: 'Snow and ice cover', gradient: ['#3182bd', '#3182bd', '#8b008b', '#8b008b'] },
  { id: 'imagery:ndfd-temp-3h', label: 'Forecast temperature, 3 hours ahead', gradient: ['#ffe6ff', '#3358ff', '#bfff00', '#800000'] },
  { id: 'imagery:ndfd-temp-24h', label: 'Forecast temperature, 24 hours ahead', gradient: ['#ffe6ff', '#3358ff', '#bfff00', '#800000'] },
  { id: 'imagery:smoke', label: 'Smoke, model forecast', gradient: ['#c8b1aa', '#754b3e', '#b03311', '#ee3901'] },
  { id: 'imagery:ozone', label: 'Ozone, model forecast', gradient: ['#105a96', '#ccd900', '#cf3234', '#99004c'] },
  { id: 'imagery:pm25', label: 'Fine particles (PM2.5), model forecast', gradient: ['#2d9c3c', '#e6d52e', '#e8832a', '#b3202a'] },
];

/** Headings the Background picture list is split under. Each group's ids sit together in `WEATHER_BACKGROUND_IDS`. */
export const WEATHER_BACKGROUND_GROUPS: { title: string; ids: readonly WeatherBackgroundId[] }[] = [
  { title: 'Radar and satellite', ids: ['imagery:radar', 'imagery:goes-color', 'imagery:goes-ir', 'imagery:goes-airmass', 'imagery:goes-lightning'] },
  { title: 'Rain and snow', ids: ['imagery:rain-24h', 'imagery:nohrsc', 'imagery:ims-snow'] },
  { title: 'Forecast and air', ids: ['imagery:ndfd-temp-3h', 'imagery:ndfd-temp-24h', 'imagery:smoke', 'imagery:ozone', 'imagery:pm25'] },
];

const RASTER_LAYER_IDS = new Set<string>([
  'forecast',
  'alerts',
  'lsr-snow',
  'air-quality',
  'forecast-zones',
  'spc-outlook',
  'drought',
  ...WEATHER_IMAGERY_LEGEND.map((row) => row.id),
]);

const OVERLAY_FILL: Record<string, string> = {
  alerts: WEATHER_MAP_OVERLAY_FILLS.alerts,
  'forecast-zones': WEATHER_MAP_OVERLAY_FILLS.zones,
  'spc-outlook': WEATHER_MAP_OVERLAY_FILLS.spc,
};

export function weatherMapLegendSwatch(id: MapLegendGroupId): MapLegendSwatch {
  const imagery = WEATHER_IMAGERY_LEGEND.find((row) => row.id === id);
  if (imagery) return { kind: 'gradient', stops: imagery.gradient };

  if (RASTER_LAYER_IDS.has(id)) {
    const base = OVERLAY_FILL[id] ?? '#6a7a8a';
    return { kind: 'gradient', stops: ['#f8f4ec', base, '#1a2838'] };
  }

  if (id === 'places') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-place'] };
  if (id === 'webcams') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-webcam'] };
  if (id === 'snow') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-snow'] };
  if (id === 'observations') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-observation'] };
  if (id === 'avalanche') return { kind: 'fill', color: '#9a4a2a', borderColor: '#5c3a1e' };
  if (id === 'avg-guidance') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-avg'] };
  if (id === 'stations' || id.startsWith('station:')) {
    return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-station'] };
  }
  return { kind: 'dot', color: '#444444' };
}

export type WeatherLegendRow = MapLegendRowBase<MapLegendSwatch>;

const STATION_POINT_IDS = ['stations', 'observations', 'snow', 'webcams'] as const satisfies readonly WeatherPointId[];

export type WeatherLegendSections = {
  /** Places, reports and forecast points, in the order shown. */
  points: WeatherLegendRow[];
  /** Weather stations, latest readings, snow stations and cameras. */
  stations: WeatherLegendRow[];
  /** Weather station types shown under the Weather row while it is on. */
  stationTypes: WeatherLegendRow[];
  /** The shaded areas to pick one from (the "none" choice is added by the screen). */
  areas: WeatherLegendRow[];
  /** The background pictures to pick one from. */
  backgrounds: WeatherLegendRow[];
};

/** Background pictures have no object counts, so their names come from the imagery list. */
const IMAGERY_LABEL = new Map(WEATHER_IMAGERY_LEGEND.map((row) => [row.id as string, row.label]));

/** Rows for the three controls, with counts from the loaded objects and a loading flag per layer. */
export function buildWeatherLegendSections(
  objects: MapObject[],
  controls: WeatherControls,
  loading: ReadonlySet<MapLegendGroupId>,
): WeatherLegendSections {
  const enabled = weatherEnabledFromControls(controls);
  const toggles = new Map(weatherLegendGroups(objects, enabled).map((toggle) => [toggle.id as string, toggle]));
  const row = (id: string, checked: boolean): WeatherLegendRow => {
    const toggle = toggles.get(id);
    return {
      id,
      label: toggle?.label ?? IMAGERY_LABEL.get(id) ?? id,
      swatch: weatherMapLegendSwatch(id),
      count: toggle && toggle.count > 0 ? toggle.count : undefined,
      checked,
      loading: loading.has(id),
    };
  };
  const pointRow = (id: WeatherPointId) => row(id, controls.points.has(id));
  return {
    points: WEATHER_POINT_IDS.filter((id) => !STATION_POINT_IDS.some((stationId) => stationId === id)).map(pointRow),
    stations: STATION_POINT_IDS.map(pointRow),
    stationTypes: WEATHER_STATION_SUBGROUPS.map((sub) => row(sub.id, controls.stationTypes.has(sub.id as WeatherStationTypeId))),
    areas: WEATHER_AREA_IDS.map((id) => row(id, controls.area === id)),
    backgrounds: WEATHER_BACKGROUND_IDS.map((id) => row(id, controls.background === id)),
  };
}

export function weatherHubSearchGroupAllowed(
  enabled: ReadonlySet<MapLegendGroupId>,
  hubGroup: Extract<MapHubSearchGroup, 'weather_place' | 'weather_station' | 'weather_webcam'>,
): boolean {
  if (hubGroup === 'weather_place') return enabled.has('places') || enabled.has('forecast');
  if (hubGroup === 'weather_station') return enabled.has('stations') || enabled.has('observations');
  return enabled.has('webcams');
}

export type { WeatherLegendLayerId };
