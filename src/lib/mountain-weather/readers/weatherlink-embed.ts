import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseWeatherLinkStation } from '@/lib/mountain-weather/station-fields/weatherlink';
import { columnsFromParsed, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';


/**
 * A public WeatherLink share page, read from the JSON the page itself loads
 * (`/embeddablePage/getData/<id>`). Saddleback Maine embeds these on its own
 * mountain report. The endpoint is undocumented, so every field is checked and
 * a missing one stays null. WeatherLink's own forecast text is ignored: only the
 * station's readings are used. Used for non-commercial use with the owner's OK.
 */
export function weatherLinkSourceDef(shareId: string): SourceDef {
  return {
    id: `weatherlink-${shareId.slice(0, 8)}`,
    org: 'WeatherLink public station',
    kind: 'measured',
    terms: 'non-commercial',
    url: `https://www.weatherlink.com/embeddablePage/getData/${shareId}`,
    ttlSeconds: 300,
    expectedEveryHours: 0.5,
  };
}

export const WEATHERLINK_DEF: SourceDef = { ...weatherLinkSourceDef('{shareId}'), id: 'weatherlink-public' };

export function weatherLinkPageUrl(shareId: string): string {
  return `https://www.weatherlink.com/embeddablePage/show/${shareId}/summary`;
}

export type WeatherLinkReading = {
  /** ISO time the station last reported to WeatherLink. */
  observedAt: string | null;
  tempF: number | null;
  /** The station's own feels-like figure. */
  feelsLikeF: number | null;
  /** Current sustained wind. (The page's gust is a high for the day, so it is not used.) */
  windMph: number | null;
  /** The other table columns, from the station-page parser. */
  columns: ColumnValues;
};

/** The table columns from the station-page parser; a parse problem leaves them blank, never breaks the reading. */
function safeColumns(source: ConditionsSource, parse: () => { fields: import('@/lib/mountain-weather/station-fields/types').StationField[] }): ColumnValues {
  try {
    return columnsFromParsed(source, parse().fields);
  } catch {
    return {};
  }
}
const num = (value: unknown): number | null => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '' && value.trim() !== '--') {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

/** Pure parser: units come from the feed (°F or °C, mph, km/h, knots, m/s). */
export function parseWeatherLinkEmbed(jsonText: string): WeatherLinkReading {
  const doc = JSON.parse(jsonText) as Record<string, unknown>;
  if (doc.noAccess === true) throw new Error('WeatherLink page is not public');
  const tempUnits = String(doc.tempUnits ?? '');
  const windUnits = String(doc.windUnits ?? '').toLowerCase();

  const toF = (value: unknown): number | null => {
    const n = num(value);
    if (n === null) return null;
    if (/C/.test(tempUnits) && !/F/.test(tempUnits)) return Math.round((n * 1.8 + 32) * 10) / 10;
    return n;
  };
  const toMph = (value: unknown): number | null => {
    const n = num(value);
    if (n === null) return null;
    if (windUnits.includes('km')) return Math.round(n * 0.621371 * 10) / 10;
    if (windUnits.includes('kt') || windUnits.includes('knot')) return Math.round(n * 1.150779 * 10) / 10;
    if (windUnits.includes('m/s')) return Math.round(n * 2.236936 * 10) / 10;
    return n;
  };

  const received = num(doc.lastReceived);
  return {
    observedAt: received === null ? null : new Date(received).toISOString(),
    tempF: toF(doc.temperature),
    feelsLikeF: toF(doc.temperatureFeelLike),
    windMph: toMph(doc.wind),
    columns: safeColumns('WEATHERLINK', () => parseWeatherLinkStation(jsonText)),
  };
}

const readers = new Map<string, () => Promise<SourceResult<WeatherLinkReading>>>();

export function readWeatherLinkLatest(shareId: string): Promise<SourceResult<WeatherLinkReading>> {
  let read = readers.get(shareId);
  if (!read) {
    const def = weatherLinkSourceDef(shareId);
    read = cachedSourceRead({
      cacheKey: [def.id, 'latest-v1'],
      def,
      read: async () => {
        const fetched = await fetchSourceBody(def.url, 10_000, { accept: 'application/json' });
        const result = buildSourceResult({ fetched, parse: parseWeatherLinkEmbed });
        if (result.data?.observedAt) result.issuedAt = result.data.observedAt;
        // An empty body means the page is gone (Saddleback's base station answers 200 with nothing).
        if (result.status === 'error' || !result.data) return result;
        return result;
      },
    });
    readers.set(shareId, read);
  }
  return read();
}
