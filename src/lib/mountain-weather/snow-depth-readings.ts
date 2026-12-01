import { observationAgeMinutes } from '@/lib/mountain-weather/station-scalars';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { MansfieldHyd } from '@/lib/mountain-weather/mansfield-types';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { NrcsScanReading } from '@/lib/mountain-weather/readers/nrcs-scan';
import type { SnowDepthStationConfig } from '@/lib/mountain-weather/snow-depth-stations';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

const NOHRSC_STALE_MINUTES = 8 * 24 * 60;
const MANUAL_STALE_MINUTES = 36 * 60;
const SCAN_STALE_MINUTES = 3 * 60;

function parseHydInches(raw: string | null): number | null {
  if (raw === null) return null;
  const t = raw.trim();
  if (t === 'T') return 0;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

function parseHydTempF(raw: string | null): number | null {
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? Math.round(n) : null;
}

export function measuredFromNohrscRow(config: SnowDepthStationConfig & { stationId: string }, row: NohrscStationRow | undefined): MeasuredStation {
  const observedAt = row?.reportTimeUtc ?? null;
  const ageMinutes = observationAgeMinutes(observedAt);
  const stale = ageMinutes === null || ageMinutes > NOHRSC_STALE_MINUTES;
  const manual = config.manual || config.source === 'COCORAHS';
  const staleCutoff = manual ? MANUAL_STALE_MINUTES : NOHRSC_STALE_MINUTES;
  const reportStale = ageMinutes !== null && ageMinutes > staleCutoff;
  return {
    source: config.source === 'COCORAHS' ? 'COCORAHS' : 'NOHRSC',
    stationId: config.stationId,
    name: config.name,
    tag: config.tag,
    state: config.state,
    elevationFt: config.elevationFt,
    observedAt: reportStale ? null : observedAt,
    ageMinutes: reportStale ? ageMinutes : ageMinutes,
    observer: manual,
    stale: reportStale || stale,
    temperature: null,
    windChill: null,
    windSpeed: null,
    windGust: null,
    snowDepthIn: reportStale || row?.amountIn == null ? null : row.amountIn,
    sourceUrl: 'https://www.nohrsc.noaa.gov/nsa/reports.html?region=Northeast&var=snowdepth',
  };
}

export function measuredFromScanRow(config: SnowDepthStationConfig & { stationId: string }, hit: NrcsScanReading | undefined): MeasuredStation {
  const observedAt = hit?.observedAt ?? null;
  const ageMinutes = observationAgeMinutes(observedAt);
  const stale = ageMinutes === null || ageMinutes > SCAN_STALE_MINUTES;
  return {
    source: 'NRCS',
    sourceUrl: config.siteUrl,
    stationId: config.stationId,
    name: config.name,
    tag: config.tag,
    state: config.state,
    elevationFt: config.elevationFt,
    observedAt,
    ageMinutes,
    stale,
    temperature: null,
    windChill: null,
    windSpeed: null,
    windGust: null,
    snowDepthIn: stale ? null : hit?.snowDepthIn ?? null,
  };
}

export function measuredFromMansfieldHyd(
  config: SnowDepthStationConfig & { stationId: string },
  result: SourceResult<MansfieldHyd>,
): MeasuredStation {
  const issuedAt = result.issuedAt;
  const ageMinutes = observationAgeMinutes(issuedAt);
  const seasonal = result.status === 'seasonal-off';
  const row = result.data?.row;
  const snowDepthIn = row ? parseHydInches(row.snowTotal) : null;
  const temp = row ? parseHydTempF(row.tempCur) : null;
  const stale = seasonal || ageMinutes === null || ageMinutes > 36 * 60;
  return {
    source: 'NWS_HYD',
    sourceUrl: result.sourceUrl,
    stationId: config.stationId,
    name: config.name,
    tag: config.tag,
    state: config.state,
    elevationFt: config.elevationFt,
    observedAt: issuedAt,
    ageMinutes,
    stale,
    temperature: stale ? null : temp,
    windChill: null,
    windSpeed: null,
    windGust: null,
    snowDepthIn: stale ? null : snowDepthIn,
    columns: row
      ? {
          snowfallDay: parseHydInches(row.snowNew) ?? undefined,
        }
      : undefined,
  };
}