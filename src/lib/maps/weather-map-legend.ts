import {
  defaultWeatherLegendEnabled,
  weatherLegendGroups,
} from '@/lib/maps/objects/weather-legend';
import type { WeatherLegendLayerId } from '@/lib/maps/objects/weather';
import type { MapLegendGroupId, MapLegendToggle, MapObject } from '@/lib/maps/objects/types';
import type { MapHubSearchGroup } from '@/lib/maps/map-hub-search';
import type { MapLegendGroupSpec, MapLegendRowBase, MapLegendSwatch } from '@/lib/maps/map-legend';
import { WEATHER_MAP_PIN_COLORS, WEATHER_MAP_OVERLAY_FILLS } from '@/lib/maps/objects/weather-map-paint';

export const WEATHER_MAP_LEGEND_ID = 'weather';

export const WEATHER_IMAGERY_LEGEND: { id: MapLegendGroupId; label: string; gradient: readonly string[] }[] = [
  { id: 'imagery:radar', label: 'Radar mosaic (RIDGE)', gradient: ['#0a1628', '#2a5a8a', '#8eb8e8', '#f4e04d'] },
  { id: 'imagery:goes-color', label: 'GOES-19 geocolor', gradient: ['#0a1a28', '#1a4a6a', '#4a8aaa', '#c8d8f0'] },
  { id: 'imagery:goes-lightning', label: 'GOES-19 lightning (GLM)', gradient: ['#1a1030', '#5a2a8a', '#d878f0', '#fff8ff'] },
  { id: 'imagery:wpc-snow', label: 'WPC snowfall probability', gradient: ['#f8f4e8', '#9ab8d0', '#3a6a98', '#1a2858'] },
  { id: 'imagery:nohrsc', label: 'NOHRSC snow analysis', gradient: ['#e8f0f8', '#88b8d8', '#2a6a98', '#102848'] },
  { id: 'imagery:nerfc-snow', label: 'NERFC snow graphics', gradient: ['#f0e8f0', '#a898c8', '#5858a8', '#282868'] },
];

export const WEATHER_MAP_LEGEND_GROUP_SPECS: MapLegendGroupSpec[] = [
  { id: 'points', label: 'Places & points', defaultOpen: true },
  { id: 'stations', label: 'Stations', defaultOpen: true },
  { id: 'overlays', label: 'Map overlays', defaultOpen: true },
  { id: 'imagery', label: 'Radar & satellite imagery', defaultOpen: false },
];

const RASTER_LAYER_IDS = new Set<string>([
  'forecast',
  'alerts',
  'lsr-snow',
  'air-quality',
  'forecast-zones',
  'spc-outlook',
  'drought',
  'observations',
  ...WEATHER_IMAGERY_LEGEND.map((row) => row.id),
]);

const OVERLAY_FILL: Record<string, string> = {
  alerts: WEATHER_MAP_OVERLAY_FILLS.alerts,
  'forecast-zones': WEATHER_MAP_OVERLAY_FILLS.zones,
  'spc-outlook': WEATHER_MAP_OVERLAY_FILLS.spc,
};

function weatherLegendGroup(id: MapLegendGroupId): string {
  if (id.startsWith('station:') || id === 'stations') return 'stations';
  if (id.startsWith('imagery:')) return 'imagery';
  if (
    id === 'alerts'
    || id === 'lsr-snow'
    || id === 'air-quality'
    || id === 'forecast-zones'
    || id === 'spc-outlook'
    || id === 'drought'
    || id === 'observations'
    || id === 'forecast'
  ) {
    return 'overlays';
  }
  return 'points';
}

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
  if (id === 'avalanche') return { kind: 'fill', color: '#9a4a2a', borderColor: '#5c3a1e' };
  if (id === 'avg-guidance') return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-avg'] };
  if (id === 'stations' || id.startsWith('station:')) {
    return { kind: 'dot', color: WEATHER_MAP_PIN_COLORS['weather-station'] };
  }
  return { kind: 'dot', color: '#444444' };
}

export function buildWeatherMapLegendRows(
  toggles: readonly MapLegendToggle[],
  loading: ReadonlySet<MapLegendGroupId>,
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendRowBase[] {
  const rows: MapLegendRowBase[] = toggles.map((toggle) => ({
    id: toggle.id,
    label: toggle.label,
    swatch: weatherMapLegendSwatch(toggle.id),
    count: toggle.count,
    checked: toggle.enabled,
    group: weatherLegendGroup(toggle.id),
    loading: loading.has(toggle.id),
  }));

  for (const imagery of WEATHER_IMAGERY_LEGEND) {
    rows.push({
      id: imagery.id,
      label: imagery.label,
      swatch: { kind: 'gradient', stops: imagery.gradient },
      checked: enabled.has(imagery.id),
      group: 'imagery',
    });
  }

  return rows;
}

export function buildWeatherMapLegendRowsFromObjects(
  objects: MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
  loading: ReadonlySet<MapLegendGroupId>,
): MapLegendRowBase[] {
  const toggles = weatherLegendGroups(objects, enabled);
  return buildWeatherMapLegendRows(toggles, loading, enabled);
}

export function defaultWeatherMapLegendRows(objects: MapObject[]): MapLegendRowBase[] {
  return buildWeatherMapLegendRowsFromObjects(objects, defaultWeatherLegendEnabled(objects), new Set());
}

export function weatherHubSearchGroupAllowed(
  enabled: ReadonlySet<MapLegendGroupId>,
  hubGroup: Extract<MapHubSearchGroup, 'weather_place' | 'weather_station' | 'weather_webcam'>,
): boolean {
  if (hubGroup === 'weather_place') return enabled.has('places') || enabled.has('forecast');
  if (hubGroup === 'weather_station') return enabled.has('stations') || enabled.has('observations');
  return enabled.has('webcams');
}

export function weatherLegendEnabledFromCheckedRowIds(
  rows: readonly MapLegendRowBase[],
  checked: ReadonlySet<string>,
): Set<MapLegendGroupId> {
  const enabled = new Set<MapLegendGroupId>();
  for (const row of rows) {
    if (checked.has(row.id)) enabled.add(row.id as MapLegendGroupId);
  }
  return enabled;
}

export type { WeatherLegendLayerId };