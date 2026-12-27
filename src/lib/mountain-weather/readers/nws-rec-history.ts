import { cachedSourceRead, buildSourceResult } from '@/lib/mountain-weather/fetch-source';
import { parseRecBulletin } from '@/lib/mountain-weather/parse/rec';
import type { RecBulletin, RecOffice } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { mapPool } from '@/lib/mountain-weather/load-pool';

const USER_AGENT = 'Bannquet-Weather-App (admin@bannquet.com)';

/** Bulletins fetched at once: one at a time took up to 19 s and held the whole place page. */
const PRODUCT_POOL = 6;

export type RecBulletinEntry = {
  bulletin: RecBulletin;
  issuanceTime: string | null;
  productId: string | null;
  sourceUrl: string;
};

type ProductList = { '@graph'?: { id: string; issuanceTime?: string }[] };
type ProductDoc = { productText?: string; issuanceTime?: string };

async function fetchRecProductList(office: RecOffice): Promise<{ id: string; issuanceTime?: string }[]> {
  const listUrl = `https://api.weather.gov/products/types/REC/locations/${office}`;
  const listRes = await nwsApiFetch(listUrl, {
    headers: { 'User-Agent': USER_AGENT, Accept: 'application/ld+json' },
    next: { revalidate: 0 },
  });
  if (!listRes.ok) throw new Error(`REC list HTTP ${listRes.status}`);
  const list = (await listRes.json()) as ProductList;
  return list['@graph'] ?? [];
}

async function fetchRecProducts(office: RecOffice, limit = 20): Promise<RecBulletinEntry[]> {
  const products = (await fetchRecProductList(office)).slice(0, limit);
  const entries = await mapPool(products, PRODUCT_POOL, async (meta): Promise<RecBulletinEntry | null> => {
    const productUrl = `https://api.weather.gov/products/${meta.id}`;
    const productRes = await nwsApiFetch(productUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/ld+json' },
      next: { revalidate: 0 },
    });
    if (!productRes.ok) return null;
    const product = (await productRes.json()) as ProductDoc;
    const text = product.productText ?? '';
    if (!text.trim()) return null;
    const issuanceTime = product.issuanceTime ?? meta.issuanceTime ?? null;
    const parsed = buildSourceResult({
      fetched: { ok: true, text, issuedAt: issuanceTime, sourceUrl: productUrl },
      parse: (body) => parseRecBulletin(body, issuanceTime, meta.id),
      issuedAt: issuanceTime,
    });
    if (parsed.status === 'error' || !parsed.data) return null;
    return {
      bulletin: parsed.data,
      issuanceTime,
      productId: meta.id,
      sourceUrl: productUrl,
    };
  });
  const out = entries.filter((entry): entry is RecBulletinEntry => entry !== null);
  if (out.length === 0) throw new Error(`No REC products with parseable text for ${office}`);
  return out;
}

const historyReaders = new Map<RecOffice, () => Promise<SourceResult<RecBulletinEntry[]>>>();

export function readRecBulletinHistory(
  office: RecOffice,
  def: { id: string; url: string; ttlSeconds: number; expectedEveryHours?: number },
): Promise<SourceResult<RecBulletinEntry[]>> {
  let reader = historyReaders.get(office);
  if (!reader) {
    reader = cachedSourceRead({
      // Holds parsed text and outlives a deploy: bump the version when parseRecBulletin changes.
      cacheKey: [def.id, office, 'history-v2'],
      def,
      read: async () => {
        try {
          const entries = await fetchRecProducts(office);
          return {
            status: 'ok' as const,
            data: entries,
            issuedAt: entries[0]?.issuanceTime ?? null,
            validFrom: null,
            validTo: null,
            sourceUrl: def.url,
          };
        } catch (err) {
          return {
            status: 'error' as const,
            data: null,
            issuedAt: null,
            validFrom: null,
            validTo: null,
            sourceUrl: def.url,
            error: err instanceof Error ? err.message : String(err),
          };
        }
      },
    });
    historyReaders.set(office, reader);
  }
  return reader();
}