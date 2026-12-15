import { MAP_ZOOM } from '@/lib/maps/map-zoom';
import type { MapLayerRegistryEntry } from '@/lib/maps/registry/types';

const Z = MAP_ZOOM.render;

const WEATHER_MORE_POINTS = new Set(['webcams', 'lsr-snow']);
const WEATHER_MORE_AREAS = new Set(['air-quality', 'forecast-zones', 'spc-outlook']);
const WEATHER_MORE_BACKGROUNDS = new Set([
  'imagery:goes-color',
  'imagery:goes-ir',
  'imagery:goes-lightning',
  'imagery:rain-24h',
  'imagery:ndfd-temp-3h',
  'imagery:ndfd-temp-24h',
  'imagery:smoke',
]);

const LAZY = new Set([
  'alerts',
  'forecast',
  'lsr-snow',
  'air-quality',
  'forecast-zones',
  'spc-outlook',
  'observations',
]);

type WDef = {
  id: string;
  label: string;
  control: 'point' | 'stationType' | 'area' | 'background';
  order: number;
  defaultOn: boolean;
  gradient?: readonly string[];
  group?: 'Weather' | 'Mountains';
};

const WEATHER_POINT: WDef[] = [
  { id: 'places', label: 'Places', control: 'point', order: 0, defaultOn: true, group: 'Mountains' },
  { id: 'stations', label: 'Weather', control: 'point', order: 1, defaultOn: false, group: 'Weather' },
  { id: 'webcams', label: 'Cameras', control: 'point', order: 2, defaultOn: false, group: 'Weather' },
  { id: 'snow', label: 'Snow', control: 'point', order: 3, defaultOn: false, group: 'Weather' },
  { id: 'avg-guidance', label: 'Avalanche weather', control: 'point', order: 4, defaultOn: false, group: 'Mountains' },
  { id: 'lsr-snow', label: 'Snowfall reports (14 days)', control: 'point', order: 5, defaultOn: false, group: 'Weather' },
  { id: 'observations', label: 'Latest readings', control: 'point', order: 6, defaultOn: false, group: 'Weather' },
  { id: 'forecast', label: 'Forecast at any point', control: 'point', order: 7, defaultOn: false, group: 'Mountains' },
];

const WEATHER_STATION_TYPES: WDef[] = [
  { id: 'station:summit', label: 'Summit', control: 'stationType', order: 10, defaultOn: true, group: 'Mountains' },
  { id: 'station:mountainside', label: 'Mountainside', control: 'stationType', order: 11, defaultOn: true, group: 'Mountains' },
  { id: 'station:road', label: 'Road', control: 'stationType', order: 12, defaultOn: true, group: 'Weather' },
  { id: 'station:airport', label: 'Airport', control: 'stationType', order: 13, defaultOn: true, group: 'Weather' },
  { id: 'station:weather', label: 'Valley / town', control: 'stationType', order: 14, defaultOn: true, group: 'Weather' },
  { id: 'station:observer', label: 'Volunteer observer', control: 'stationType', order: 15, defaultOn: true, group: 'Weather' },
];

const WEATHER_AREAS: WDef[] = [
  { id: 'alerts', label: 'Weather alerts', control: 'area', order: 20, defaultOn: false, group: 'Weather' },
  { id: 'avalanche', label: 'Avalanche zones', control: 'area', order: 21, defaultOn: true, group: 'Mountains' },
  { id: 'forecast-zones', label: 'Forecast areas', control: 'area', order: 22, defaultOn: false, group: 'Weather' },
  { id: 'spc-outlook', label: 'Storm outlook', control: 'area', order: 23, defaultOn: false, group: 'Weather' },
  { id: 'air-quality', label: 'Air quality', control: 'area', order: 24, defaultOn: false, group: 'Weather' },
];

const WEATHER_BACKGROUNDS: WDef[] = [
  { id: 'imagery:radar', label: 'Radar', control: 'background', order: 30, defaultOn: false, gradient: ['#0a1628', '#2a5a8a', '#8eb8e8', '#f4e04d'], group: 'Weather' },
  { id: 'imagery:goes-color', label: 'Satellite, true colour', control: 'background', order: 31, defaultOn: false, gradient: ['#0a1a28', '#1a4a6a', '#4a8aaa', '#c8d8f0'], group: 'Weather' },
  { id: 'imagery:goes-ir', label: 'Satellite, infrared (clouds day and night)', control: 'background', order: 32, defaultOn: false, gradient: ['#101820', '#4a5a6a', '#b0bccb', '#ffffff'], group: 'Weather' },
  { id: 'imagery:goes-lightning', label: 'Lightning', control: 'background', order: 33, defaultOn: false, gradient: ['#1a1030', '#5a2a8a', '#d878f0', '#fff8ff'], group: 'Weather' },
  { id: 'imagery:rain-24h', label: 'Rain, last 24 hours', control: 'background', order: 34, defaultOn: false, gradient: ['#d8eed8', '#6ac86a', '#2a8a9a', '#1a2a8a'], group: 'Weather' },
  { id: 'imagery:nohrsc', label: 'Snow on the ground', control: 'background', order: 35, defaultOn: false, gradient: ['#e8f0f8', '#88b8d8', '#2a6a98', '#102848'], group: 'Weather' },
  { id: 'imagery:ndfd-temp-3h', label: 'Forecast temperature, 3 hours ahead', control: 'background', order: 36, defaultOn: false, gradient: ['#ffe6ff', '#3358ff', '#bfff00', '#800000'], group: 'Weather' },
  { id: 'imagery:ndfd-temp-24h', label: 'Forecast temperature, 24 hours ahead', control: 'background', order: 37, defaultOn: false, gradient: ['#ffe6ff', '#3358ff', '#bfff00', '#800000'], group: 'Weather' },
  { id: 'imagery:smoke', label: 'Smoke, model forecast', control: 'background', order: 38, defaultOn: false, gradient: ['#c8b1aa', '#754b3e', '#b03311', '#ee3901'], group: 'Weather' },
];

function weatherMore(id: string, control: WDef['control']): boolean {
  if (control === 'point') return WEATHER_MORE_POINTS.has(id);
  if (control === 'area') return WEATHER_MORE_AREAS.has(id);
  return WEATHER_MORE_BACKGROUNDS.has(id);
}

function weatherDataSource(def: WDef): MapLayerRegistryEntry['dataSource'] {
  if (def.id === 'places') return { kind: 'static-geojson', file: 'peaks' };
  if (def.control === 'background') return { kind: 'weather-raster' };
  if (LAZY.has(def.id)) return { kind: 'weather-lazy' };
  return { kind: 'weather-objects' };
}

function toWeatherEntry(def: WDef): MapLayerRegistryEntry {
  const more = weatherMore(def.id, def.control);
  return {
    id: def.id,
    label: def.label,
    group: def.group ?? 'Weather',
    maps: {
      weather: {
        defaultOn: def.defaultOn,
        more,
        legendOrder: def.order,
      },
    },
    dataSource: weatherDataSource(def),
    pinStyle: def.gradient
      ? { kind: 'legend-swatch-only' }
      : { kind: 'weather-paint', paintKey: def.id },
    popup: def.id === 'alerts' ? 'weatherAlertPopupModel' : 'weatherPopupModel',
    countSource: { kind: 'weather-legend-objects' },
    minZoom: Z,
    weather: {
      control: def.control,
      gradient: def.gradient,
      lazy: LAZY.has(def.id),
    },
  };
}

export const WEATHER_REGISTRY_ENTRIES: MapLayerRegistryEntry[] = [
  ...WEATHER_POINT,
  ...WEATHER_STATION_TYPES,
  ...WEATHER_AREAS,
  ...WEATHER_BACKGROUNDS,
].map(toWeatherEntry);