import { zonedStamp } from '@/lib/fishing/clock';
import { fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

export type CompassCctvNetwork = 'Maine' | 'NewHampshire' | 'Vermont';

export type CompassCctvStill = {
  imageUrl: string;
  cameraId: string;
  network: CompassCctvNetwork;
  /** Compass snapshot timestamp from C2C XML, when present. */
  snapshotTimestamp: string | null;
};

export const COMPASS_NE_CCTV_DEF: SourceDef = {
  id: 'compass-ne-cctv',
  org: 'New England Compass (511)',
  kind: 'measured',
  terms: 'reuse-ok',
  url: 'https://nec-por.ne-compass.com/NEC.XmlDataPortal/api/c2c',
  ttlSeconds: 300,
  expectedEveryHours: 1,
};

/** The feed loaded but does not list this camera. */
export const COMPASS_CAMERA_NOT_LISTED = 'Camera not in Compass snapshot feed';

const SNAPSHOT_TTL_MS = 5 * 60 * 1000;

type SnapshotEntry = {
  jpeg: Buffer;
  snapshotTimestamp: string | null;
  size: number;
};

type NetworkCache = {
  fetchedAtMs: number;
  byCameraId: Map<string, SnapshotEntry>;
};

const cacheRoot = globalThis as typeof globalThis & {
  __bannquetCompassCctvSnapshotCache?: Map<CompassCctvNetwork, NetworkCache>;
  __bannquetCompassCctvSnapshotInflight?: Map<CompassCctvNetwork, Promise<Map<string, SnapshotEntry>>>;
};

function snapshotCache(): Map<CompassCctvNetwork, NetworkCache> {
  if (!cacheRoot.__bannquetCompassCctvSnapshotCache) {
    cacheRoot.__bannquetCompassCctvSnapshotCache = new Map();
  }
  return cacheRoot.__bannquetCompassCctvSnapshotCache;
}

function snapshotFeedUrl(network: CompassCctvNetwork): string {
  return `${COMPASS_NE_CCTV_DEF.url}?networks=${encodeURIComponent(network)}&dataTypes=cctvSnapshotData`;
}

function parseSnapshotFeedXml(xml: string): Map<string, SnapshotEntry> {
  const byId = new Map<string, SnapshotEntry>();
  const marker = '<cctvSnapshot id="';
  let cursor = 0;
  while (cursor < xml.length) {
    const start = xml.indexOf(marker, cursor);
    if (start < 0) break;
    const idStart = start + marker.length;
    const idEnd = xml.indexOf('"', idStart);
    if (idEnd < 0) break;
    const cameraId = xml.slice(idStart, idEnd);
    const close = xml.indexOf('</cctvSnapshot>', idEnd);
    if (close < 0) break;
    const body = xml.slice(idEnd, close);
    const snippetOpen = body.indexOf('<snippet>');
    const snippetClose = body.indexOf('</snippet>');
    const snippet =
      snippetOpen >= 0 && snippetClose > snippetOpen
        ? body.slice(snippetOpen + '<snippet>'.length, snippetClose).trim()
        : '';
    if (snippet) {
      const snapshotTimestamp = /<timestamp>([^<]+)/i.exec(body)?.[1]?.trim() ?? null;
      const sizeRaw = /<size>(\d+)/i.exec(body)?.[1];
      try {
        const jpeg = Buffer.from(snippet, 'base64');
        if (jpeg.length >= 512) {
          byId.set(cameraId, {
            jpeg,
            snapshotTimestamp,
            size: sizeRaw ? Number(sizeRaw) : jpeg.length,
          });
        }
      } catch {
        // skip bad base64
      }
    }
    cursor = close + '</cctvSnapshot>'.length;
  }
  return byId;
}

function inflightLoads(): Map<CompassCctvNetwork, Promise<Map<string, SnapshotEntry>>> {
  if (!cacheRoot.__bannquetCompassCctvSnapshotInflight) {
    cacheRoot.__bannquetCompassCctvSnapshotInflight = new Map();
  }
  return cacheRoot.__bannquetCompassCctvSnapshotInflight;
}

async function fetchCompassCctvSnapshotMap(network: CompassCctvNetwork): Promise<Map<string, SnapshotEntry>> {
  const caches = snapshotCache();
  const existing = caches.get(network);
  if (existing && Date.now() - existing.fetchedAtMs < SNAPSHOT_TTL_MS) {
    return existing.byCameraId;
  }
  const feedUrl = snapshotFeedUrl(network);
  const fetched = await fetchSourceBody(feedUrl, 120_000);
  if (!fetched.ok) {
    throw new Error(fetched.error ?? `Compass CCTV snapshot feed failed (${network})`);
  }
  const byCameraId = parseSnapshotFeedXml(fetched.text);
  caches.set(network, { fetchedAtMs: Date.now(), byCameraId });
  return byCameraId;
}

export async function loadCompassCctvSnapshotMap(network: CompassCctvNetwork): Promise<Map<string, SnapshotEntry>> {
  const inflight = inflightLoads();
  let pending = inflight.get(network);
  if (!pending) {
    pending = fetchCompassCctvSnapshotMap(network).finally(() => {
      inflight.delete(network);
    });
    inflight.set(network, pending);
  }
  return pending;
}

export function compassCctvImageApiUrl(network: CompassCctvNetwork, cameraId: string): string {
  const params = new URLSearchParams({ network, id: cameraId });
  return `/api/weather/compass-cctv/snapshot?${params.toString()}`;
}

export function parseCompassCctvRef(
  sourceId: string | null,
): { network: CompassCctvNetwork; cameraId: string } | null {
  if (!sourceId?.startsWith('compass-cctv:')) return null;
  const rest = sourceId.slice('compass-cctv:'.length);
  const colon = rest.indexOf(':');
  if (colon < 1) return null;
  const network = rest.slice(0, colon) as CompassCctvNetwork;
  if (network !== 'Maine' && network !== 'NewHampshire' && network !== 'Vermont') return null;
  const cameraId = rest.slice(colon + 1).trim();
  return cameraId ? { network, cameraId } : null;
}

async function readCompassCctv(network: CompassCctvNetwork, cameraId: string): Promise<SourceResult<CompassCctvStill>> {
  const sourceUrl = snapshotFeedUrl(network);
  try {
    const map = await loadCompassCctvSnapshotMap(network);
    const entry = map.get(cameraId);
    if (!entry) {
      return {
        status: 'error',
        data: null,
        issuedAt: null,
        validFrom: null,
        validTo: null,
        sourceUrl,
        error: `${COMPASS_CAMERA_NOT_LISTED} (${cameraId})`,
      };
    }
    const imageUrl = compassCctvImageApiUrl(network, cameraId);
    const issuedAt =
      entry.snapshotTimestamp != null
        ? compassTimestampToIso(entry.snapshotTimestamp)
        : new Date().toISOString();
    return {
      status: 'ok',
      data: { imageUrl, cameraId, network, snapshotTimestamp: entry.snapshotTimestamp },
      issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl,
    };
  } catch (err) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Compass `2026:12:18:14:22:12`, a clock time in the Northeast → ISO UTC. */
export function compassTimestampToIso(raw: string): string {
  const parts = raw.split(':').map((p) => Number(p));
  if (parts.length < 6 || parts.some((n) => Number.isNaN(n))) return raw;
  const [y, mo, d, h, mi, s] = parts;
  return new Date(zonedStamp(`${y}-${mo}-${d} ${h}:${mi}`) + s * 1000).toISOString();
}

export function readCompassCctvUncached(
  network: CompassCctvNetwork,
  cameraId: string,
): Promise<SourceResult<CompassCctvStill>> {
  return readCompassCctv(network, cameraId);
}

export function readCompassCctvFromSourceId(sourceId: string | null): Promise<SourceResult<CompassCctvStill>> | null {
  const ref = parseCompassCctvRef(sourceId);
  if (!ref) return null;
  return readCompassCctv(ref.network, ref.cameraId);
}

export async function compassCctvJpeg(
  network: CompassCctvNetwork,
  cameraId: string,
): Promise<{ jpeg: Buffer; issuedAt: string | null } | null> {
  try {
    const map = await loadCompassCctvSnapshotMap(network);
    const entry = map.get(cameraId);
    if (!entry) return null;
    const issuedAt =
      entry.snapshotTimestamp != null ? compassTimestampToIso(entry.snapshotTimestamp) : null;
    return { jpeg: entry.jpeg, issuedAt };
  } catch {
    return null;
  }
}