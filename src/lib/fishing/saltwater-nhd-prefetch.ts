import type { NhdSalinityMemory } from '@/lib/fishing/saltwater-spot-classify';
import type { NhdSalinityResult } from '@/lib/fishing/nhd-water-salinity';
import prefetch from '../../../config/fishing/saltwater-nhd-salinity.json';

type PrefetchFile = {
  version: number;
  keys: Record<string, 'freshwater' | 'saltwater' | 'unknown'>;
};

const file = prefetch as PrefetchFile;

/** Keys classified offline so cold saltwater GIS loads avoid hundreds of live USGS calls. */
export function seedSaltwaterNhdMemory(memory: NhdSalinityMemory): void {
  for (const [key, salinity] of Object.entries(file.keys)) {
    if (salinity !== 'freshwater' && salinity !== 'saltwater') continue;
    const result: NhdSalinityResult = {
      hits: [],
      salinity,
      reason: 'precomputed USGS NHD within 200 m (config/fishing/saltwater-nhd-salinity.json)',
    };
    memory.set(key, result);
  }
}