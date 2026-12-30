import { cachedSourceRead, buildSourceResult } from '@/lib/mountain-weather/fetch-source';
import { freshnessFromIssued, mergeFreshness } from '@/lib/mountain-weather/freshness';
import type { NwsTextProduct } from '@/lib/mountain-weather/bulletin-types';
import { parseHwoProduct } from '@/lib/mountain-weather/parse/hwo';
import { readHwoBtv } from '@/lib/mountain-weather/readers/nws-hwo-btv';
import { fetchLatestNwsProductText } from '@/lib/mountain-weather/readers/nws-product-text';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

function hwoDef(office: MountainWfo): SourceDef {
  return {
    id: `nws-${office.toLowerCase()}-hwo`,
    org: `National Weather Service ${office}`,
    kind: 'official',
    terms: 'reuse-ok',
    url: `https://api.weather.gov/products/types/HWO/locations/${office}`,
    ttlSeconds: 1800,
    expectedEveryHours: 12,
  };
}

async function loadHwo(office: MountainWfo): Promise<SourceResult<NwsTextProduct>> {
  const def = hwoDef(office);
  try {
    const fetched = await fetchLatestNwsProductText('HWO', office);
    const base = buildSourceResult({
      fetched: { ok: true, text: fetched.text, issuedAt: fetched.issuanceTime, sourceUrl: fetched.sourceUrl },
      parse: (text) => parseHwoProduct(text, fetched.productId),
      issuedAt: fetched.issuanceTime,
    });
    if (base.status === 'error' || !base.data) return base;
    return mergeFreshness(freshnessFromIssued(base.issuedAt, def.expectedEveryHours), base);
  } catch (err) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: def.url,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

const officeReaders = new Map<MountainWfo, () => Promise<SourceResult<NwsTextProduct>>>();

/** Hazardous Weather Outlook for one office. Burlington reuses the site reader. */
export async function readHwoForOffice(office: MountainWfo): Promise<SourceResult<NwsTextProduct>> {
  if (office === 'BTV') return readHwoBtv();
  let reader = officeReaders.get(office);
  if (!reader) {
    const def = hwoDef(office);
    reader = cachedSourceRead({
      cacheKey: [def.id, office],
      def,
      read: () => loadHwo(office),
    });
    officeReaders.set(office, reader);
  }
  return reader();
}
