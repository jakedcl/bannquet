import { distanceMeters } from '@/lib/backcountry/backcountry-merge';
import type { FishingGisKind, FishingGisLoadResult, FishingGisProperties, FishingGisSourceId } from './fishing-gis-types';

const POINT_KINDS = new Set<FishingGisKind>([
  'boat_launch',
  'fishing_pier',
  'fishing_access',
  'dec_parking',
  'kids_pond',
]);

const SOURCE_RANK: Record<FishingGisSourceId, number> = {
  nh: 0,
  vt: 1,
  'ny-dec': 2,
  ma: 3,
  pa: 4,
  ct: 5,
  nj: 6,
  ri: 7,
  me: 8,
  coops: 9,
  'coops-harbor': 9,
  'usgs-extra': 10,
};

function pointCoord(geometry: GeoJSON.Geometry): [number, number] | null {
  if (geometry.type === 'Point') {
    const c = geometry.coordinates;
    if (typeof c[0] === 'number' && typeof c[1] === 'number') return [c[0], c[1]];
  }
  return null;
}

function accessKindsMatch(a: FishingGisKind, b: FishingGisKind): boolean {
  if (a === b) return true;
  const access = new Set<FishingGisKind>(['fishing_access', 'boat_launch', 'dec_parking']);
  return access.has(a) && access.has(b);
}

export function dedupeFishingPointFeatures(
  features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
  thresholdMeters = 45,
): GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[] {
  const kept: typeof features = [];

  for (const feature of features) {
    const kind = feature.properties?.kind;
    const loc = feature.geometry ? pointCoord(feature.geometry) : null;
    if (!kind || !POINT_KINDS.has(kind) || !loc) {
      kept.push(feature);
      continue;
    }

    const state = feature.properties.state;
    let replaceAt = -1;
    for (let i = 0; i < kept.length; i++) {
      const other = kept[i]!;
      const otherKind = other.properties?.kind;
      const otherLoc = other.geometry ? pointCoord(other.geometry) : null;
      if (!otherKind || !otherLoc) continue;
      if (other.properties.state !== state) continue;
      if (!accessKindsMatch(kind, otherKind)) continue;
      if (distanceMeters(loc, otherLoc) >= thresholdMeters) continue;
      replaceAt = i;
      break;
    }

    if (replaceAt === -1) {
      kept.push(feature);
      continue;
    }

    const incumbent = kept[replaceAt]!;
    if (SOURCE_RANK[feature.properties.source] < SOURCE_RANK[incumbent.properties.source]) {
      kept[replaceAt] = feature;
    }
  }

  return kept;
}

export function mergeFishingGisLoads(loaded: FishingGisLoadResult[]): FishingGisLoadResult {
  const all = loaded.flatMap((body) => body.features);
  const points = all.filter((f) => POINT_KINDS.has(f.properties.kind));
  const rest = all.filter((f) => !POINT_KINDS.has(f.properties.kind));
  const mergedPoints = dedupeFishingPointFeatures(points);
  const features = [...rest, ...mergedPoints];
  const counts: Record<string, number> = {};
  for (const feature of features) {
    const kind = feature.properties.kind;
    counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return { type: 'FeatureCollection', features, counts };
}