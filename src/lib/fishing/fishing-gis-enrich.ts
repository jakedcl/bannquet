import { unstable_cache } from 'next/cache';
import type { FishingGisLoadResult, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { FRESHWATER_BOARD_MAX_LIMIT } from '@/lib/fishing/freshwater-board-query';
import { loadFreshwaterBoard } from '@/lib/fishing/freshwater-page-data';
import { hydrateSaltwaterWireRows } from '@/lib/fishing/saltwater-board-query';
import { loadSaltwaterPlacesPayload } from '@/lib/fishing/saltwater-places-load';
import { fishingGisBannquetLink } from '@/lib/fishing/fishing-gis-bannquet-link';

async function loadInternalHrefByFeatureId(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const board = await loadFreshwaterBoard('all', 'all', 0, {
      q: '',
      kind: 'all',
      offset: 0,
      limit: FRESHWATER_BOARD_MAX_LIMIT,
    });
    for (const row of board.rows) {
      if (row.href && !row.external && row.href.startsWith('/')) {
        out[row.id] = row.href;
      }
    }
  } catch (error) {
    console.error('Freshwater row href index did not load for GIS enrich', error);
  }
  try {
    const salt = await loadSaltwaterPlacesPayload('all');
    for (const row of hydrateSaltwaterWireRows(salt.rows)) {
      if (row.href && !row.external && row.href.startsWith('/')) {
        out[row.id] = row.href;
      }
    }
  } catch (error) {
    console.error('Saltwater row href index did not load for GIS enrich', error);
  }
  return out;
}

const cachedHrefById = unstable_cache(loadInternalHrefByFeatureId, ['fishing-gis-href-by-id-v1'], {
  revalidate: 3600,
  tags: ['fishing-gis-href'],
});

function enrichProperties(
  properties: FishingGisProperties,
  featureId: string,
  hrefById: Record<string, string>,
): FishingGisProperties {
  const fromBoard = hrefById[featureId];
  const inferred = fishingGisBannquetLink(properties as Record<string, string | undefined>, featureId);
  const bannquetHref = fromBoard ?? inferred?.href;
  if (!bannquetHref || properties.bannquetHref === bannquetHref) return properties;
  return { ...properties, bannquetHref };
}

export async function enrichFishingGisLoad(load: FishingGisLoadResult): Promise<FishingGisLoadResult> {
  const hrefById = await cachedHrefById();
  const features = load.features.map((feature) => {
    const featureId = String(feature.id ?? `${feature.properties.source}-${feature.properties.kind}-${feature.properties.objectId}`);
    return {
      ...feature,
      properties: enrichProperties(feature.properties, featureId, hrefById),
    };
  });
  return { ...load, features };
}