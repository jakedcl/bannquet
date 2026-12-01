import { outsideFetch } from '@/lib/outside-fetch';

export type ArcgisLayerRef = { id: number; name: string };

const TTL_MS = 6 * 3600 * 1000;
const cache = new Map<string, { at: number; layers: ArcgisLayerRef[] }>();

/** Layer list of a MapServer or FeatureServer, cached for a few hours. Throws if the host fails. */
export async function arcgisLayerIndex(serviceRoot: string): Promise<ArcgisLayerRef[]> {
  const hit = cache.get(serviceRoot);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.layers;
  const response = await outsideFetch(
    `${serviceRoot}?f=json`,
    { headers: { Accept: 'application/json', 'User-Agent': 'Bannquet (admin@bannquet.com)' } },
    20_000,
  );
  if (!response.ok) throw new Error(`ArcGIS layer list ${response.status}`);
  const body = (await response.json()) as { layers?: { id?: unknown; name?: unknown }[] };
  if (!Array.isArray(body.layers)) throw new Error('ArcGIS layer list missing');
  const layers = body.layers.flatMap((l) =>
    typeof l.id === 'number' && typeof l.name === 'string' ? [{ id: l.id, name: l.name.trim() }] : [],
  );
  cache.set(serviceRoot, { at: Date.now(), layers });
  return layers;
}

/**
 * Find a layer by name. Some publishers (PASDA) put a date at the end of the name and change the
 * id when they republish, so match by pattern and take the newest date (the highest trailing number).
 */
export function pickLayerByName(layers: ArcgisLayerRef[], pattern: RegExp): ArcgisLayerRef | null {
  const matches = layers.filter((l) => pattern.test(l.name));
  if (!matches.length) return null;
  const stamp = (name: string) => Number(/(\d{4,6})\s*$/.exec(name)?.[1] ?? 0);
  return matches.sort((a, b) => stamp(b.name) - stamp(a.name))[0] ?? null;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Class A Streams 202608" → "Aug 2026"; "Trout Stocked Sections 2026" → "2026"; otherwise null. */
export function layerNameDate(name: string): string | null {
  const six = /(\d{4})(\d{2})\s*$/.exec(name);
  if (six) {
    const month = Number(six[2]);
    if (month >= 1 && month <= 12) return `${MONTHS[month - 1]} ${six[1]}`;
  }
  const four = /\b(19|20)(\d{2})\s*$/.exec(name);
  return four ? `${four[1]}${four[2]}` : null;
}
