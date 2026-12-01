import { cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import { afdSourceDef } from '@/lib/mountain-weather/nws-office';
import type { NwsEventTotalSnowGraphic } from '@/lib/mountain-weather/snow-types';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { nwsApiFetch } from '@/lib/nws-api-fetch';
import { nwsWinterPageUrl } from '@/lib/mountain-weather/readers/wpc-pwpf-snow';
import { pickNewestImageUrl } from '@/lib/mountain-weather/official-maps/head-image';

/** NWS winter page stsDiff window — used for stale labels only; graphics are never hidden by age. */
export const NWS_EVENT_TOTAL_SNOW_MAX_AGE_H = 18;

/** Verified on the NWS winter tab template (main.js): stsImage = `/images/${site}/winter/StormTotalSnow.jpg`. */
export function nwsEventTotalSnowImageUrl(office: MountainWfo): string {
  return `https://www.weather.gov/images/${office.toLowerCase()}/winter/StormTotalSnow.jpg`;
}

function eventTotalSnowDef(office: MountainWfo): SourceDef {
  const base = afdSourceDef(office);
  return {
    id: `nws-${office.toLowerCase()}-event-total-snow`,
    org: base.org,
    kind: 'forecast',
    terms: 'reuse-ok',
    url: nwsEventTotalSnowImageUrl(office),
    ttlSeconds: 900,
    expectedEveryHours: 6,
    season: 'winter',
  };
}

export function nwsEventTotalSnowSourceDef(office: MountainWfo): SourceDef {
  return eventTotalSnowDef(office);
}

function parseWswStatus(xml: string): string | null {
  const m = xml.match(/<status>\s*([^<]+)\s*<\/status>/i);
  return m?.[1]?.trim() ?? null;
}

async function headLastModified(url: string): Promise<string | null> {
  const res = await nwsApiFetch(url, { method: 'HEAD', next: { revalidate: 0 } }, 10_000);
  if (!res.ok) return null;
  const lm = res.headers.get('last-modified');
  if (!lm) return null;
  const d = new Date(lm);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

async function loadOffice(office: MountainWfo): Promise<SourceResult<NwsEventTotalSnowGraphic>> {
  const def = eventTotalSnowDef(office);
  const winterUrl = nwsWinterPageUrl(office);
  const wswUrl = `https://www.weather.gov/source/${office.toLowerCase()}/winter/wsw.xml`;
  const low = office.toLowerCase();
  const candidates = [
    `https://www.weather.gov/images/${low}/winter/StormTotalSnow.jpg`,
    `https://www.weather.gov/images/${low}/winter/StormTotalSnow.png`,
  ];

  const [picked, wswFetched] = await Promise.all([
    pickNewestImageUrl(candidates),
    fetchSourceBody(wswUrl, 10_000, { accept: 'application/xml,text/xml,text/plain' }),
  ]);

  const wswStatus = wswFetched.ok && wswFetched.text.trim() ? parseWswStatus(wswFetched.text) : null;

  if (!picked.ok) {
    return {
      status: 'error',
      data: null,
      issuedAt: picked.lastModified,
      validFrom: null,
      validTo: null,
      sourceUrl: winterUrl,
      error: 'Storm total snow image not available (HTTP check failed)',
    };
  }

  const lastModified = picked.lastModified ?? (await headLastModified(picked.url));
  const ageHours = lastModified != null ? (Date.now() - Date.parse(lastModified)) / 3_600_000 : null;
  const fresh = ageHours !== null && ageHours >= 0 && ageHours < NWS_EVENT_TOTAL_SNOW_MAX_AGE_H;

  const data: NwsEventTotalSnowGraphic = {
    office,
    operator: def.org,
    product: 'Event total snow accumulation',
    imageUrl: picked.url,
    winterPageUrl: winterUrl,
    issuedAt: lastModified,
    validLabel: 'Valid period printed on the graphic',
    hazardStatus: wswStatus,
    fresh,
  };
  return {
    status: 'ok',
    data,
    issuedAt: lastModified,
    validFrom: null,
    validTo: null,
    sourceUrl: picked.url,
  };
}

const readerCache = new Map<MountainWfo, () => Promise<SourceResult<NwsEventTotalSnowGraphic>>>();

export function readNwsEventTotalSnow(office: MountainWfo): Promise<SourceResult<NwsEventTotalSnowGraphic>> {
  let read = readerCache.get(office);
  if (!read) {
    const def = eventTotalSnowDef(office);
    read = cachedSourceRead({
      cacheKey: [def.id, 'v2'],
      def,
      read: () => loadOffice(office),
    });
    readerCache.set(office, read);
  }
  return read();
}