import { tileBuildGridBboxes } from '@/lib/backcountry/tile-build-region';
import { mergeFishingParkingFeatures } from '@/lib/fishing/fishing-parking-dedupe';
import type { FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { loadNyDecFishing } from '@/lib/fishing/ny-dec-fishing';
import { loadParkingAreas } from '@/lib/fishing/pfr';

const TILE_FETCH_ZOOM = 14;

function toBackcountryParking(
  feature: GeoJSON.Feature<GeoJSON.Point, Record<string, string>>,
): GeoJSON.Feature {
  const props = feature.properties;
  return {
    type: 'Feature',
    id: `fishing-parking-${props.objectId ?? props.name}`,
    geometry: feature.geometry,
    properties: {
      kind: 'parking',
      name: props.name ?? props.water ?? 'Parking',
      source: props.source === 'ny-open-data' ? 'ny-pfr' : 'ny-dec-fishing',
      state: 'NY',
      href: props.href ?? '',
      objectId: props.objectId ?? '',
    },
  };
}

/** NY angler parking merged with DEC fishing parking, as backcountry `parking` points for PMTiles. */
export async function loadFishingParkingForBackcountryTiles(options?: {
  gridStepDegrees?: number;
}): Promise<GeoJSON.Feature[]> {
  const bboxes = tileBuildGridBboxes(options?.gridStepDegrees ?? 1);
  const decParking: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] = [];
  const seen = new Set<string>();

  for (const bbox of bboxes) {
    try {
      const body = await loadNyDecFishing({ bbox, zoom: TILE_FETCH_ZOOM });
      for (const feature of body.features) {
        if (feature.properties?.kind !== 'dec_parking') continue;
        const key = feature.properties.objectId;
        if (seen.has(key)) continue;
        seen.add(key);
        decParking.push(feature as GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>);
      }
    } catch (error) {
      console.warn('DEC fishing parking tile fetch failed for bbox', bbox, error);
    }
  }

  let socrata: Awaited<ReturnType<typeof loadParkingAreas>>['areas'] = [];
  try {
    socrata = (await loadParkingAreas()).areas;
  } catch (error) {
    console.warn('PFR parking did not load for backcountry tiles:', error);
  }

  const merged = mergeFishingParkingFeatures(socrata, decParking);
  return merged.map(toBackcountryParking);
}