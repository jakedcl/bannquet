import { cachedSourceRead, buildSourceResult, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { freshnessFromIssued, mergeFreshness } from '@/lib/mountain-weather/freshness';
import {
  avalancheHasProse,
  avalancheProductQueryUrl,
  hasRatedDanger,
} from '@/lib/mountain-weather/avalanche-display';
import type { AvalancheMapLayerFeature, AvalancheProductBundle } from '@/lib/mountain-weather/avalanche-types';
import { parseAvalancheProduct } from '@/lib/mountain-weather/parse/avalanche';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

function productDef(mapLayer: AvalancheMapLayerFeature): SourceDef {
  const centerId = mapLayer.centerId;
  return {
    id: `avalanche-product-${centerId.toLowerCase()}-zone-${mapLayer.productId}`,
    org: centerId === 'MWAC' ? 'Mount Washington Avalanche Center' : 'NY DEC',
    kind: 'official',
    terms: 'reuse-ok',
    url: avalancheProductQueryUrl(centerId, mapLayer.productId),
    ttlSeconds: 1800,
    expectedEveryHours: 12,
    season: 'winter',
  };
}

const readerCache = new Map<string, () => Promise<SourceResult<AvalancheProductBundle>>>();

function bundleFromMapLayerOnly(mapLayer: AvalancheMapLayerFeature): AvalancheProductBundle {
  return parseAvalancheProduct('{}', mapLayer);
}

function isEmptyProduct(parsed: AvalancheProductBundle): boolean {
  return (
    !parsed.publishedTime &&
    !avalancheHasProse(parsed) &&
    parsed.dangerBands.length === 0 &&
    !hasRatedDanger(parsed)
  );
}

async function loadProduct(mapLayer: AvalancheMapLayerFeature): Promise<SourceResult<AvalancheProductBundle>> {
  const def = productDef(mapLayer);
  const url = def.url;
  const fetched = await fetchSourceBody(url);
  const base = buildSourceResult({
    fetched,
    parse: (text) => parseAvalancheProduct(text, mapLayer),
    issuedAt: undefined,
  });
  if (base.status === 'error' || !base.data) {
    if (mapLayer.offSeason) {
      const data = bundleFromMapLayerOnly(mapLayer);
      return {
        status: 'seasonal-off',
        data,
        issuedAt: data.lastKnownIssued,
        validFrom: mapLayer.startDate,
        validTo: mapLayer.endDate,
        sourceUrl: url,
      };
    }
    return { ...base, sourceUrl: url };
  }
  const parsed = base.data;
  if (isEmptyProduct(parsed) || (parsed.offSeason && !avalancheHasProse(parsed))) {
    const seasonal = bundleFromMapLayerOnly(mapLayer);
    return {
      status: 'seasonal-off',
      data: { ...seasonal, ...parsed, offSeason: true, lastKnownIssued: seasonal.lastKnownIssued },
      issuedAt: parsed.publishedTime ?? seasonal.lastKnownIssued,
      validFrom: parsed.publishedTime ?? mapLayer.startDate,
      validTo: parsed.expiresTime ?? mapLayer.endDate,
      sourceUrl: url,
    };
  }
  const expires = parsed.expiresTime ? Date.parse(parsed.expiresTime) : NaN;
  if (Number.isFinite(expires) && expires < Date.now()) {
    return {
      status: 'stale',
      data: parsed,
      issuedAt: parsed.publishedTime,
      validFrom: parsed.publishedTime,
      validTo: parsed.expiresTime,
      sourceUrl: url,
      error: 'Forecast expired',
    };
  }
  return mergeFreshness(freshnessFromIssued(parsed.publishedTime, def.expectedEveryHours), {
    ...base,
    data: parsed,
    issuedAt: parsed.publishedTime,
    validFrom: parsed.publishedTime,
    validTo: parsed.expiresTime,
    sourceUrl: url,
  });
}

export function readAvalancheProduct(
  mapLayer: AvalancheMapLayerFeature,
): Promise<SourceResult<AvalancheProductBundle>> {
  const key = `${mapLayer.centerId}:${mapLayer.productId}`;
  let reader = readerCache.get(key);
  if (!reader) {
    const def = productDef(mapLayer);
    const load = () => loadProduct(mapLayer);
    reader = cachedSourceRead({
      cacheKey: [def.id],
      def,
      read: load,
    });
    readerCache.set(key, reader);
  }
  return reader();
}

export function avalancheProductSourceDef(mapLayer: AvalancheMapLayerFeature): SourceDef {
  return productDef(mapLayer);
}