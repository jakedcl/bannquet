import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseAmbientStation } from '@/lib/mountain-weather/station-fields/ambient';
import { columnsFromParsed, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';


/**
 * A public Ambient Weather station, read from the address the owner's own
 * embedded widget loads (`lightning.ambientweather.net/devices?public.slug=<id>`).
 * Mad River Glen embeds three of these on its weather page. The endpoint is
 * undocumented; non-commercial use, credit the station's owner.
 */
export function ambientSourceDef(slug: string): SourceDef {
  return {
    id: `ambient-${slug.slice(0, 8)}`,
    org: 'Ambient Weather public station',
    kind: 'measured',
    terms: 'non-commercial',
    url: `https://lightning.ambientweather.net/devices?public.slug=${slug}`,
    ttlSeconds: 300,
    expectedEveryHours: 0.5,
  };
}

export const AMBIENT_DEF: SourceDef = { ...ambientSourceDef('{slug}'), id: 'ambient-public' };

export function ambientPageUrl(slug: string): string {
  return `https://ambientweather.net/devices/public/${slug}`;
}

export type AmbientReading = {
  /** The owner's name for the station, e.g. "Mad River Glen Birdcage Weather". */
  ownerName: string | null;
  observedAt: string | null;
  tempF: number | null;
  feelsLikeF: number | null;
  windMph: number | null;
  gustMph: number | null;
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
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Pure parser for the public-device response: one device in `data`, its newest reading in `lastData`. */
export function parseAmbientPublic(jsonText: string): AmbientReading {
  const doc = JSON.parse(jsonText) as { data?: Array<{ info?: { name?: string }; lastData?: Record<string, unknown> }> };
  const device = doc.data?.[0];
  if (!device) throw new Error('Ambient Weather returned no public device');
  const last = device.lastData ?? {};
  const dateutc = num(last.dateutc);
  return {
    ownerName: device.info?.name ?? null,
    observedAt: dateutc === null ? null : new Date(dateutc).toISOString(),
    tempF: num(last.tempf),
    feelsLikeF: num(last.feelsLike),
    windMph: num(last.windspeedmph),
    gustMph: num(last.windgustmph),
    columns: safeColumns('AMBIENT', () => parseAmbientStation(jsonText)),
  };
}

const readers = new Map<string, () => Promise<SourceResult<AmbientReading>>>();

export function readAmbientPublicLatest(slug: string): Promise<SourceResult<AmbientReading>> {
  let read = readers.get(slug);
  if (!read) {
    const def = ambientSourceDef(slug);
    read = cachedSourceRead({
      cacheKey: [def.id, 'latest-v1'],
      def,
      read: async () => {
        const fetched = await fetchSourceBody(def.url, 10_000, { accept: 'application/json' });
        const result = buildSourceResult({ fetched, parse: parseAmbientPublic });
        if (result.data?.observedAt) result.issuedAt = result.data.observedAt;
        return result;
      },
    });
    readers.set(slug, read);
  }
  return read();
}
