import type { MapLegendGroupId, MapObject } from './types';

function observationStationId(object: MapObject): string | null {
  if (object.type !== 'weather-observation') return null;
  return object.id.startsWith('obs:') ? object.id.slice(4) : object.id;
}

/**
 * When weather stations are on, live observation pins at the same station are folded into the station pin
 * (popup shows the reading). Standalone observations stay as their own pin when stations are off.
 */
export function prepareWeatherMapDisplayObjects(
  objects: readonly MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
): MapObject[] {
  const stationPointIds = new Set(
    objects
      .filter((object) => object.type === 'weather-station' && object.locationKind === 'point')
      .map((object) => object.id),
  );

  const liveByStation = new Map<string, { detail: string; source: string }>();
  for (const object of objects) {
    const stationId = observationStationId(object);
    if (!stationId || object.locationKind !== 'point') continue;
    liveByStation.set(stationId, {
      detail: object.status ?? '',
      source: object.source,
    });
  }

  const out: MapObject[] = [];
  for (const object of objects) {
    if (object.type === 'weather-observation') {
      const stationId = observationStationId(object);
      if (stationId && enabled.has('stations') && stationPointIds.has(stationId)) continue;
      if (!enabled.has('observations')) continue;
      out.push(object);
      continue;
    }

    if (object.type === 'weather-station' && stationPointIds.has(object.id) && enabled.has('stations')) {
      const live = liveByStation.get(object.id);
      if (live?.detail) {
        out.push({
          ...object,
          liveDetail: live.detail,
          source: live.source || object.source,
        });
        continue;
      }
    }

    out.push(object);
  }

  return out;
}