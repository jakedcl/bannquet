import { PEAKS_GEOJSON } from '@/lib/maps/generated/peaks-geojson';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';

export type PeaksGeoJson = GeoJSON.FeatureCollection<GeoJSON.Point, {
  id: string;
  name: string;
  elevationFt: number | null;
  state: string | null;
  href: string;
  hasForecast: boolean;
}>;

export type WaterStationsGeoJson = GeoJSON.FeatureCollection<GeoJSON.Point, {
  id: string;
  name: string;
  kind: 'river' | 'tide' | 'harbor_met' | 'harbor_water_level';
  href: string;
}>;

export function loadPeaksGeoJson(): PeaksGeoJson {
  return PEAKS_GEOJSON as unknown as PeaksGeoJson;
}

export function loadWaterStationsGeoJson(): WaterStationsGeoJson {
  return WATER_STATIONS_GEOJSON as unknown as WaterStationsGeoJson;
}

export function peaksMapFeatureCount(): number {
  return loadPeaksGeoJson().features.length;
}

export function waterStationsMapFeatureCount(): number {
  return loadWaterStationsGeoJson().features.length;
}