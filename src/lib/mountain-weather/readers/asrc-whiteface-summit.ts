import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

/**
 * The summit instruments of the University at Albany's Atmospheric Sciences
 * Research Center on Whiteface Mountain (4,867 ft), from the JSON its own
 * dashboard loads. Cleared for non-commercial use by ASRC.
 *
 * NOT YET SEEN WORKING: the feed was down when this was written (the ASRC
 * dashboard showed blank summit numbers) and its port cannot be reached from
 * the development sandbox. Field names are read from the dashboard's own
 * script (`Temp_degF`, `WindChill_F`, `WS_mph`, `DateTime`, ...), and a value of
 * "--" means "no reading". If the time stamp cannot be read, or sits in the
 * future, the reading is thrown away: a summit number that cannot be dated is
 * never shown. Until the feed returns, Whiteface sits in "Not reporting right now".
 */
export const ASRC_WHITEFACE_SUMMIT_DEF: SourceDef = {
  id: 'asrc-whiteface-summit',
  org: 'Atmospheric Sciences Research Center, University at Albany',
  kind: 'measured',
  terms: 'non-commercial',
  url: 'https://api.asrc.albany.edu:3000/wfmsapi',
  ttlSeconds: 300,
  expectedEveryHours: 0.5,
};

export const ASRC_WHITEFACE_PAGE = 'https://whiteface.asrc.albany.edu/';

export type AsrcSummitReading = {
  observedAt: string | null;
  tempF: number | null;
  feelsLikeF: number | null;
  windMph: number | null;
};

const num = (field: unknown): number | null => {
  const raw = field && typeof field === 'object' ? (field as { value?: unknown }).value : field;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw === 'string' && raw.trim() !== '' && raw.trim() !== '--') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

/** Eastern-time offset (hours behind UTC) for a calendar moment: 4 in daylight time, 5 otherwise. */
function easternOffsetHours(year: number, month: number, day: number, hour: number): 4 | 5 {
  for (const offset of [4, 5] as const) {
    const utc = Date.UTC(year, month - 1, day, hour + offset);
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      hour: 'numeric',
      hour12: false,
      day: 'numeric',
    }).formatToParts(new Date(utc));
    const gotHour = Number(parts.find((p) => p.type === 'hour')?.value) % 24;
    const gotDay = Number(parts.find((p) => p.type === 'day')?.value);
    if (gotHour === hour % 24 && gotDay === day) return offset;
  }
  return 5;
}

/**
 * Reads the feed's time stamp. Anything with a zone (ISO with Z or an offset)
 * is taken as written. A plain "YYYY-MM-DD HH:mm[:ss]" or "Month D, YYYY h:mm AM"
 * is taken as Eastern time, which is the station's clock. Returns null when it cannot be read.
 */
export function parseAsrcTime(text: unknown): string | null {
  if (typeof text !== 'string') return null;
  const value = text.trim();
  if (!value) return null;
  if (/(Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : new Date(t).toISOString();
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  const long = /^([A-Za-z]+)\.? (\d{1,2}),? (\d{4}),? (\d{1,2}):(\d{2})(?::\d{2})? ?([AaPp][Mm])$/.exec(value);
  let y: number, mo: number, d: number, h: number, mi: number;
  if (iso) {
    [y, mo, d, h, mi] = [Number(iso[1]), Number(iso[2]), Number(iso[3]), Number(iso[4]), Number(iso[5])];
  } else if (long) {
    const month = new Date(`${long[1]} 1, 2000`).getMonth();
    if (Number.isNaN(month)) return null;
    mo = month + 1;
    d = Number(long[2]);
    y = Number(long[3]);
    h = (Number(long[4]) % 12) + (/p/i.test(long[6]) ? 12 : 0);
    mi = Number(long[5]);
  } else {
    return null;
  }
  const offset = easternOffsetHours(y, mo, d, h);
  return new Date(Date.UTC(y, mo - 1, d, h + offset, mi)).toISOString();
}

/** Pure parser for the summit conditions JSON. */
export function parseAsrcSummit(jsonText: string, now = Date.now()): AsrcSummitReading {
  const doc = JSON.parse(jsonText) as Record<string, unknown>;
  const field = (name: string) => doc[name];
  const dateTime = field('DateTime');
  const stamp = parseAsrcTime(dateTime && typeof dateTime === 'object' ? (dateTime as { value?: unknown }).value : dateTime);
  // A time in the future means the clock was misread; never show that reading.
  const observedAt = stamp !== null && Date.parse(stamp) <= now + 5 * 60_000 ? stamp : null;
  return {
    observedAt,
    tempF: num(field('Temp_degF')),
    feelsLikeF: num(field('WindChill_F')),
    windMph: num(field('WS_mph')),
  };
}

async function load(): Promise<SourceResult<AsrcSummitReading>> {
  const fetched = await fetchSourceBody(ASRC_WHITEFACE_SUMMIT_DEF.url, 8_000, { accept: 'application/json' });
  const result = buildSourceResult({ fetched, parse: (text: string) => parseAsrcSummit(text) });
  if (result.data?.observedAt) result.issuedAt = result.data.observedAt;
  return result;
}

const cachedRead = cachedSourceRead({ cacheKey: [ASRC_WHITEFACE_SUMMIT_DEF.id, 'latest-v1'], def: ASRC_WHITEFACE_SUMMIT_DEF, read: load });

export function readAsrcWhitefaceSummit(): Promise<SourceResult<AsrcSummitReading>> {
  return cachedRead();
}
