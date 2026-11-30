import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseStationResponse, type ParsedStation } from '@/lib/mountain-weather/station-fields';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';

export type RawResponse = { label: string; url: string; text: string };

export type StationPageData = {
  entry: StationEntry;
  parsed: ParsedStation | null;
  /** Everything the source sent, unedited. */
  raw: RawResponse[];
  /** Minutes since the station's newest report, at the moment of loading. */
  ageMinutes: number | null;
  error: string | null;
};

const readers = new Map<string, () => Promise<SourceResult<string>>>();

/** One cached fetch of a source address, returned as text. */
function cachedText(key: string, url: string, ttlSeconds: number, accept: string): Promise<SourceResult<string>> {
  let read = readers.get(key);
  if (!read) {
    const def: Pick<SourceDef, 'id' | 'url' | 'ttlSeconds' | 'expectedEveryHours'> = { id: `station-page-${key}`, url, ttlSeconds };
    read = cachedSourceRead({
      cacheKey: ['station-page', key, 'v1'],
      def,
      read: async () => buildSourceResult({ fetched: await fetchSourceBody(url, 10_000, { accept }), parse: (text: string) => text }),
    });
    readers.set(key, read);
  }
  return read();
}

const NYSM_LIST = 'https://api.nysmesonet.org/meta/geoinfo/index.php/geojson/nysm';

/** Fetches a station's source responses and turns every field of them into the page model. */
export async function loadStationPage(entry: StationEntry): Promise<StationPageData> {
  const id = entry.id;
  const raw: RawResponse[] = [];
  let main: SourceResult<string>;
  let extraText: string | null = null;

  switch (entry.source) {
    case 'NWS': {
      const obsUrl = `https://api.weather.gov/stations/${encodeURIComponent(id)}/observations?limit=2`;
      const metaUrl = `https://api.weather.gov/stations/${encodeURIComponent(id)}`;
      const [obs, meta] = await Promise.all([
        cachedText(`nws-${id}`, obsUrl, 300, 'application/geo+json'),
        cachedText(`nws-meta-${id}`, metaUrl, 86_400, 'application/geo+json'),
      ]);
      main = obs;
      extraText = meta.status !== 'error' ? meta.data : null;
      raw.push({ label: 'Latest reports', url: obsUrl, text: obs.data ?? '' });
      if (extraText) raw.push({ label: 'Station record', url: metaUrl, text: extraText });
      break;
    }
    case 'MWO': {
      const url = `https://xmountwashington.appspot.com/api/v2/stations/${encodeURIComponent(id)}/latest`;
      main = await cachedText(`mwo-${id}`, url, 300, 'application/json');
      raw.push({ label: 'Latest reading', url, text: main.data ?? '' });
      break;
    }
    case 'NYSM': {
      const url = `https://api.nysmesonet.org/data/dynserv/exportsite/csv/nysm/${id.toLowerCase()}/latest`;
      const [csv, list] = await Promise.all([cachedText(`nysm-${id}`, url, 300, 'text/csv, text/plain'), cachedText('nysm-list', NYSM_LIST, 86_400, 'application/json')]);
      main = csv;
      raw.push({ label: 'Latest reading (CSV)', url, text: csv.data ?? '' });
      if (list.data) {
        try {
          const feature = (JSON.parse(list.data) as { features?: Array<{ properties?: { stid?: string } }> }).features?.find(
            (f) => f.properties?.stid === id,
          );
          if (feature) {
            extraText = JSON.stringify(feature);
            raw.push({ label: 'Station record', url: NYSM_LIST, text: extraText });
          }
        } catch {
          // the station list is optional
        }
      }
      break;
    }
    case 'WEATHERLINK': {
      const url = `https://www.weatherlink.com/embeddablePage/getData/${entry.shareId}`;
      main = await cachedText(`wl-${entry.shareId}`, url, 300, 'application/json');
      raw.push({ label: 'Latest reading', url, text: main.data ?? '' });
      break;
    }
    case 'ASRC': {
      const url = 'https://api.asrc.albany.edu:3000/wfmsapi';
      main = await cachedText('asrc-summit', url, 300, 'application/json');
      raw.push({ label: 'Latest reading', url, text: main.data ?? '' });
      break;
    }
  }

  if (main.status === 'error' || !main.data) {
    return { entry, parsed: null, raw: raw.filter((r) => r.text), ageMinutes: null, error: main.error ?? 'The source did not answer.' };
  }
  try {
    const parsed = parseStationResponse(entry.source, main.data, extraText);
    const ageMinutes = parsed.observedAt ? Math.max(0, Math.round((Date.now() - Date.parse(parsed.observedAt)) / 60_000)) : null;
    return { entry, parsed, raw, ageMinutes, error: null };
  } catch (err) {
    // The raw response is still shown, so nothing is hidden when parsing fails.
    return { entry, parsed: null, raw, ageMinutes: null, error: err instanceof Error ? err.message : 'The reading could not be read.' };
  }
}
