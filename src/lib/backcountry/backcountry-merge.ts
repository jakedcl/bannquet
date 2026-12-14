import type { BackcountryApiSourceId } from './sources';
import type { BackcountryKind } from './types';
import type { BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties } from './types';

export const BACKCOUNTRY_POINT_DEDUPE_METERS = 45;

const SOURCE_RANK: Record<string, number> = {
  'ny-dec': 0,
  nh: 0,
  vt: 0,
  ma: 0,
  at: 1,
  usfs: 2,
  'pad-us': 3,
  community: 100,
};

function sourceRank(source: string | undefined): number {
  if (!source) return 99;
  return SOURCE_RANK[source] ?? 50;
}

/** Whether two point kinds should collapse when they overlap the same site. */
export function backcountryDedupeKindsMatch(a: BackcountryKind, b: BackcountryKind): boolean {
  if (a === b) return true;
  const access = new Set<BackcountryKind>(['parking', 'trailhead']);
  return access.has(a) && access.has(b);
}

function pointLngLat(geometry: GeoJSON.Geometry): [number, number] | null {
  if (geometry.type === 'Point') {
    const c = geometry.coordinates;
    if (typeof c[0] === 'number' && typeof c[1] === 'number') return [c[0], c[1]];
  }
  return null;
}

export function distanceMeters(a: [number, number], b: [number, number]): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const r = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
}

type PointBucket = Exclude<BackcountryKind, 'trail' | 'at_trail'>;

export const BACKCOUNTRY_POINT_BUCKETS: PointBucket[] = [
  'shelter',
  'hut',
  'campsite',
  'firetower',
  'trailhead',
  'parking',
  'vista',
  'water_source',
];

export type SplitBackcountryCollections = {
  trails: GeoJSON.Feature[];
  atTrails: GeoJSON.Feature[];
  boundaries: GeoJSON.Feature[];
  publicLand: GeoJSON.Feature[];
  points: Record<PointBucket, GeoJSON.Feature[]>;
};

function emptyPointBuckets(): SplitBackcountryCollections['points'] {
  return {
    shelter: [],
    hut: [],
    campsite: [],
    firetower: [],
    trailhead: [],
    parking: [],
    vista: [],
    water_source: [],
  };
}

function copyCommunityAttribution(
  target: GeoJSON.Feature,
  from: GeoJSON.Feature,
): void {
  const fromProps = from.properties as BackcountryFeatureProperties | undefined;
  const toProps = target.properties as BackcountryFeatureProperties | undefined;
  if (!fromProps || !toProps) return;
  if (fromProps.source !== 'community' && !fromProps.communityPinId) return;
  if (fromProps.communityPinId) toProps.communityPinId = fromProps.communityPinId;
  if (fromProps.communityWho) toProps.communityWho = fromProps.communityWho;
  if (fromProps.communityHref) toProps.communityHref = fromProps.communityHref;
  if (fromProps.communityThumb) toProps.communityThumb = fromProps.communityThumb;
}

function featureKind(feature: GeoJSON.Feature): BackcountryKind | null {
  const kind = feature.properties?.kind;
  if (typeof kind !== 'string') return null;
  return kind as BackcountryKind;
}

export function dedupeBackcountryPointFeatures(
  features: GeoJSON.Feature[],
  thresholdMeters = BACKCOUNTRY_POINT_DEDUPE_METERS,
): GeoJSON.Feature[] {
  const kept: GeoJSON.Feature[] = [];

  for (const feature of features) {
    const kind = featureKind(feature);
    const loc = feature.geometry ? pointLngLat(feature.geometry) : null;
    if (!kind || !loc) {
      kept.push(feature);
      continue;
    }

    let replaceAt = -1;
    for (let i = 0; i < kept.length; i++) {
      const other = kept[i]!;
      const otherKind = featureKind(other);
      const otherLoc = other.geometry ? pointLngLat(other.geometry) : null;
      if (!otherKind || !otherLoc) continue;
      if (!backcountryDedupeKindsMatch(kind, otherKind)) continue;
      if (distanceMeters(loc, otherLoc) >= thresholdMeters) continue;
      replaceAt = i;
      break;
    }

    if (replaceAt === -1) {
      kept.push(feature);
      continue;
    }

    const incumbent = kept[replaceAt]!;
    const incSource = (incumbent.properties as BackcountryFeatureProperties | undefined)?.source;
    const nextSource = (feature.properties as BackcountryFeatureProperties | undefined)?.source;
    if (sourceRank(nextSource) < sourceRank(incSource)) {
      copyCommunityAttribution(feature, incumbent);
      kept[replaceAt] = feature;
    } else {
      copyCommunityAttribution(incumbent, feature);
    }
  }

  return kept;
}

/** Crew pins that share a site with an official point (same dedupe rules) draw on the official layer instead. */
export function communityPointsOnOwnLayer(
  communityFeatures: GeoJSON.Feature[],
  officialPointFeatures: GeoJSON.Feature[],
  thresholdMeters = BACKCOUNTRY_POINT_DEDUPE_METERS,
): GeoJSON.Feature[] {
  return communityFeatures.filter((feature) => {
    const kind = featureKind(feature);
    const loc = feature.geometry ? pointLngLat(feature.geometry) : null;
    if (!kind || !loc) return true;
    for (const official of officialPointFeatures) {
      const officialKind = featureKind(official);
      const officialLoc = official.geometry ? pointLngLat(official.geometry) : null;
      if (!officialKind || !officialLoc) continue;
      if (!backcountryDedupeKindsMatch(kind, officialKind)) continue;
      if (distanceMeters(loc, officialLoc) < thresholdMeters) return false;
    }
    return true;
  });
}

function dropUsfsTrailsWhenStatePresent(trails: GeoJSON.Feature[]): GeoJSON.Feature[] {
  const nhTrails = trails.some((f) => f.properties?.source === 'nh');
  const vtTrails = trails.some((f) => f.properties?.source === 'vt');
  const maTrails = trails.some((f) => f.properties?.source === 'ma');
  if (!nhTrails && !vtTrails && !maTrails) return trails;

  return trails.filter((f) => {
    const props = f.properties;
    if (!props || props.source !== 'usfs') return true;
    if (nhTrails && props.state === 'NH') return false;
    if (vtTrails && props.state === 'VT') return false;
    if (maTrails && props.state === 'MA') return false;
    return true;
  });
}

export function mergeBackcountryLoads(
  loaded: { source: BackcountryApiSourceId; body: BackcountryLoadResult }[],
): SplitBackcountryCollections {
  const split: SplitBackcountryCollections = {
    trails: [],
    atTrails: [],
    boundaries: [],
    publicLand: [],
    points: emptyPointBuckets(),
  };

  const pointScratch: GeoJSON.Feature[] = [];

  for (const { body } of loaded) {
    for (const feature of body.features) {
      const kind = feature.properties?.kind;
      if (kind === 'trail') split.trails.push(feature);
      else if (kind === 'at_trail') split.atTrails.push(feature);
      else if (kind === 'park_boundary') split.boundaries.push(feature);
      else if (kind === 'public_land') split.publicLand.push(feature);
      else if (kind && (BACKCOUNTRY_POINT_BUCKETS as readonly string[]).includes(kind)) {
        pointScratch.push(feature);
      }
    }
  }

  split.trails = dropUsfsTrailsWhenStatePresent(split.trails);

  for (const feature of dedupeBackcountryPointFeatures(pointScratch)) {
    const kind = featureKind(feature);
    if (!kind || !(kind in split.points)) continue;
    split.points[kind as PointBucket].push(feature);
  }

  return split;
}