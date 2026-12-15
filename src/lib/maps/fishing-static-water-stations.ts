import { coopsStationHref, COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { harborStationHref } from '@/lib/fishing/coops-ny-harbor';
import type { FishingGisKind, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { loadWaterStationsGeoJson } from '@/lib/maps/static-map-features';

/** GIS point kinds drawn from static GeoJSON instead of viewport loaders. */
export const FISHING_STATIC_STATION_GIS_KINDS: readonly FishingGisKind[] = [
  'tide_station',
  'harbor_met',
  'harbor_water_level',
];

const FILE_KIND_TO_GIS: Record<string, FishingGisKind | undefined> = {
  tide: 'tide_station',
  harbor_met: 'harbor_met',
  harbor_water_level: 'harbor_water_level',
};

const SOURCE_BY_GIS: Record<string, FishingGisProperties['source']> = {
  tide_station: 'coops',
  harbor_met: 'coops-harbor',
  harbor_water_level: 'coops-harbor',
};

function tideStateForId(id: string): FishingGisProperties['state'] {
  const station = COOPS_NE_TIDE_CATALOG.find((row) => row.id === id);
  if (!station) return 'MA';
  const code = station.state.toUpperCase();
  if (code === 'NY' || code === 'NJ' || code === 'MA' || code === 'ME' || code === 'NH' || code === 'CT' || code === 'RI') {
    return code;
  }
  return 'MA';
}

function featureId(gisKind: FishingGisKind, id: string): string {
  if (gisKind === 'tide_station') return `coops-tide-${id}`;
  return `${gisKind}-${id}`;
}

function toFishingFeature(
  gisKind: FishingGisKind,
  id: string,
  name: string,
  lon: number,
  lat: number,
  href: string,
): GeoJSON.Feature<GeoJSON.Point, FishingGisProperties> {
  const source = SOURCE_BY_GIS[gisKind] ?? 'coops';
  const state =
    gisKind === 'tide_station'
      ? tideStateForId(id)
      : id === '8530973' || id === '8531680'
        ? 'NJ'
        : 'NY';
  return {
    type: 'Feature',
    id: featureId(gisKind, id),
    geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: {
      kind: gisKind,
      name,
      source,
      href,
      objectId: id,
      state,
      detail: '',
      sourceNote:
        gisKind === 'tide_station'
          ? 'NOAA CO-OPS'
          : 'NOAA CO-OPS — measured harbor conditions',
    },
  };
}

/** All tide / harbor station pins for the fishing map (empty `detail`; popup loads readings). */
export function fishingStaticWaterStationFeatures(): GeoJSON.Feature<
  GeoJSON.Point,
  FishingGisProperties
>[] {
  const out: GeoJSON.Feature<GeoJSON.Point, FishingGisProperties>[] = [];
  for (const feature of loadWaterStationsGeoJson().features) {
    const props = feature.properties;
    const gisKind = FILE_KIND_TO_GIS[props.kind];
    if (!gisKind) continue;
    const [lon, lat] = feature.geometry.coordinates;
    const href =
      gisKind === 'tide_station'
        ? coopsStationHref(props.id)
        : props.href || harborStationHref(props.id);
    out.push(toFishingFeature(gisKind, props.id, props.name, lon, lat, href));
  }
  return out;
}

export function fishingStaticWaterStationKindCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const feature of fishingStaticWaterStationFeatures()) {
    const kind = feature.properties.kind;
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return counts;
}

export function mergeFishingGisKindCounts(
  staticCounts: Readonly<Record<string, number>>,
  viewportCounts: Readonly<Record<string, number>>,
): Record<string, number> {
  const merged = { ...viewportCounts };
  for (const kind of FISHING_STATIC_STATION_GIS_KINDS) {
    merged[kind] = staticCounts[kind] ?? 0;
  }
  return merged;
}