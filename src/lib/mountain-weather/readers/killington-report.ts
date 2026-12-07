import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

/**
 * Killington's "Live On-Mountain Temperatures" block, read from the resort's
 * mountain report page (`killington.com/mountain-report`). It lists a
 * temperature for Killington Peak, Bear Mountain and the K-1 Lodge, with the
 * elevation, and nothing else: no wind, and **no time stamp**. The page is
 * built fresh on every request, but there is no way to tell how old a reading
 * is, so these are shown without an age and never count in the headline numbers.
 * This is a scrape of a public page, not a documented feed.
 */
export const KILLINGTON_DEF: SourceDef = {
  id: 'killington-report',
  org: 'Killington Resort',
  kind: 'measured',
  terms: 'non-commercial',
  url: 'https://www.killington.com/mountain-report',
  ttlSeconds: 300,
};

export const KILLINGTON_PAGE = 'https://www.killington.com/mountain-report';

export type KillingtonSensor = { name: string; elevationFt: number | null; tempF: number | null };

const text = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&deg;/g, '°').replace(/\s+/g, ' ').trim();

/** The sensors block of the page: what the station page shows as "everything the source sent". */
export function killingtonBlock(html: string): string {
  const block = /<section class="dor-sensors">[\s\S]*?<\/section>/.exec(html);
  if (!block) throw new Error('Killington page has no on-mountain temperature block');
  return block[0];
}

/** Pure parser. A reading without a number stays null; a missing block is an error. */
export function parseKillington(htmlOrBlock: string): KillingtonSensor[] {
  const block = htmlOrBlock.includes('dor-sensors') ? killingtonBlock(htmlOrBlock) : htmlOrBlock;
  const sensors: KillingtonSensor[] = [];
  for (const item of block.split('dor-sensor-item').slice(1)) {
    const name = /dor-sensor-name">([\s\S]*?)<\/div>/.exec(item)?.[1];
    if (!name) continue;
    const elevation = /dor-sensor-elevation">([\s\S]*?)<\/div>/.exec(item)?.[1];
    const temp = /dor-sensor-temp">([\s\S]*?)<\/div>/.exec(item)?.[1];
    const elevationFt = elevation ? Number(text(elevation).replace(/[^\d]/g, '')) || null : null;
    const t = temp ? /-?\d+(?:\.\d+)?/.exec(text(temp)) : null;
    sensors.push({ name: text(name), elevationFt, tempF: t ? Number(t[0]) : null });
  }
  if (sensors.length === 0) throw new Error('Killington temperature block was empty');
  return sensors;
}

let cached: (() => Promise<SourceResult<{ sensors: KillingtonSensor[]; block: string }>>) | null = null;

/** One request reads all three Killington temperatures; the block is kept for the station page's raw view. */
export function readKillington(): Promise<SourceResult<{ sensors: KillingtonSensor[]; block: string }>> {
  cached ??= cachedSourceRead({
    cacheKey: [KILLINGTON_DEF.id, 'sensors-v1'],
    def: KILLINGTON_DEF,
    read: async () => {
      const fetched = await fetchSourceBody(KILLINGTON_DEF.url, 12_000, { accept: 'text/html' });
      return buildSourceResult({
        fetched,
        parse: (html: string) => {
          const block = killingtonBlock(html);
          return { sensors: parseKillington(block), block };
        },
      });
    },
  });
  return cached();
}
