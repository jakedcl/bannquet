import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseStationResponse, type ParsedStation } from '@/lib/mountain-weather/station-fields';
import { parseKillingtonStation } from '@/lib/mountain-weather/station-fields/killington';
import { killingtonBlock } from '@/lib/mountain-weather/readers/killington-report';
import { parseCompassStation } from '@/lib/mountain-weather/station-fields/compass';
import { readCompassNeEss, type CompassNetwork } from '@/lib/mountain-weather/readers/compass-ne-ess';
import { resolveCompassTimestamp } from '@/lib/mountain-weather/parse/compass-c2c';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { stationSourceLink } from '@/lib/mountain-weather/station-links';
import type { StationField } from '@/lib/mountain-weather/station-fields/types';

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
    case 'OBSERVER': {
      // IEM serves every observer of a state in one response; the station's own row is picked out.
      const network = entry.coop?.network ?? 'NY_COOP';
      const url = `https://mesonet.agron.iastate.edu/api/1/currents.json?network=${network}`;
      const feed = await cachedText(`coop-${network}`, url, 900, 'application/json');
      if (feed.status === 'error' || !feed.data) {
        return { entry, parsed: null, raw, ageMinutes: null, error: feed.error ?? 'The observer feed did not answer.' };
      }
      let row: Record<string, unknown> | undefined;
      try {
        row = (JSON.parse(feed.data) as { data?: Array<Record<string, unknown>> }).data?.find((r) => r.station === entry.coop?.id);
      } catch {
        row = undefined;
      }
      if (!row) {
        // Quiet today: the page exists and fills in the day this observer reports again.
        return {
          entry,
          parsed: {
            observedAt: null,
            fields: [],
            details: [
              { sourceKey: 'observer', label: 'About observer reports', value: 'A person measures and reports once a day, mostly around 7 AM, and some observers report only in winter. This observer has not reported lately; this page fills in when it does.' },
              { sourceKey: 'station', label: 'Station ID', value: entry.coop?.id ?? entry.id },
            ],
            ignored: [],
          },
          raw,
          ageMinutes: null,
          error: null,
        };
      }
      raw.push({ label: 'Latest report', url, text: JSON.stringify(row) });
      try {
        const parsed = parseStationResponse('OBSERVER', JSON.stringify(row));
        const ageMinutes = parsed.observedAt ? Math.max(0, Math.round((Date.now() - Date.parse(parsed.observedAt)) / 60_000)) : null;
        return { entry, parsed, raw, ageMinutes, error: null };
      } catch (err) {
        return { entry, parsed: null, raw, ageMinutes: null, error: err instanceof Error ? err.message : 'The report could not be read.' };
      }
    }
    case 'AMBIENT': {
      const url = `https://lightning.ambientweather.net/devices?public.slug=${entry.slug}`;
      main = await cachedText(`ambient-${entry.slug}`, url, 300, 'application/json');
      raw.push({ label: 'Latest reading', url, text: main.data ?? '' });
      break;
    }
    case 'COMPASS': {
      // The feed serves a whole state in one XML document; this station's own record is cut out of it.
      const network = (entry.road?.network ?? 'Vermont') as CompassNetwork;
      const nwsId = entry.road?.nwsId;
      const nwsUrl = nwsId ? `https://api.weather.gov/stations/${encodeURIComponent(nwsId)}/observations?limit=2` : null;
      const [bundle, nws] = await Promise.all([
        readCompassNeEss(network),
        nwsUrl ? cachedText(`nws-${nwsId}`, nwsUrl, 300, 'application/geo+json') : Promise.resolve(null),
      ]);
      if (bundle.status === 'error' || !bundle.data) {
        return { entry, parsed: null, raw, ageMinutes: null, error: bundle.error ?? 'New England Compass did not answer.' };
      }
      const xml = bundle.data.rawEss?.[entry.road?.compassId ?? ''];
      const record = bundle.data.stations.find((s) => s.id === entry.road?.compassId);
      if (!xml || !record) {
        return { entry, parsed: null, raw, ageMinutes: null, error: 'New England Compass no longer lists this station.' };
      }
      raw.push({ label: 'Station record (XML)', url: bundle.sourceUrl, text: xml });
      if (nws?.data && nwsUrl) raw.push({ label: 'Same station through NWS (fills gust, humidity and direction only)', url: nwsUrl, text: nws.data });
      const ts = resolveCompassTimestamp(record.timestampRaw, new Date(bundle.data.fetchAt), bundle.data.liveConfirmed);
      try {
        const parsed = parseCompassStation(xml, { observedAt: ts.instant?.toISOString() ?? null, nwsText: nws?.data ?? null });
        const ageMinutes = parsed.observedAt ? Math.max(0, Math.round((Date.now() - Date.parse(parsed.observedAt)) / 60_000)) : null;
        return { entry, parsed, raw, ageMinutes, error: null };
      } catch (err) {
        return { entry, parsed: null, raw, ageMinutes: null, error: err instanceof Error ? err.message : 'The record could not be read.' };
      }
    }
    case 'RESORT': {
      const url = 'https://www.killington.com/mountain-report';
      const page = await cachedText('killington-page', url, 300, 'text/html');
      let block: string | null = null;
      try {
        block = page.data ? killingtonBlock(page.data) : null;
      } catch {
        block = null;
      }
      if (block) raw.push({ label: "The resort page's temperature block", url, text: block });
      if (!block) return { entry, parsed: null, raw, ageMinutes: null, error: page.error ?? 'The resort page no longer has its temperature block.' };
      try {
        return { entry, parsed: parseKillingtonStation(block, entry.resortName ?? ''), raw, ageMinutes: null, error: null };
      } catch (err) {
        return { entry, parsed: null, raw, ageMinutes: null, error: err instanceof Error ? err.message : 'The reading could not be read.' };
      }
    }
    case 'ASRC': {
      const url = 'https://api.asrc.albany.edu:3000/wfmsapi';
      main = await cachedText('asrc-summit', url, 300, 'application/json');
      raw.push({ label: 'Latest reading', url, text: main.data ?? '' });
      break;
    }
    case 'NOHRSC':
    case 'COCORAHS':
    case 'NRCS':
    case 'NWS_HYD': {
      const report = await loadMountainConditionsReport({ only: new Set([entry.id]) });
      const hit = report.stations.find((s) => s.stationId === entry.id);
      if (!hit) {
        return { entry, parsed: null, raw, ageMinutes: null, error: report.error ?? 'No recent snow-depth report.' };
      }
      const fields: StationField[] = [];
      if (hit.snowDepthIn != null) {
        fields.push({
          sourceKey: 'snow_depth',
          label: 'Snow on the ground',
          group: 'snow',
          value: hit.snowDepthIn,
          unit: 'in',
          primary: true,
        });
      }
      if (hit.temperature != null) {
        fields.push({
          sourceKey: 'temperature',
          label: 'Air temperature',
          group: 'temperature',
          value: hit.temperature,
          unit: '°F',
          primary: true,
        });
      }
      const href = stationSourceLink({ source: hit.source, stationId: hit.stationId, sourceUrl: hit.sourceUrl }).href;
      raw.push({ label: 'Latest reading (via conditions loader)', url: href, text: JSON.stringify(hit) });
      return {
        entry,
        parsed: { observedAt: hit.observedAt, fields, details: [], ignored: [] },
        raw,
        ageMinutes: hit.ageMinutes,
        error: null,
      };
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
