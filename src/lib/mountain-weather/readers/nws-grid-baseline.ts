import { fetchPointAlerts, getWeather } from '@/lib/weather';
import { forecastForHour } from '@/lib/mountain-weather/current-forecast';
import { baselineFromWeather, type BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { WeatherHazard } from '@/types/weather';
import { cachedSourceRead } from '@/lib/mountain-weather/fetch-source';
import { freshnessFromIssued, mergeFreshness } from '@/lib/mountain-weather/freshness';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { NWS_GRID_BASELINE_DEF } from '@/lib/mountain-weather/registry';

async function loadBaseline(lat: number, lon: number): Promise<SourceResult<BaselineForecast>> {
  const sourceUrl = `https://api.weather.gov/points/${lat},${lon}`;
  try {
    const weather = await getWeather(lat, lon);
    const data = baselineFromWeather(weather, lat, lon);
    const issuedAt = data.forecastIssuedAt ?? data.timestamp;
    const base: SourceResult<BaselineForecast> = {
      status: 'ok',
      data,
      issuedAt,
      validFrom: null,
      validTo: null,
      sourceUrl,
    };
    return mergeFreshness(freshnessFromIssued(issuedAt, NWS_GRID_BASELINE_DEF.expectedEveryHours), base);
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

/**
 * A saved forecast may still carry the hourly period start as `issuedAt`.
 * Age it from NWS `updateTime` when that time is on the saved copy, and judge stale again now.
 */
export function withForecastIssuance(
  saved: SourceResult<BaselineForecast>,
  now = Date.now(),
): SourceResult<BaselineForecast> {
  if (!saved.data) return saved;
  const issuedAt = saved.data.forecastIssuedAt ?? saved.issuedAt;
  const status = saved.status === 'stale' ? 'ok' : saved.status;
  return mergeFreshness(freshnessFromIssued(issuedAt, NWS_GRID_BASELINE_DEF.expectedEveryHours, now), {
    ...saved,
    issuedAt,
    status,
  });
}

/** NWS reissues a few times a day; a quiet page's saved copy older than this is fetched again, not shown. */
const FORECAST_MAX_AGE_SECONDS = 6 * 3600;

/** Alerts change by the minute, so they are read apart from the two-hour forecast copy. */
const ALERTS_TTL_SECONDS = 300;
const ALERTS_MAX_AGE_SECONDS = 900;

async function loadPointAlerts(lat: number, lon: number): Promise<SourceResult<WeatherHazard[]>> {
  const base = { issuedAt: null, validFrom: null, validTo: null, sourceUrl: `https://api.weather.gov/alerts/active?point=${lat},${lon}` };
  try {
    return { ...base, status: 'ok', data: await fetchPointAlerts(lat, lon) };
  } catch (err) {
    return { ...base, status: 'error', data: null, error: err instanceof Error ? err.message : String(err) };
  }
}

const alertReaders = new Map<string, () => Promise<SourceResult<WeatherHazard[]>>>();

function alertReaderFor(lat: number, lon: number) {
  const key = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  let reader = alertReaders.get(key);
  if (!reader) {
    reader = cachedSourceRead({
      cacheKey: ['nws-point-alerts-v1', String(lat), String(lon)],
      def: { ...NWS_GRID_BASELINE_DEF, id: 'nws-point-alerts', ttlSeconds: ALERTS_TTL_SECONDS },
      read: () => loadPointAlerts(lat, lon),
      maxAgeSeconds: ALERTS_MAX_AGE_SECONDS,
    });
    alertReaders.set(key, reader);
  }
  return reader;
}

const readers = new Map<string, () => Promise<SourceResult<BaselineForecast>>>();

function readerFor(placeId: string, lat: number, lon: number) {
  const key = `${placeId}:${lat.toFixed(4)},${lon.toFixed(4)}`;
  let reader = readers.get(key);
  if (!reader) {
    reader = cachedSourceRead({
      // v5 stores NWS updateTime. v4 stored the hourly period start, which looked hours older than the issuance.
      cacheKey: ['nws-grid-baseline', 'grid-elev-unitCode-issued-spans-v5', placeId, String(lat), String(lon)],
      def: NWS_GRID_BASELINE_DEF,
      read: () => loadBaseline(lat, lon),
      maxAgeSeconds: FORECAST_MAX_AGE_SECONDS,
    });
    readers.set(key, reader);
  }
  return reader;
}

/**
 * Shared reader for place pages, conditions, and hub cards: one cached parse per place, with the "now" numbers
 * moved to the current hour and the alerts read fresh. `alerts: false` skips that read where they are not shown.
 */
export async function readNwsGridBaseline(
  place: { id: string; lat: number; lng: number },
  options: { alerts?: boolean } = {},
): Promise<SourceResult<BaselineForecast>> {
  const [saved, alerts] = await Promise.all([
    readerFor(place.id, place.lat, place.lng)(),
    options.alerts === false ? null : alertReaderFor(place.lat, place.lng)(),
  ]);
  if (!saved.data) return saved;
  const current = withForecastIssuance(saved);
  if (!current.data) return current;
  const data = forecastForHour(current.data, Date.now());
  return { ...current, data: alerts?.data ? { ...data, hazards: alerts.data } : data };
}
