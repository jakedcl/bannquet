import { loadGaugeSite } from '@/lib/fishing/usgs';
import { stationFromParamCatalog } from '@/lib/fishing/saltwater-place.server';
import { loadSaltwaterPlaceById } from '@/lib/fishing/saltwater-places-load';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';
import type { PlacePoint } from '@/lib/mountain-weather/place-stations';

/** Alternate catalog place ids used on some routes (e.g. fishing gauge pages). */
export function webcamPlaceIdAliases(placeId: string): string[] {
  const m = placeId.match(/^gauge-(\d+)$/);
  if (m) return [placeId, `fw-${m[1]}`];
  const sw = placeId.match(/^sw-(\d+)$/);
  if (sw) return [placeId, sw[1]];
  return [placeId];
}

/**
 * Geographic anchor for webcam linking on any place route (mountain, freshwater gauge, saltwater spot/station).
 * Returns null when the id is unknown or has no coordinates.
 */
export async function resolveWebcamPlacePoint(
  placeId: string,
  coords?: { lat: number; lng: number; elevationFt?: number | null; isBase?: boolean },
): Promise<PlacePoint | null> {
  if (coords && Number.isFinite(coords.lat) && Number.isFinite(coords.lng)) {
    return {
      lat: coords.lat,
      lng: coords.lng,
      elevationFt: coords.elevationFt ?? null,
      isBase: coords.isBase ?? true,
    };
  }

  const mountain = await findMountainPlaceCatalogEntry(placeId);
  if (mountain) {
    return {
      lat: mountain.lat,
      lng: mountain.lng,
      elevationFt: mountain.elevationFt,
      isBase: mountain.isBase,
    };
  }

  const gaugeMatch = placeId.match(/^gauge-(\d+)$/) ?? placeId.match(/^fw-(\d+)$/);
  if (gaugeMatch) {
    const gauge = await loadGaugeSite(gaugeMatch[1], Date.now());
    if (gauge?.lat != null && gauge.lon != null) {
      return { lat: gauge.lat, lng: gauge.lon, elevationFt: null, isBase: true };
    }
  }

  const swMatch = placeId.match(/^sw-(\d+)$/);
  if (swMatch) {
    const station = await stationFromParamCatalog(swMatch[1]);
    if (station) {
      return { lat: station.lat, lng: station.lon, elevationFt: null, isBase: true };
    }
  }

  if (/^\d{7,8}$/.test(placeId)) {
    const station = await stationFromParamCatalog(placeId);
    if (station) {
      return { lat: station.lat, lng: station.lon, elevationFt: null, isBase: true };
    }
  }

  const salt = await loadSaltwaterPlaceById(placeId);
  if (salt?.lat != null && salt.lon != null) {
    return { lat: salt.lat, lng: salt.lon, elevationFt: null, isBase: true };
  }

  return null;
}