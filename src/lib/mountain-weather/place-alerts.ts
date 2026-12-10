import { pointInGeoJsonGeometry } from '@/lib/mountain-weather/avalanche-polygon';

export type PlaceAlertChip = { event: string; more: number };

const SEVERITY_RANK: Record<string, number> = { Extreme: 4, Severe: 3, Moderate: 2, Minor: 1 };

/**
 * The most serious active NWS alert covering a point, and how many others cover it too. Alerts come from the
 * same one read the alerts page uses; a point is "covered" when it sits inside the alert's drawn zone.
 */
export function alertChipAt(features: GeoJSON.Feature[], lat: number, lng: number): PlaceAlertChip | null {
  const hits = features.filter((f) => f.geometry && pointInGeoJsonGeometry(lng, lat, f.geometry as { type: string; coordinates: unknown }));
  if (hits.length === 0) return null;
  const rank = (f: GeoJSON.Feature) => SEVERITY_RANK[String(f.properties?.severity ?? '')] ?? 0;
  const events = [...new Map(hits.sort((a, b) => rank(b) - rank(a)).map((f) => [String(f.properties?.event ?? 'Alert'), f])).keys()];
  return { event: events[0], more: events.length - 1 };
}
