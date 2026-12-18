import { buildUnifiedPlaceDirectory, type UnifiedPlaceRow } from '@/lib/places-directory';
import { loadWaterStationsGeoJson } from '@/lib/maps/static-map-features';
import { plainWaterName } from '@/lib/fishing/readings';
import type { PlaceKind } from '@/lib/places-directory';

export type PoiBrowseRow = UnifiedPlaceRow;

const GAUGE_COORDS = new Map<string, { lat: number; lng: number; name: string }>();
for (const feature of loadWaterStationsGeoJson().features) {
  const href = feature.properties?.href ?? '';
  const match = href.match(/^\/fishing\/(\d+)$/);
  if (!match || feature.properties?.kind !== 'river') continue;
  const [lon, lat] = feature.geometry.coordinates;
  GAUGE_COORDS.set(match[1], {
    lat,
    lng: lon,
    name: plainWaterName(feature.properties.name ?? `USGS ${match[1]}`),
  });
}

/** Curated Points of Interest: mountain forecast pages, river gauges, and coast hubs. */
export function buildPoiBrowseRows(): PoiBrowseRow[] {
  return buildUnifiedPlaceDirectory().map((row) => {
    if (row.kind !== 'freshwater') return row;
    const site = row.href.replace('/fishing/', '');
    const gauge = GAUGE_COORDS.get(site);
    if (!gauge) return row;
    return {
      ...row,
      name: gauge.name,
      lat: gauge.lat,
      lng: gauge.lng,
    };
  });
}

export function countPoiByKind(rows: PoiBrowseRow[]): Record<PlaceKind, number> {
  const counts: Record<PlaceKind, number> = { mountain: 0, freshwater: 0, saltwater: 0 };
  for (const row of rows) counts[row.kind] += 1;
  return counts;
}