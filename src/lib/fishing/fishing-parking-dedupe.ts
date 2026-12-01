import { distanceMeters } from '@/lib/backcountry/backcountry-merge';
import type { ParkingArea } from './pfr';
import type { FishingGisProperties } from './fishing-gis-types';

export const FISHING_PARKING_DEDUPE_METERS = 45;

function pointCoord(geometry: GeoJSON.Geometry): [number, number] | null {
  if (geometry.type === 'Point') {
    const c = geometry.coordinates;
    if (typeof c[0] === 'number' && typeof c[1] === 'number') return [c[0], c[1]];
  }
  return null;
}

export type FishingParkingGeoProps = Record<string, string>;

/** Merged PFR parking: prefer NYSDEC GIS dots over Open Data when co-located. */
export function mergeFishingParkingFeatures(
  socrata: ParkingArea[],
  decParking: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  thresholdMeters = FISHING_PARKING_DEDUPE_METERS,
): GeoJSON.Feature<GeoJSON.Point, FishingParkingGeoProps>[] {
  const decPoints = decParking.flatMap((feature) => {
    const loc = feature.geometry ? pointCoord(feature.geometry) : null;
    if (!loc) return [];
    const props = feature.properties;
    return [{
      type: 'Feature' as const,
      geometry: { type: 'Point' as const, coordinates: loc },
      properties: {
        kind: 'dec_parking',
        name: props.name || props.water || 'Parking area',
        water: props.water ?? props.name ?? '',
        source: 'ny-dec',
        href: props.href,
        objectId: props.objectId,
        town: '',
        county: '',
        road: '',
        parkingNumber: '',
        stocked: '',
        troutPresent: '',
        mapHref: '',
        rulesHref: '',
      } satisfies FishingParkingGeoProps,
    }];
  });

  const keptSocrata: GeoJSON.Feature<GeoJSON.Point, FishingParkingGeoProps>[] = [];

  for (const area of socrata) {
    if (area.lat == null || area.lon == null) continue;
    const loc: [number, number] = [area.lon, area.lat];
    const hit = decPoints.some(
      (d) => pointCoord(d.geometry) && distanceMeters(loc, pointCoord(d.geometry)! ) < thresholdMeters,
    );
    if (hit) continue;
    keptSocrata.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: loc },
      properties: {
        kind: 'pfr_parking',
        name: area.water,
        water: area.water,
        source: 'ny-open-data',
        href: 'https://data.ny.gov/Recreation/Public-Fishing-Rights-Parking-Areas/9vef-6whi',
        objectId: area.id,
        town: area.town ?? '',
        county: area.county ?? '',
        road: area.road ?? '',
        parkingNumber: area.parkingNumber ?? '',
        stocked: area.stocked ?? '',
        troutPresent: area.troutPresent ?? '',
        mapHref: area.mapHref ?? '',
        rulesHref: area.rulesHref ?? '',
      },
    });
  }

  for (const dec of decPoints) {
    const loc = pointCoord(dec.geometry);
    if (!loc) continue;
    const match = socrata.find(
      (area) =>
        area.lat != null
        && area.lon != null
        && distanceMeters(loc, [area.lon, area.lat]) < thresholdMeters,
    );
    if (match) {
      dec.properties = {
        ...dec.properties,
        town: match.town ?? dec.properties.town,
        county: match.county ?? dec.properties.county,
        road: match.road ?? dec.properties.road,
        parkingNumber: match.parkingNumber ?? dec.properties.parkingNumber,
        stocked: match.stocked ?? dec.properties.stocked,
        troutPresent: match.troutPresent ?? dec.properties.troutPresent,
        mapHref: match.mapHref ?? dec.properties.mapHref,
        rulesHref: match.rulesHref ?? dec.properties.rulesHref,
      };
    }
  }

  return [...decPoints, ...keptSocrata];
}