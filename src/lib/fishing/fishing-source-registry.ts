import { emptyFishingGisLoad } from './fishing-load-result';
import type { FishingGisLoadResult, FishingGisSourceId } from './fishing-gis-types';
import { fishingSourceMeta, type FishingSourceMeta } from './fishing-source-meta';
import { loadCtFishing } from './ct-fishing';
import { loadMaFishing } from './ma-fishing';
import { loadMeFishing } from './me-fishing';
import { loadNjFishing } from './nj-fishing';
import { loadPaFishing } from './pa-fishing';
import { loadRiFishing } from './ri-fishing';
import { loadNhFishing } from './nh-fishing';
import { loadNyDecFishing } from './ny-dec-fishing';
import { loadVtFishing } from './vt-fishing';

/** Server-only: a source's meta plus its loader. */
export type FishingSourceDef = FishingSourceMeta & {
  loader: (options: { bbox: string; zoom: number }) => Promise<FishingGisLoadResult>;
  /** Seconds. Default 86,400; shorter for loaders that join current-season stocking dates. */
  cacheSeconds?: number;
};

export const DEFAULT_FISHING_CACHE_SECONDS = 86_400;

const LOADERS: Record<FishingGisSourceId, FishingSourceDef['loader']> = {
  'ny-dec': loadNyDecFishing,
  vt: loadVtFishing,
  nh: loadNhFishing,
  ma: loadMaFishing,
  pa: loadPaFishing,
  ct: loadCtFishing,
  nj: loadNjFishing,
  ri: loadRiFishing,
  me: loadMeFishing,
};

/** Loaders that join current-season stocking dates refresh faster than the 24 h default. */
const CACHE_SECONDS: Partial<Record<FishingGisSourceId, number>> = { ma: 6 * 3600, ct: 6 * 3600 };

export function getFishingSource(id: string): FishingSourceDef | null {
  const meta = fishingSourceMeta(id);
  if (!meta) return null;
  return { ...meta, loader: LOADERS[meta.id], cacheSeconds: CACHE_SECONDS[meta.id] };
}

/** An empty, `degraded` result for a failed state host (never cached, so the next move retries). */
export function degradedFishingLoad(error: unknown): FishingGisLoadResult {
  return {
    ...emptyFishingGisLoad(),
    degraded: true,
    degradedReason: error instanceof Error ? error.message.slice(0, 120) : 'load failed',
  };
}
