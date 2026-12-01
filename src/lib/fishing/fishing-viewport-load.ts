import { emptyFishingGisLoad } from './fishing-load-result';
import { mergeFishingGisLoads } from './fishing-gis-client';
import type { FishingGisLoadResult, FishingGisSourceId } from './fishing-gis-types';

export type FishingViewportLoad = {
  merged: FishingGisLoadResult;
  /** Per-source results worth remembering as "last good". */
  good: Map<FishingGisSourceId, FishingGisLoadResult>;
  failed: FishingGisSourceId[];
};

/**
 * Load every in-view source. One failing or degraded source never blanks the others:
 * it falls back to its last good data, or to nothing.
 */
export async function loadFishingViewport(
  sources: FishingGisSourceId[],
  fetchOne: (source: FishingGisSourceId) => Promise<FishingGisLoadResult>,
  lastGood: ReadonlyMap<FishingGisSourceId, FishingGisLoadResult>,
): Promise<FishingViewportLoad> {
  const good = new Map<FishingGisSourceId, FishingGisLoadResult>();
  const failed: FishingGisSourceId[] = [];

  const loaded = await Promise.all(
    sources.map(async (source) => {
      try {
        const body = await fetchOne(source);
        if (body.degraded) throw new Error(body.degradedReason ?? 'degraded');
        good.set(source, body);
        return body;
      } catch {
        failed.push(source);
        return lastGood.get(source) ?? emptyFishingGisLoad();
      }
    }),
  );

  return { merged: mergeFishingGisLoads(loaded), good, failed };
}
