import { mergeBackcountryLoads } from '@/lib/backcountry/backcountry-merge';
import { emptyBackcountryLoad } from '@/lib/backcountry/load-result';
import { backcountrySourcesForBbox } from '@/lib/backcountry/source-routing';
import { isBackcountryApiSource, type BackcountryApiSourceId } from '@/lib/backcountry/sources';
import { BACKCOUNTRY_POINT_KINDS } from '@/lib/maps/layers/backcountry-meta';
import type { BackcountryFeatureProperties } from '@/lib/backcountry/types';
import { loadAtBackcountry } from '@/lib/backcountry/at';
import { loadCtProtectedBackcountry } from '@/lib/backcountry/ct-protected';
import { loadMaBackcountry } from '@/lib/backcountry/ma';
import { loadPaDcnrBackcountry } from '@/lib/backcountry/pa-dcnr';
import { loadNhBackcountry } from '@/lib/backcountry/nh';
import { loadNyDecBackcountry } from '@/lib/backcountry/ny-dec';
import { loadPadUsBackcountry } from '@/lib/backcountry/pad-us';
import { loadUsfsBackcountry } from '@/lib/backcountry/usfs';
import { loadVtBackcountry } from '@/lib/backcountry/vt';
import { loadCommunityBackcountry } from '@/lib/backcountry/community';
import { mapOpenHref, type MapHubSearchItem } from '@/lib/maps/map-hub-search';

/** Northeast overview used to seed hub search with named backcountry features. */
export const BACKCOUNTRY_HUB_SEARCH_BBOX = '-74.8,42.0,-70.5,45.5';

const LOADERS: Record<
  Exclude<BackcountryApiSourceId, 'community'>,
  (opts: { bbox: string; zoom: number }) => ReturnType<typeof loadNyDecBackcountry>
> = {
  'ny-dec': loadNyDecBackcountry,
  at: loadAtBackcountry,
  usfs: loadUsfsBackcountry,
  'pad-us': loadPadUsBackcountry,
  nh: loadNhBackcountry,
  vt: loadVtBackcountry,
  ma: loadMaBackcountry,
  ct: loadCtProtectedBackcountry,
  'pa-dcnr': loadPaDcnrBackcountry,
};

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

export function backcountryHubGroupForKind(
  kind: BackcountryFeatureProperties['kind'],
): MapHubSearchItem['group'] | null {
  if (kind === 'trail' || kind === 'at_trail') return 'backcountry_trails';
  if (kind === 'public_land') return 'backcountry_land';
  if ((BACKCOUNTRY_POINT_KINDS as readonly string[]).includes(kind)) return 'backcountry_sites';
  return null;
}

function representativeLngLat(geometry: GeoJSON.Geometry): { lng: number; lat: number } | null {
  if (geometry.type === 'Point') {
    const [lon, lat] = geometry.coordinates;
    return Number.isFinite(lon) && Number.isFinite(lat) ? { lng: lon, lat } : null;
  }
  if (geometry.type === 'MultiPoint' && geometry.coordinates[0]) {
    const [lon, lat] = geometry.coordinates[0];
    return Number.isFinite(lon) && Number.isFinite(lat) ? { lng: lon, lat } : null;
  }
  if (geometry.type === 'LineString' && geometry.coordinates[0]) {
    const [lon, lat] = geometry.coordinates[0];
    return Number.isFinite(lon) && Number.isFinite(lat) ? { lng: lon, lat } : null;
  }
  if (geometry.type === 'MultiLineString' && geometry.coordinates[0]?.[0]) {
    const [lon, lat] = geometry.coordinates[0][0];
    return Number.isFinite(lon) && Number.isFinite(lat) ? { lng: lon, lat } : null;
  }
  if (geometry.type === 'Polygon' && geometry.coordinates[0]?.[0]) {
    const [lon, lat] = geometry.coordinates[0][0];
    return Number.isFinite(lon) && Number.isFinite(lat) ? { lng: lon, lat } : null;
  }
  return null;
}

export function backcountryFeaturesToHubItems(
  features: GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[],
): MapHubSearchItem[] {
  const items: MapHubSearchItem[] = [];
  const seen = new Set<string>();

  for (const feature of features) {
    const props = feature.properties;
    const group = backcountryHubGroupForKind(props.kind);
    if (!group) continue;

    const name = props.name?.trim();
    if (!name || name.length < 2) continue;

    const coords = representativeLngLat(feature.geometry);
    if (!coords) continue;

    const id = `${props.source}-${props.objectId}-${props.kind}`;
    if (seen.has(id)) continue;
    seen.add(id);

    const href = props.href?.startsWith('/') ? props.href : null;

    items.push({
      id,
      group,
      title: name,
      subtitle: props.state ? `${props.kind.replace(/_/g, ' ')} · ${props.state}` : props.kind.replace(/_/g, ' '),
      href,
      mapHref:
        props.source === 'community' && props.communityPinId
          ? `/map/backcountry?pin=${encodeURIComponent(props.communityPinId)}&lat=${coords.lat}&lng=${coords.lng}&zoom=13`
          : mapOpenHref('backcountry', coords.lat, coords.lng),
      search: haystack(name, props.kind, props.state, props.source, 'backcountry'),
    });
  }

  return items;
}

export async function loadBackcountryHubSearchItems(): Promise<MapHubSearchItem[]> {
  const bbox = BACKCOUNTRY_HUB_SEARCH_BBOX;
  const zoom = 8;
  const sources = backcountrySourcesForBbox(bbox);
  const [communityBody, ...gisBodies] = await Promise.all([
    loadCommunityBackcountry().catch(() => emptyBackcountryLoad()),
    ...sources.map(async (source) => {
      if (!isBackcountryApiSource(source)) {
        return { source, body: emptyBackcountryLoad() };
      }
      try {
        const body = await LOADERS[source]({ bbox, zoom });
        return { source, body };
      } catch {
        return { source, body: emptyBackcountryLoad() };
      }
    }),
  ]);
  const loaded = [{ source: 'community' as const, body: communityBody }, ...gisBodies];
  const split = mergeBackcountryLoads(loaded);
  const features = [
    ...split.trails,
    ...split.atTrails,
    ...split.publicLand,
    ...Object.values(split.points).flat(),
  ] as GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[];
  return backcountryFeaturesToHubItems(features);
}