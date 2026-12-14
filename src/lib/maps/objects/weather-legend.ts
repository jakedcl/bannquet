import { hasMapLocation } from './location';
import type { MapLegendGroupId, MapLegendToggle, MapObject } from './types';
import { weatherLegendIdForObject, type WeatherLegendLayerId } from './weather';

export const WEATHER_STATION_SUBGROUPS: { id: WeatherLegendLayerId; label: string }[] = [
  { id: 'station:summit', label: 'Summit' },
  { id: 'station:mountainside', label: 'Mountainside' },
  { id: 'station:road', label: 'Road' },
  { id: 'station:airport', label: 'Airport' },
  { id: 'station:weather', label: 'Valley / town' },
  { id: 'station:observer', label: 'Volunteer observer' },
];

// Avalanche weather (AVG) points already come from weatherMapObjectsFromConfig.
const LAZY_LAYER_IDS = [
  'alerts',
  'forecast',
  'lsr-snow',
  'air-quality',
  'forecast-zones',
  'spc-outlook',
  'drought',
  'observations',
] as const satisfies readonly WeatherLegendLayerId[];

export type WeatherLazyLayerId = (typeof LAZY_LAYER_IDS)[number];

export function weatherLegendLayerIsLazy(id: MapLegendGroupId): id is WeatherLazyLayerId {
  return LAZY_LAYER_IDS.some((layer) => layer === id);
}

const LABELS: Record<WeatherLegendLayerId, string> = {
  places: 'Places',
  forecast: 'Forecast at any point',
  stations: 'Weather',
  'station:summit': 'Summit',
  'station:mountainside': 'Mountainside',
  'station:road': 'Road',
  'station:airport': 'Airport',
  'station:weather': 'Valley / town',
  'station:observer': 'Volunteer observer',
  webcams: 'Cameras',
  snow: 'Snow',
  avalanche: 'Avalanche zones',
  'avg-guidance': 'Avalanche weather',
  alerts: 'Weather alerts',
  'lsr-snow': 'Snowfall reports (14 days)',
  'air-quality': 'Air quality',
  'forecast-zones': 'Forecast areas',
  'spc-outlook': 'Storm outlook',
  drought: 'Drought by county',
  observations: 'Latest readings',
};

/** First paint: catalog places, avalanche zones. Alerts load when toggled on. */
export const DEFAULT_WEATHER_LEGEND_ON: ReadonlySet<MapLegendGroupId> = new Set(['places', 'avalanche']);

function countByLegend(objects: MapObject[]): Map<MapLegendGroupId, number> {
  const counts = new Map<MapLegendGroupId, number>();
  for (const object of objects) {
    if (!eligibleForLegendCount(object)) continue;
    const id = weatherLegendIdForObject(object);
    if (!id) continue;
    counts.set(id, (counts.get(id) ?? 0) + 1);
    if (id.startsWith('station:')) counts.set('stations', (counts.get('stations') ?? 0) + 1);
  }
  return counts;
}

function eligibleForLegendCount(object: MapObject): boolean {
  return hasMapLocation(object) || object.locationKind === 'none';
}

function enabledHasStationSubs(enabled: ReadonlySet<MapLegendGroupId>): boolean {
  for (const id of enabled) {
    if (id.startsWith('station:') && id !== 'stations') return true;
  }
  return false;
}

export function weatherLegendGroups(
  objects: MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
): MapLegendToggle[] {
  const counts = countByLegend(objects);
  const toggles: MapLegendToggle[] = [];

  const places = counts.get('places') ?? 0;
  if (places > 0) {
    toggles.push({ id: 'places', label: LABELS.places, count: places, enabled: enabled.has('places') });
  }

  toggles.push({
    id: 'forecast',
    label: LABELS.forecast,
    count: places,
    enabled: enabled.has('forecast'),
  });

  const stationTotal = counts.get('stations') ?? 0;
  if (stationTotal > 0) {
    toggles.push({ id: 'stations', label: LABELS.stations, count: stationTotal, enabled: enabled.has('stations') });
    for (const sub of WEATHER_STATION_SUBGROUPS) {
      const subCount = counts.get(sub.id) ?? 0;
      if (subCount === 0) continue;
      toggles.push({
        id: sub.id,
        label: sub.label,
        count: subCount,
        enabled: enabled.has('stations') && (enabled.has(sub.id) || !enabledHasStationSubs(enabled)),
      });
    }
  }

  toggles.push({
    id: 'observations',
    label: LABELS.observations,
    count: counts.get('observations') ?? 0,
    enabled: enabled.has('observations'),
  });

  for (const id of ['webcams', 'snow', 'avalanche', 'avg-guidance'] as const) {
    const count = counts.get(id) ?? 0;
    if (count === 0 && id !== 'avg-guidance') continue;
    if (id === 'avg-guidance' && count === 0) {
      toggles.push({ id, label: LABELS[id], count: counts.get(id) ?? 0, enabled: enabled.has(id) });
      continue;
    }
    toggles.push({ id, label: LABELS[id], count, enabled: enabled.has(id) });
  }

  for (const id of ['alerts', 'lsr-snow', 'air-quality', 'forecast-zones', 'spc-outlook', 'drought'] as const) {
    toggles.push({
      id,
      label: LABELS[id],
      count: counts.get(id) ?? 0,
      enabled: enabled.has(id),
    });
  }

  return toggles;
}

export function objectMatchesWeatherLegend(object: MapObject, enabled: ReadonlySet<MapLegendGroupId>): boolean {
  const id = weatherLegendIdForObject(object);
  if (!id) return false;
  if (!hasMapLocation(object)) return true;
  if (object.type === 'weather-forecast') return enabled.has('forecast');
  if (object.type === 'weather-observation') return enabled.has('observations');
  if (object.type === 'weather-place') return enabled.has('places') && !enabled.has('forecast');
  if (id === 'places') return enabled.has('places');
  if (id.startsWith('station:')) {
    if (!enabled.has('stations') && !enabled.has('observations')) return false;
    if (enabled.has('observations') && !enabled.has('stations')) return true;
    return enabled.has('stations') && (enabled.has(id) || !enabledHasStationSubs(enabled));
  }
  return enabled.has(id);
}

export function defaultWeatherLegendEnabled(_objects: MapObject[]): Set<MapLegendGroupId> {
  return new Set(DEFAULT_WEATHER_LEGEND_ON);
}

export function toggleWeatherLegendEnabled(
  enabled: Set<MapLegendGroupId>,
  id: MapLegendGroupId,
): Set<MapLegendGroupId> {
  const next = new Set(enabled);
  if (next.has(id)) {
    next.delete(id);
    if (id === 'stations') {
      for (const sub of WEATHER_STATION_SUBGROUPS) next.delete(sub.id);
    }
  } else {
    next.add(id);
    if (id === 'stations') {
      for (const sub of WEATHER_STATION_SUBGROUPS) next.add(sub.id);
    }
    if (id.startsWith('station:')) next.add('stations');
  }
  return next;
}
