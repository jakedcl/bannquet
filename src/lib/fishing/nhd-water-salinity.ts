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
function ftypeIsSaline(ftype: string): boolean {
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

function ftypeIsFresh(ftype: string): boolean {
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

function salinityFromHits(hits: NhdSalinityHit[]): Pick<NhdSalinityResult, 'salinity' | 'reason'> {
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

  const response = await outsideFetch(url, { next: { revalidate: 7 * 24 * 3600 } }, 15_000);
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

async function fetchNhdSalinity(lat: number, lon: number): Promise<NhdSalinityResult> {
  const hits: NhdSalinityHit[] = [];
  for (const layerId of NHD_LAYERS) {
    try {
      hits.push(...(await queryNhdLayer(layerId, lat, lon)));
    } catch {
      // One layer failing should not block the other.
    }
  }
  const { salinity, reason } = salinityFromHits(hits);
  return { hits, salinity, reason };
}

/** Round to ~11 m so nearby launches share one cached NHD read. */
function cacheKey(lat: number, lon: number): string {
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
  ['nhd-water-salinity-v1'],
  { revalidate: 7 * 24 * 3600 },
);

export async function nhdSalinityNearPoint(lat: number, lon: number): Promise<NhdSalinityResult> {
  if (process.env.BANNQUET_NHD_UNCACHED === '1') {
    return fetchNhdSalinity(lat, lon);
  }
  return loadCachedNhdSalinity(cacheKey(lat, lon));
}