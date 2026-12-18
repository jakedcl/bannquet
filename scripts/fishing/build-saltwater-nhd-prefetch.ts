/**
 * Regenerate config/fishing/saltwater-nhd-salinity.json (not CI).
 * Usage: npx tsx scripts/fishing/build-saltwater-nhd-prefetch.ts
 */
import { writeFileSync } from 'node:fs';
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox';
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry';
import { loadCtFishing } from '@/lib/fishing/ct-fishing';
import { loadMaFishing } from '@/lib/fishing/ma-fishing';
import { loadMeFishing } from '@/lib/fishing/me-fishing';
import { loadNjFishing } from '@/lib/fishing/nj-fishing';
import { accessSpotNeedsNhd } from '@/lib/fishing/saltwater-spot-classify';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';
import { fetchNhdSalinity, nhdSalinityCacheKey } from '@/lib/fishing/nhd-water-salinity';

const LOADERS = [
  ['nj', loadNjFishing, 12],
  ['ct', loadCtFishing, 12],
  ['me', loadMeFishing, 12],
  ['ma', loadMaFishing, 8],
] as const;

async function main() {
  process.env.BANNQUET_NHD_UNCACHED = '1';
  const keys = new Set<string>();
  for (const [code, loader, zoom] of LOADERS) {
    const bbox = STATE_VIEW_BOUNDS[code.toUpperCase() as keyof typeof STATE_VIEW_BOUNDS].join(',');
    const raw = await loader({ bbox, zoom });
    for (const feature of raw.features) {
      const props = feature.properties;
      if (!props) continue;
      const kind = props.kind as FishingGisKind;
      if (!accessSpotNeedsNhd(kind, props)) continue;
      const point = locationFromGeometry(feature.geometry);
      if (!point) continue;
      keys.add(nhdSalinityCacheKey(point.lat, point.lon));
    }
  }

  const entries: Record<string, 'freshwater' | 'saltwater' | 'unknown'> = {};
  const list = [...keys];
  let index = 0;
  const concurrency = 6;
  async function worker() {
    for (;;) {
      const slot = index;
      index += 1;
      if (slot >= list.length) return;
      const key = list[slot]!;
      const [latRaw, lonRaw] = key.split(',');
      const result = await fetchNhdSalinity(Number(latRaw), Number(lonRaw));
      entries[key] = result.salinity ?? 'unknown';
      if (slot % 50 === 0) console.error(`NHD prefetch ${slot + 1}/${list.length}`);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => worker()));

  const out = {
    version: 1,
    generatedAt: new Date().toISOString(),
    keyCount: list.length,
    keys: entries,
  };
  writeFileSync('config/fishing/saltwater-nhd-salinity.json', `${JSON.stringify(out, null, 2)}\n`);
  console.log(`Wrote ${list.length} keys to config/fishing/saltwater-nhd-salinity.json`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});