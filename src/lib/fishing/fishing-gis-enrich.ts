import { unstable_cache } from 'next/cache';
import type { FishingGisLoadResult, FishingGisProperties } from '@/lib/fishing/fishing-gis-types';
import { loadFreshwaterSpotRowsFromCatalog } from '@/lib/catalog/load-freshwater-spots.server';
import { loadSaltwaterBoardRowsFromCatalog } from '@/lib/catalog/load-saltwater-spots.server';
import { fishingGisBannquetLink } from '@/lib/fishing/fishing-gis-bannquet-link';

async function loadInternalHrefByFeatureId(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const freshwater = await loadFreshwaterSpotRowsFromCatalog();
    for (const row of freshwater) {
      if (row.href && !row.external && row.href.startsWith('/')) {
        out[row.id] = row.href;
      }
    }
  } catch (error) {
    console.error('Freshwater catalog href index did not load for GIS enrich', error);
  }
  try {
    const salt = await loadSaltwaterBoardRowsFromCatalog();
    for (const row of salt) {
      if (row.href && !row.external && row.href.startsWith('/')) {
        out[row.id] = row.href;
      }
    }
  } catch (error) {
    console.error('Saltwater catalog href index did not load for GIS enrich', error);
  }
  return out;
}

const cachedHrefById = unstable_cache(loadInternalHrefByFeatureId, ['fishing-gis-href-by-id-v2'], {
  revalidate: 3600,
  tags: ['fishing-gis-href', 'catalog'],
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
