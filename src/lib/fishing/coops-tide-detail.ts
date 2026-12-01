import { addCalendarDays, easternDate, formatEasternDay, formatEasternTime, zonedStamp } from '@/lib/fishing/clock';
import { HILO_ONLY_STATIONS } from '@/lib/fishing/tide-stations';
import { loadTides, nextExtreme, type TideExtreme } from '@/lib/fishing/tides';
import { outsideFetch } from '@/lib/outside-fetch';
import type { CoopsTideStation } from './coops-tide-catalog';

const APPLICATION = 'bannquet';
const USER_AGENT = 'Bannquet (admin@bannquet.com)';
const STALE_TEMP_MS = 36 * 60 * 60 * 1000;
const STALE_TIDE_MS = 7 * 24 * 60 * 60 * 1000;

type WaterRow = { t?: string; v?: string };

async function coopsWaterTemp(stationId: string): Promise<{ fahrenheit: number | null; at: string | null; stale: boolean }> {
  const url = new URL('https://api.tidesandcurrents.noaa.gov/api/prod/datagetter');
  url.searchParams.set('date', 'latest');
  url.searchParams.set('station', stationId);
  url.searchParams.set('product', 'water_temperature');
  url.searchParams.set('units', 'english');
  url.searchParams.set('time_zone', 'lst_ldt');
  url.searchParams.set('format', 'json');
  url.searchParams.set('application', APPLICATION);
  const response = await outsideFetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
    cache: 'no-store',
  });
  if (!response.ok) return { fahrenheit: null, at: null, stale: false };
  const body = (await response.json()) as { data?: WaterRow[] };
  const row = body.data?.at(-1);
  if (!row?.t || row.v == null) return { fahrenheit: null, at: null, stale: false };
  const fahrenheit = Number(row.v);
  if (!Number.isFinite(fahrenheit)) return { fahrenheit: null, at: row.t, stale: false };
  const atMs = zonedStamp(row.t);
  return {
    fahrenheit,
    at: row.t,
    stale: Date.now() - atMs > STALE_TEMP_MS,
  };
}

function extremeLabel(extreme: TideExtreme): string {
  const label = extreme.kind === 'H' ? 'High' : 'Low';
  return `${label} ${formatEasternDay(extreme.time)} ${formatEasternTime(extreme.time)} · ${extreme.feet.toFixed(1)} ft`;
}

export type CoopsTideDetail = {
  detail: string;
  sourceNote: string;
};

export async function buildCoopsTideDetail(station: CoopsTideStation, now = Date.now()): Promise<CoopsTideDetail> {
  const lines: string[] = [];
  let tideReadAt: string | null = null;

  try {
    const today = easternDate(now);
    const tides = await loadTides(station.id, today, addCalendarDays(today, 2));
    const next = nextExtreme(tides.extremes, now);
    if (next) {
      lines.push(`Next tide: ${extremeLabel(next)}`);
      tideReadAt = easternDate(now);
      const oldest = tides.extremes.at(0);
      if (oldest && now - oldest.time > STALE_TIDE_MS) {
        lines.push('Tide table may be stale — check NOAA.');
      }
    } else if (tides.extremes.length === 0) {
      lines.push('No tide predictions returned — check NOAA.');
    } else {
      lines.push('No upcoming high or low in the next two days — check NOAA.');
    }
    if (HILO_ONLY_STATIONS.has(station.id)) {
      lines.push('Subordinate station: NOAA publishes high/low times only.');
    }
  } catch {
    lines.push('Tide predictions did not load — check NOAA.');
  }

  if (station.waterTemp) {
    try {
      const temp = await coopsWaterTemp(station.id);
      if (temp.fahrenheit != null && temp.at) {
        const suffix = temp.stale ? ' (stale — check NOAA)' : '';
        lines.push(`Water temp: ${Math.round(temp.fahrenheit)} °F, read ${temp.at}${suffix}`);
      } else {
        lines.push('Water temperature not reported at this station right now.');
      }
    } catch {
      lines.push('Water temperature did not load — check NOAA.');
    }
  }

  const sourceNote = tideReadAt
    ? `NOAA CO-OPS tide predictions, read ${tideReadAt}`
    : 'NOAA CO-OPS — open the station page for current data';

  return {
    detail: lines.join(' · '),
    sourceNote,
  };
}