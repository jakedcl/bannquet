import { unstable_cache } from 'next/cache';
import { outsideFetch } from '@/lib/outside-fetch';

const NHD_QUERY_URL = 'https://hydro.nationalmap.gov/arcgis/rest/services/nhd/MapServer';

/** Layers: small-scale waterbody (10) and flowline (6) — enough for inland lake vs coast. */
const NHD_LAYERS = [10, 6] as const;

export type NhdSalinityHit = {
  layerId: number;
  ftype: string;
  fcode: number | null;
  name: string | null;
};

export type NhdSalinityResult = {
  hits: NhdSalinityHit[];
  /** Best-effort salinity read from NHD feature types near the point. */
  salinity: 'saltwater' | 'freshwater' | null;
  reason: string | null;
};

function text(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return null;
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return null;
}

function normalizeFtype(ftype: string): string {
  return ftype.toLowerCase().replace(/\s+/g, '');
}

/** NHD FType labels that indicate marine, estuarine, or coastal water. */
export function ftypeIsSaline(ftype: string): boolean {
  const key = normalizeFtype(ftype);
  return (
    key.includes('estuary')
    || key.includes('bay/inlet')
    || key.includes('bayinlet')
    || key.includes('sea/ocean')
    || key.includes('seaocean')
    || key.includes('harbor')
    || key.includes('coastal')
  );
}

export function ftypeIsFresh(ftype: string): boolean {
  const key = normalizeFtype(ftype);
  return (
    key.includes('lake/pond')
    || key.includes('lakepond')
    || key.includes('reservoir')
    || key.includes('playa')
    || key.includes('swampmarsh')
    || key.includes('glacier')
  );
}

export function salinityFromNhdHits(hits: NhdSalinityHit[]): Pick<NhdSalinityResult, 'salinity' | 'reason'> {
  const waterbody = hits.filter((hit) => hit.layerId === 10);
  const flow = hits.filter((hit) => hit.layerId === 6);
  const ordered = [...waterbody, ...flow];
  for (const hit of ordered) {
    if (ftypeIsSaline(hit.ftype)) {
      return { salinity: 'saltwater', reason: `USGS NHD ${hit.ftype} within 200 m` };
    }
  }
  for (const hit of ordered) {
    if (ftypeIsFresh(hit.ftype)) {
      return { salinity: 'freshwater', reason: `USGS NHD ${hit.ftype} within 200 m` };
    }
  }
  if (flow.length > 0) {
    return {
      salinity: null,
      reason: 'USGS NHD stream/river near point (tidal status unknown)',
    };
  }
  if (hits.length === 0) {
    return { salinity: null, reason: 'No USGS NHD water feature within 200 m' };
  }
  return { salinity: null, reason: `USGS NHD features lack a clear salinity type (${hits.map((h) => h.ftype).join(', ')})` };
}

async function queryNhdLayer(
  layerId: number,
  lat: number,
  lon: number,
): Promise<NhdSalinityHit[]> {
  const url = new URL(`${NHD_QUERY_URL}/${layerId}/query`);
  url.searchParams.set('f', 'json');
  url.searchParams.set('geometry', `${lon},${lat}`);
  url.searchParams.set('geometryType', 'esriGeometryPoint');
  url.searchParams.set('inSR', '4326');
  url.searchParams.set('spatialRel', 'esriSpatialRelIntersects');
  url.searchParams.set('distance', '200');
  url.searchParams.set('units', 'esriSRUnit_Meter');
  url.searchParams.set('outFields', 'FTYPE,FCode,GNIS_NAME');
  url.searchParams.set('returnGeometry', 'false');

  const response = await outsideFetch(url, { next: { revalidate: 7 * 24 * 3600 } }, 8_000);
  if (!response.ok) return [];
  const body = (await response.json()) as { features?: { attributes?: Record<string, unknown> }[] };
  const out: NhdSalinityHit[] = [];
  for (const feature of body.features ?? []) {
    const attrs = feature.attributes ?? {};
    const ftype = text(attrs.FTYPE);
    if (!ftype) continue;
    out.push({
      layerId,
      ftype,
      fcode: num(attrs.FCode),
      name: text(attrs.GNIS_NAME),
    });
  }
  return out;
}

export async function fetchNhdSalinity(lat: number, lon: number): Promise<NhdSalinityResult> {
  const hits: NhdSalinityHit[] = [];
  try {
    hits.push(...(await queryNhdLayer(10, lat, lon)));
  } catch {
    // Waterbody layer failing should not block flowline lookup.
  }
  let { salinity, reason } = salinityFromNhdHits(hits);
  if (salinity === null) {
    try {
      hits.push(...(await queryNhdLayer(6, lat, lon)));
    } catch {
      // Flowline is best-effort when waterbody was inconclusive.
    }
    ({ salinity, reason } = salinityFromNhdHits(hits));
  }
  return { hits, salinity, reason };
}

/** Round to ~11 m so nearby launches share one cached NHD read. */
export function nhdSalinityCacheKey(lat: number, lon: number): string {
  return `${lat.toFixed(4)},${lon.toFixed(4)}`;
}

const loadCachedNhdSalinity = unstable_cache(
  async (key: string) => {
    const [latRaw, lonRaw] = key.split(',');
    const lat = Number(latRaw);
    const lon = Number(lonRaw);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return { hits: [], salinity: null, reason: 'Invalid coordinates' } satisfies NhdSalinityResult;
    }
    return fetchNhdSalinity(lat, lon);
  },
  ['nhd-water-salinity-v2'],
  { revalidate: 7 * 24 * 3600 },
);

export async function nhdSalinityNearPoint(
  lat: number,
  lon: number,
  memory?: Map<string, NhdSalinityResult>,
): Promise<NhdSalinityResult> {
  const key = nhdSalinityCacheKey(lat, lon);
  if (memory?.has(key)) return memory.get(key)!;

  let result: NhdSalinityResult;
  if (process.env.BANNQUET_NHD_UNCACHED === '1') {
    result = await fetchNhdSalinity(lat, lon);
  } else {
    try {
      result = await loadCachedNhdSalinity(key);
    } catch {
      result = await fetchNhdSalinity(lat, lon);
    }
  }

  memory?.set(key, result);
  return result;
}

/** Prefetch NHD for many points in parallel (deduped by cache key) before per-spot classification. */
export async function prefetchNhdSalinity(
  points: { lat: number; lon: number }[],
  memory: Map<string, NhdSalinityResult>,
  concurrency = 24,
): Promise<void> {
  const keys = [...new Set(points.map((point) => nhdSalinityCacheKey(point.lat, point.lon)))];
  if (keys.length === 0) return;
  let index = 0;
  const workers = Math.min(concurrency, keys.length);
  async function worker(): Promise<void> {
    for (;;) {
      const slot = index;
      index += 1;
      if (slot >= keys.length) return;
      const key = keys[slot]!;
      if (memory.has(key)) continue;
      const [latRaw, lonRaw] = key.split(',');
      const lat = Number(latRaw);
      const lon = Number(lonRaw);
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const result = await fetchNhdSalinity(lat, lon);
      memory.set(key, result);
    }
  }
  await Promise.all(Array.from({ length: workers }, () => worker()));
}