import { unstable_cache } from 'next/cache';
import { attachHonesty } from '@/lib/mountain-weather/official-maps/catalog-honesty';
import { formatEt } from '@/lib/mountain-weather/format-display';
import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import { mapPool } from '@/lib/mountain-weather/load-pool';
import { headImageMeta, pickNewestImageUrl } from '@/lib/mountain-weather/official-maps/head-image';
import { MAP_PRODUCTS, type MapProductDef, type QuestionSection } from '@/lib/mountain-weather/official-maps/product-defs';
import type { OfficialMapCard, OfficialMapsBundle, ResolvedMapVariant } from '@/lib/mountain-weather/official-maps/types';
import { OFFICIAL_MAP_KIND_LABELS, OLD_GRAPHIC_DAYS } from '@/lib/mountain-weather/official-maps/types';
import {
  defaultVariantKey,
  setSfav2HorizonUrls,
  variantSpecForProduct,
} from '@/lib/mountain-weather/official-maps/variant-url';
import {
  isNdfdNePeriodProduct,
  ndfdNePeriodOptionLabels,
  ndfdNePeriodTimingNote,
} from '@/lib/mountain-weather/official-maps/ndfd-ne-period-labels';
import {
  defaultOfficeForPlaceContext,
  placeProductPanel,
  placeProductVisible,
  type OfficialMapPlaceContext,
} from '@/lib/mountain-weather/official-maps/map-product-coverage';
import type { ErhWfo } from '@/lib/mountain-weather/official-maps/wfo';
import { isMountainWfo } from '@/lib/mountain-weather/nws-office';

/** Map images checked at once; one at a time took up to 9 s. */
const RESOLVE_POOL = 6;

async function resolveSpec(
  product: MapProductDef,
  variantKey: string,
): Promise<ResolvedMapVariant | null> {
  const spec = variantSpecForProduct(product, variantKey);
  if (!spec) return null;

  let imageUrl = spec.imageUrl;
  let lastModified: string | null = null;
  let httpOk = false;

  if (spec.imageUrlCandidates?.length) {
    const picked = await pickNewestImageUrl(spec.imageUrlCandidates);
    imageUrl = picked.url;
    lastModified = picked.lastModified;
    httpOk = picked.ok;
  } else {
    const meta = await headImageMeta(imageUrl);
    httpOk = meta.ok;
    lastModified = meta.lastModified;
  }

  if (!httpOk) return null;

  const ageDays =
    lastModified != null ? (Date.now() - Date.parse(lastModified)) / (24 * 3_600_000) : null;
  const base: ResolvedMapVariant = {
    imageUrl,
    pageUrl: spec.pageUrl,
    operator: spec.operator,
    officialProductName: product.officialProductName,
    description: product.description,
    kindLabel: OFFICIAL_MAP_KIND_LABELS[product.kind],
    lastModified,
    lastModifiedEt: lastModified ? formatEt(lastModified) : null,
    stale: ageDays != null && ageDays > 2,
    veryOld: ageDays != null && ageDays > OLD_GRAPHIC_DAYS,
    httpOk,
  };
  if (product.picker?.type === 'period' && isNdfdNePeriodProduct(product.id)) {
    const referenceIso = lastModified ?? new Date().toISOString();
    const periodOptionLabels = ndfdNePeriodOptionLabels(product.id, referenceIso);
    const period = Number(variantKey);
    base.periodOptionLabels = periodOptionLabels;
    base.periodLabel = periodOptionLabels[String(period)] ?? null;
    base.periodTimingNote = ndfdNePeriodTimingNote(product.id, period, referenceIso);
  }
  return base;
}

async function discoverSfav2Horizons(): Promise<Record<string, string>> {
  const page = 'https://www.nohrsc.noaa.gov/snowfall/';
  const fetched = await fetchSourceBody(page, 12_000);
  if (!fetched.ok) return {};
  const urls: Record<string, string> = {};
  const re = /sfav2_CONUS_(06|24|48|72)h_(\d{10})\.png/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fetched.text)) !== null) {
    const horizon = `${m[1]}h`;
    const token = `sfav2_CONUS_${m[1]}h_${m[2]}.png`;
    const yyyymm = m[2].slice(0, 6);
    urls[horizon] = `https://www.nohrsc.noaa.gov/snowfall/data/${yyyymm}/${token}`;
  }
  if (!Object.keys(urls).length) {
    const one = fetched.text.match(/sfav2_CONUS_[^"'\s]+\.png/i)?.[0];
    if (one) {
      const yyyymm = one.match(/(\d{6})/)?.[1] ?? '';
      const horizon = one.match(/sfav2_CONUS_(\d+h)_/i)?.[1] ?? '24h';
      urls[horizon] = `https://www.nohrsc.noaa.gov/snowfall/data/${yyyymm}/${one}`;
    }
  }
  return urls;
}

function sfav2Products(horizons: string[]): MapProductDef[] {
  return horizons.map((h) =>
    attachHonesty({
      id: `nohrsc-sfav2-${h}`,
      title: `NOHRSC snowfall analysis · ${h} · CONUS`,
      placement: 'more',
      questionSection: 'falling',
      wholeUs: true,
      operator: 'NOAA National Operational Hydrologic Remote Sensing Center',
      kind: 'modeled',
      pageUrl: 'https://www.nohrsc.noaa.gov/snowfall/',
      scope: 'always',
      snowHub: true,
      snowTab: true,
      coverage: 'conus',
    }),
  );
}

function pickerOptions(product: MapProductDef, sfav2Keys: string[]): string[] {
  if (product.picker?.type === 'office') return [...product.picker.offices];
  if (product.picker?.type === 'period') return product.picker.periods.map(String);
  if (product.id.startsWith('nohrsc-sfav2-')) return sfav2Keys.length ? sfav2Keys : ['24h'];
  return [];
}

function emptySections(): Record<QuestionSection, OfficialMapCard[]> {
  return { falling: [], coming: [], ground: [], sky: [], 'long-range': [] };
}

export type OfficialMapsQuery = {
  mapsHub?: boolean;
  snowHub?: boolean;
  snowTab?: boolean;
  /** Default office for picker cards (place office or BTV on hub). */
  defaultOffice?: string;
  /** Include Maine-only regional cards (hub or Maine places). */
  showMaineRegional?: boolean;
  /** When set, main vs More follow geographic coverage (hub leaves placement from catalog). */
  place?: OfficialMapPlaceContext;
};

function matchesProduct(product: MapProductDef, q: OfficialMapsQuery): boolean {
  if (q.mapsHub && !product.mapsHub) return false;
  if (q.snowHub && !product.snowHub) return false;
  if (q.snowTab && !product.snowTab) return false;
  return true;
}

function defaultOfficeForQuery(q: OfficialMapsQuery): ErhWfo {
  if (q.place) return defaultOfficeForPlaceContext(q.place);
  const raw = q.defaultOffice?.toUpperCase() ?? 'BTV';
  if (raw === 'BGM' || raw === 'BUF' || raw === 'PHI') return raw;
  if (isMountainWfo(raw)) return raw;
  return 'BTV';
}

async function loadOfficialMapsUncached(query: OfficialMapsQuery): Promise<OfficialMapsBundle> {
  const sfav2 = await discoverSfav2Horizons();
  setSfav2HorizonUrls(sfav2);
  const sfav2Keys = Object.keys(sfav2);
  const office = defaultOfficeForQuery(query);
  const mainBySection = emptySections();
  const moreBySection = emptySections();
  const failedProductIds: string[] = [];

  const products: MapProductDef[] = [...MAP_PRODUCTS, ...sfav2Products(sfav2Keys)];

  const wanted = products.filter((product) => {
    if (!matchesProduct(product, query)) return false;
    if (query.place) return placeProductVisible(product, query.place);
    return product.scope !== 'maine' || Boolean(query.showMaineRegional);
  });
  const checked = await mapPool(wanted, RESOLVE_POOL, async (product) => {
    const selected = defaultVariantKey(product, office);
    return { product, selected, resolved: await resolveSpec(product, selected) };
  });

  for (const { product, selected, resolved } of checked) {
    if (!resolved) {
      failedProductIds.push(product.id);
      continue;
    }

    const card: OfficialMapCard = {
      product,
      picker: product.picker,
      pickerOptions: pickerOptions(product, sfav2Keys),
      selectedVariant: selected,
      resolved,
      periodOptionLabels: resolved.periodOptionLabels,
    };
    const tier = query.place
      ? placeProductPanel(product, query.place)
      : product.placement === 'main-dropdown'
        ? 'main'
        : 'more';
    const bucket = tier === 'main' ? mainBySection : moreBySection;
    bucket[product.questionSection].push(card);
  }

  for (const section of Object.keys(mainBySection) as QuestionSection[]) {
    mainBySection[section].sort((a, b) => (a.product.mainOrder ?? 999) - (b.product.mainOrder ?? 999));
  }

  return {
    mainBySection,
    moreBySection,
    failedProductIds,
    resolvedAt: new Date().toISOString(),
  };
}

function cacheKey(query: OfficialMapsQuery): string[] {
  return [
    'official-maps-v6',
    query.mapsHub ? 'hub' : '',
    query.snowHub ? 'snow-hub' : '',
    query.snowTab ? 'snow-tab' : '',
    query.place ? `place-${query.place.office}-${query.place.state}-${query.place.lat.toFixed(2)}-${query.place.lng.toFixed(2)}` : '',
    query.place ? '' : (query.defaultOffice ?? 'BTV'),
    query.place ? '' : (query.showMaineRegional ? 'maine' : ''),
  ].filter(Boolean);
}

export function readOfficialMaps(query: OfficialMapsQuery): Promise<OfficialMapsBundle> {
  return unstable_cache(() => loadOfficialMapsUncached(query), cacheKey(query), {
    revalidate: 300,
  })();
}

/** Resolve one variant (API route / lazy picker). */
export async function resolveOfficialMapVariant(
  productId: string,
  variantKey: string,
): Promise<ResolvedMapVariant | null> {
  const sfav2 = await discoverSfav2Horizons();
  setSfav2HorizonUrls(sfav2);
  const sfav2Keys = Object.keys(sfav2);
  const product =
    MAP_PRODUCTS.find((p) => p.id === productId) ??
    sfav2Products(sfav2Keys).find((p) => p.id === productId);
  if (!product) return null;
  return resolveSpec(product, variantKey);
}