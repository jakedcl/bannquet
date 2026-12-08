import { eligibleForSideList, hasMapLocation, sideListLocationNote } from '@/lib/maps/objects/location';
import { objectMatchesWeatherLegend } from '@/lib/maps/objects/weather-legend';
import { weatherLegendIdForObject } from '@/lib/maps/objects/weather';
import type { WeatherMapInventoryRow } from '@/lib/maps/objects/weather-map-inventory';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';

export type WeatherMapListItem = {
  key: string;
  title: string;
  subtitle: string;
  href: string;
  lng: number | null;
  lat: number | null;
  plottable: boolean;
  listLocationNote: string | null;
  layerId: MapLegendGroupId | null;
};

function pointFromObject(object: MapObject): { lng: number; lat: number } | null {
  if (object.geometry.kind !== 'point') return null;
  return { lng: object.geometry.lng, lat: object.geometry.lat };
}

export function weatherMapListItems(
  objects: MapObject[],
  enabled: ReadonlySet<MapLegendGroupId>,
  query: string,
  unmappedRows: WeatherMapInventoryRow[] = [],
): WeatherMapListItem[] {
  const q = query.trim().toLowerCase();
  const rows: WeatherMapListItem[] = [];

  for (const object of objects) {
    if (!eligibleForSideList(object)) continue;
    if (!objectMatchesWeatherLegend(object, enabled) && hasMapLocation(object)) continue;
    const title = object.name;
    const subtitle = object.source;
    if (q && !`${title} ${subtitle} ${object.type}`.toLowerCase().includes(q)) continue;
    const pt = pointFromObject(object);
    rows.push({
      key: `${object.type}:${object.id}`,
      title,
      subtitle,
      href: object.link,
      lng: pt?.lng ?? null,
      lat: pt?.lat ?? null,
      plottable: hasMapLocation(object),
      listLocationNote: sideListLocationNote(object),
      layerId: weatherLegendIdForObject(object),
    });
  }

  if (!q || 'no map'.includes(q) || q.length < 3) {
    for (const inv of unmappedRows) {
      if (!inv.sideList || !inv.unmappedReason) continue;
      if (q && !inv.name.toLowerCase().includes(q)) continue;
      rows.push({
        key: `source:${inv.sourceId}`,
        title: inv.name,
        subtitle: inv.sourceId,
        href: '/sources?tab=weather',
        lng: null,
        lat: null,
        plottable: false,
        listLocationNote: inv.unmappedReason,
        layerId: inv.layerId,
      });
    }
  }

  return rows.sort((a, b) => a.title.localeCompare(b.title) || a.key.localeCompare(b.key));
}