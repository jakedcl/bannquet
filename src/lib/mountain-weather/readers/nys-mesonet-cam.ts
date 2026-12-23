import { cachedSourceRead } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { outsideFetch } from '@/lib/outside-fetch';

export type NysmCamStill = {
  imageUrl: string;
  stid: string;
  timestampSec: number;
};

type PhotoRow = { timestamp: number; url: string; direction?: number };

/** The list answered but had no photos: the camera itself is off, not our request. */
export const NYSM_NO_RECENT_IMAGES = 'No recent camera images in the list';

const ORG = 'New York State Mesonet';
const LIST_API = 'https://api.nysmesonet.org/cam/index.php';
/** Same two-hour window as the Mesonet camera looper default. */
const LIST_WINDOW_SECONDS = 7200;

export type NysmCamNetwork = 'nysm' | 'alpine';

export function parseNysmCamSourceId(sourceId: string | null): string | null {
  const parsed = parseNysmCamRef(sourceId);
  return parsed?.stid ?? null;
}

export function parseNysmCamRef(sourceId: string | null): { network: NysmCamNetwork; stid: string } | null {
  if (!sourceId?.startsWith('nysm-cam:')) return null;
  const rest = sourceId.slice('nysm-cam:'.length).trim();
  if (!rest) return null;
  if (rest.toLowerCase().startsWith('alpine:')) {
    const stid = rest.slice('alpine:'.length).trim();
    return stid ? { network: 'alpine', stid: stid.toUpperCase() } : null;
  }
  return { network: 'nysm', stid: rest.toUpperCase() };
}

export function nysmCamListUrl(stid: string, network: NysmCamNetwork = 'nysm', now = new Date()): string {
  const start = new Date(now.getTime() - LIST_WINDOW_SECONDS * 1000);
  const startIso = start.toISOString().slice(0, 19) + '.000Z';
  return `${LIST_API}/list/${network}/${encodeURIComponent(stid)}/${startIso}/latest`;
}

export function latestNysmPhoto(photos: PhotoRow[] | undefined): PhotoRow | null {
  if (!photos?.length) return null;
  return photos[photos.length - 1] ?? null;
}

function sourceDefFor(network: NysmCamNetwork, stid: string): SourceDef {
  const id = network === 'alpine' ? `nysm-cam:alpine:${stid}` : `nysm-cam:${stid}`;
  return {
    id,
    org: ORG,
    kind: 'measured',
    terms: 'reuse-ok',
    url: nysmCamListUrl(stid, network),
    ttlSeconds: 120,
    expectedEveryHours: 5 / 60,
  };
}

async function load(network: NysmCamNetwork, stid: string): Promise<SourceResult<NysmCamStill>> {
  const def = sourceDefFor(network, stid);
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
        error: NYSM_NO_RECENT_IMAGES,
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

function cacheKey(network: NysmCamNetwork, stid: string): string {
  return `${network}:${stid.toUpperCase()}`;
}

function readCached(network: NysmCamNetwork, stid: string): Promise<SourceResult<NysmCamStill>> {
  const key = cacheKey(network, stid);
  let fn = caches.get(key);
  if (!fn) {
    const def = sourceDefFor(network, stid.toUpperCase());
    fn = cachedSourceRead({
      cacheKey: [def.id],
      def,
      read: () => load(network, stid.toUpperCase()),
    });
    caches.set(key, fn);
  }
  return fn();
}

/** Latest still for an NYS Mesonet site camera (stid matches the weather station id). */
export function readNysmCam(stid: string, network: NysmCamNetwork = 'nysm'): Promise<SourceResult<NysmCamStill>> {
  return readCached(network, stid.toUpperCase());
}

/** Uncached read for availability probes (avoids Next incremental cache outside a request). */
export function readNysmCamUncached(stid: string, network: NysmCamNetwork = 'nysm'): Promise<SourceResult<NysmCamStill>> {
  return load(network, stid.toUpperCase());
}

/** Resolve network + station id from a webcam `sourceId`. */
export function nysmCamFromSourceId(sourceId: string | null): { network: NysmCamNetwork; stid: string } | null {
  return parseNysmCamRef(sourceId);
}