import { cachedSourceRead } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { outsideFetch } from '@/lib/outside-fetch';

export type NysmCamStill = {
  imageUrl: string;
  stid: string;
  timestampSec: number;
};

type PhotoRow = { timestamp: number; url: string; direction?: number };

const ORG = 'New York State Mesonet';
const LIST_API = 'https://api.nysmesonet.org/cam/index.php';
/** Same two-hour window as the Mesonet camera looper default. */
const LIST_WINDOW_SECONDS = 7200;

export function nysmCamListUrl(stid: string, now = new Date()): string {
  const start = new Date(now.getTime() - LIST_WINDOW_SECONDS * 1000);
  const startIso = start.toISOString().slice(0, 19) + '.000Z';
  return `${LIST_API}/list/nysm/${encodeURIComponent(stid)}/${startIso}/latest`;
}

export function latestNysmPhoto(photos: PhotoRow[] | undefined): PhotoRow | null {
  if (!photos?.length) return null;
  return photos[photos.length - 1] ?? null;
}

function sourceDefFor(stid: string): SourceDef {
  return {
    id: `nysm-cam:${stid}`,
    org: ORG,
    kind: 'measured',
    terms: 'reuse-ok',
    url: nysmCamListUrl(stid),
    ttlSeconds: 120,
    expectedEveryHours: 5 / 60,
  };
}

async function load(stid: string): Promise<SourceResult<NysmCamStill>> {
  const def = sourceDefFor(stid);
  const listUrl = def.url;
  try {
    const res = await outsideFetch(listUrl, {
      headers: { 'User-Agent': 'Bannquet-Weather-App (admin@bannquet.com)' },
      next: { revalidate: 0 },
    });
    if (!res.ok) {
      return {
        status: 'error',
        data: null,
        issuedAt: null,
        validFrom: null,
        validTo: null,
        sourceUrl: listUrl,
        error: `Mesonet camera list HTTP ${res.status}`,
      };
    }
    const body = (await res.json()) as { photos?: PhotoRow[] };
    const latest = latestNysmPhoto(body.photos);
    if (!latest?.url) {
      return {
        status: 'error',
        data: null,
        issuedAt: null,
        validFrom: null,
        validTo: null,
        sourceUrl: listUrl,
        error: 'No recent camera images in the list',
      };
    }
    const head = await outsideFetch(latest.url, {
      method: 'HEAD',
      headers: { 'User-Agent': 'Bannquet-Weather-App (admin@bannquet.com)' },
      next: { revalidate: 0 },
    });
    const issuedAt = head.headers.get('last-modified') ?? new Date(latest.timestamp * 1000).toUTCString();
    if (!head.ok) {
      return {
        status: 'error',
        data: null,
        issuedAt,
        validFrom: null,
        validTo: null,
        sourceUrl: latest.url,
        error: `Mesonet camera image HEAD HTTP ${head.status}`,
      };
    }
    return {
      status: 'ok',
      data: { imageUrl: latest.url, stid, timestampSec: latest.timestamp },
      issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl: latest.url,
    };
  } catch (err) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: listUrl,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

const caches = new Map<string, () => Promise<SourceResult<NysmCamStill>>>();

function readCached(stid: string): Promise<SourceResult<NysmCamStill>> {
  let fn = caches.get(stid);
  if (!fn) {
    const def = sourceDefFor(stid);
    fn = cachedSourceRead({
      cacheKey: [def.id],
      def,
      read: () => load(stid),
    });
    caches.set(stid, fn);
  }
  return fn();
}

/** Latest still for an NYS Mesonet site camera (stid matches the weather station id). */
export function readNysmCam(stid: string): Promise<SourceResult<NysmCamStill>> {
  return readCached(stid.toUpperCase());
}

export function parseNysmCamSourceId(sourceId: string | null): string | null {
  if (!sourceId?.startsWith('nysm-cam:')) return null;
  const stid = sourceId.slice('nysm-cam:'.length).trim();
  return stid || null;
}