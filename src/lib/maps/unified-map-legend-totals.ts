import { ACTIVITIES, isActivity } from '@/lib/activities';
import { CHALLENGE_PEAK_MAP_COUNT } from '@/lib/maps/challenge-peaks-map-meta';
import { communityPinChips } from '@/lib/maps/community-map-legend';
import { backcountryCountsUrl, backcountryPmtilesBaseUrl } from '@/lib/maps/backcountry-tiles-config';
import { backcountryLegendCountsFromLoad } from '@/lib/maps/layers/backcountry-legend-controls';
import { BACKCOUNTRY_POINT_KINDS } from '@/lib/maps/layers/backcountry-meta';
import { fishingLegendEntryCountsFromGis } from '@/lib/maps/layers/fishing-legend-controls';
import { fishingStaticWaterStationKindCounts } from '@/lib/maps/fishing-static-water-stations';
import { fishingCountsUrl, fishingPmtilesBaseUrl } from '@/lib/maps/fishing-tiles-config';
import { mergeFishingGisKindCounts } from '@/lib/maps/fishing-static-water-stations';
import { emptyFilters } from '@/lib/maps/map-explore';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry';
import { communityLegendId } from '@/lib/maps/objects/legend';
import { weatherLegendGroups } from '@/lib/maps/objects/weather-legend';
import type { MapObject } from '@/lib/maps/objects/types';
import { unifiedRouteActivityId } from '@/lib/maps/unified-map-legend-migrate';

/** Published tile totals (used for legend counts even when PMTiles env flags are off). */
export const PUBLIC_BACKCOUNTRY_TILES_BASE = 'https://tiles.bannquet.com/backcountry/v1';
export const PUBLIC_FISHING_TILES_BASE = 'https://tiles.bannquet.com/fishing/v1';

export type FishingPlaceLegendCounts = {
  river: number;
  lake: number;
  stocking: number;
  parking: number;
  putIns: number;
};

export type UnifiedLegendTotalCounts = {
  backcountry: Record<string, number>;
  fishing: Record<string, number>;
  weather: Record<string, number>;
  community: Record<string, number>;
};

function backcountryTilesBase(): string {
  return backcountryPmtilesBaseUrl() ?? PUBLIC_BACKCOUNTRY_TILES_BASE;
}

function fishingTilesBase(): string {
  return fishingPmtilesBaseUrl() ?? PUBLIC_FISHING_TILES_BASE;
}

export async function fetchBackcountryGisLegendCounts(): Promise<Record<string, number>> {
  const response = await fetch(backcountryCountsUrl(backcountryTilesBase()));
  if (!response.ok) throw new Error(`backcountry-counts: ${response.status}`);
  const body = (await response.json()) as {
    legendCounts?: Record<string, number>;
    featureCountByKind?: Record<string, number>;
  };
  if (body.legendCounts) return body.legendCounts;
  return backcountryLegendCountsFromLoad(body.featureCountByKind ?? {});
}

export async function fetchBackcountryCommunityPinCounts(origin: string): Promise<Record<string, number>> {
  const response = await fetch(`${origin}/api/backcountry/community`, { credentials: 'same-origin' });
  if (!response.ok) return {};
  const body = (await response.json()) as { counts?: Record<string, number> };
  return body.counts ?? {};
}

export async function loadBackcountryLegendTotals(origin: string): Promise<Record<string, number>> {
  const [tileCounts, community] = await Promise.all([
    fetchBackcountryGisLegendCounts(),
    fetchBackcountryCommunityPinCounts(origin),
  ]);
  if ('trail' in tileCounts || 'at_trail' in tileCounts) {
    return backcountryLegendCountsFromLoad(tileCounts, community);
  }
  const out = { ...tileCounts };
  for (const kind of BACKCOUNTRY_POINT_KINDS) {
    out[kind] = (out[kind] ?? 0) + (community[kind] ?? 0);
  }
  return out;
}

/** Tiles file may ship `legendCounts` (row keys) or `featureCountByKind` (GIS kinds). */
export async function fetchFishingGisKindCounts(): Promise<Record<string, number>> {
  const response = await fetch(fishingCountsUrl(fishingTilesBase()));
  if (!response.ok) throw new Error(`fishing-counts: ${response.status}`);
  const body = (await response.json()) as {
    legendCounts?: Record<string, number>;
    featureCountByKind?: Record<string, number>;
  };
  if (body.featureCountByKind) {
    return mergeFishingGisKindCounts(fishingStaticWaterStationKindCounts(), body.featureCountByKind);
  }
  if (body.legendCounts) return body.legendCounts;
  return mergeFishingGisKindCounts(fishingStaticWaterStationKindCounts(), {});
}

export function fishingLegendTotalsFromGis(
  gisKindCounts: Readonly<Record<string, number>>,
  placeCounts: FishingPlaceLegendCounts,
): Record<string, number> {
  return fishingLegendEntryCountsFromGis(gisKindCounts, placeCounts);
}

export async function loadFishingLegendTotals(
  placeCounts: FishingPlaceLegendCounts,
): Promise<Record<string, number>> {
  try {
    const gis = await fetchFishingGisKindCounts();
    if ('access' in gis || 'conditions' in gis) {
      return fishingLegendEntryCountsFromGis(fishingStaticWaterStationKindCounts(), placeCounts);
    }
    return fishingLegendEntryCountsFromGis(gis, placeCounts);
  } catch {
    return fishingLegendEntryCountsFromGis(fishingStaticWaterStationKindCounts(), placeCounts);
  }
}

/** Point counts from configured + loaded weather objects (not viewport). */
export function weatherLegendTotalCounts(objects: MapObject[]): Record<string, number> {
  const allWeatherRows = new Set(mapLayerRegistryLegendRowIds('weather'));
  const out: Record<string, number> = {};
  for (const toggle of weatherLegendGroups(objects, allWeatherRows)) {
    out[toggle.id] = toggle.count;
  }
  return out;
}

/** Crew content totals from the full community map payload (not filtered by map view). */
export function communityLegendTotalCounts(objects: MapObject[]): Record<string, number> {
  const out: Record<string, number> = {};
  const photos = objects.filter((o) => communityLegendId(o) === 'photos').length;
  if (photos > 0) out.photos = photos;

  for (const activity of ACTIVITIES) {
    const id = unifiedRouteActivityId(activity);
    let count = 0;
    for (const object of objects) {
      if (object.type !== 'route') continue;
      if (object.status && isActivity(object.status) && object.status === activity) count += 1;
    }
    if (count > 0) out[id] = count;
  }

  let pinTotal = 0;
  for (const chip of communityPinChips(objects, emptyFilters)) {
    out[chip.id] = chip.count;
    pinTotal += chip.count;
  }
  if (pinTotal > 0) out.pins = pinTotal;
  return out;
}

export async function loadUnifiedLegendTotalCounts(input: {
  origin: string;
  weatherObjects: MapObject[];
  communityObjects: MapObject[];
  placeCounts: FishingPlaceLegendCounts;
}): Promise<UnifiedLegendTotalCounts> {
  const [backcountry, fishing] = await Promise.all([
    loadBackcountryLegendTotals(input.origin).catch(() => ({})),
    loadFishingLegendTotals(input.placeCounts).catch(() => ({})),
  ]);
  return {
    backcountry: { ...backcountry, challenge_peaks: CHALLENGE_PEAK_MAP_COUNT },
    fishing,
    weather: weatherLegendTotalCounts(input.weatherObjects),
    community: communityLegendTotalCounts(input.communityObjects),
  };
}