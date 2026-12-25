import { observationAgeMinutes } from '@/lib/mountain-weather/station-scalars';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import type { MansfieldHyd } from '@/lib/mountain-weather/mansfield-types';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { NrcsScanReading } from '@/lib/mountain-weather/readers/nrcs-scan';
import type { SnowDepthStationConfig } from '@/lib/mountain-weather/snow-depth-stations';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import { isDroppedFor, isStaleFor } from '@/lib/mountain-weather/freshness-cutoffs';

/** Fields the live snow readers need. Catalog feeds supply these; lat/lon stay on the file configs. */
export type SnowDepthReadingConfig = Pick<
  SnowDepthStationConfig,
  'source' | 'name' | 'state' | 'tag' | 'elevationFt' | 'manual' | 'siteUrl' | 'triplet'
> & { stationId: string };

// How old is too old (stale: greyed with its age; dropped: the depth goes blank) is one table: freshness-cutoffs.ts.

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

export function measuredFromNohrscRow(config: SnowDepthReadingConfig, row: NohrscStationRow | undefined): MeasuredStation {
  const observedAt = row?.reportTimeUtc ?? null;
  const ageMinutes = observationAgeMinutes(observedAt);
  const manual = config.manual || config.source === 'COCORAHS';
  // A volunteer's report (CoCoRaHS or a manual NOHRSC row) follows the observer cutoffs; a station report the NOHRSC ones.
  const cutoffSource = manual ? 'COCORAHS' : 'NOHRSC';
  const stale = isStaleFor(cutoffSource, ageMinutes);
  const blank = isDroppedFor(cutoffSource, ageMinutes);
  return {
    source: config.source === 'COCORAHS' ? 'COCORAHS' : 'NOHRSC',
    stationId: config.stationId,
    name: config.name,
    tag: config.tag,
    state: config.state,
    elevationFt: config.elevationFt,
    observedAt,
    ageMinutes,
    observer: manual,
    stale,
    temperature: null,
    windChill: null,
    windSpeed: null,
    windGust: null,
    snowDepthIn: blank || row?.amountIn == null ? null : row.amountIn,
    sourceUrl: 'https://www.nohrsc.noaa.gov/nsa/reports.html?region=Northeast&var=snowdepth',
  };
}

export function measuredFromScanRow(config: SnowDepthReadingConfig, hit: NrcsScanReading | undefined): MeasuredStation {
  const observedAt = hit?.observedAt ?? null;
  const ageMinutes = observationAgeMinutes(observedAt);
  const stale = isStaleFor('NRCS', ageMinutes);
  const blank = isDroppedFor('NRCS', ageMinutes);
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
    // Greyed with its age once old, blank only past the drop cutoff.
    snowDepthIn: blank ? null : hit?.snowDepthIn ?? null,
  };
}

export function measuredFromMansfieldHyd(
  config: SnowDepthReadingConfig,
  result: SourceResult<MansfieldHyd>,
): MeasuredStation {
  const issuedAt = result.issuedAt;
  const ageMinutes = observationAgeMinutes(issuedAt);
  const seasonal = result.status === 'seasonal-off';
  const row = result.data?.row;
  const snowDepthIn = row ? parseHydInches(row.snowTotal) : null;
  const temp = row ? parseHydTempF(row.tempCur) : null;
  const stale = seasonal || isStaleFor('NWS_HYD', ageMinutes);
  const blank = seasonal || isDroppedFor('NWS_HYD', ageMinutes);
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
    temperature: blank ? null : temp,
    windChill: null,
    windSpeed: null,
    windGust: null,
    snowDepthIn: blank ? null : snowDepthIn,
    columns: row
      ? {
          snowfallDay: parseHydInches(row.snowNew) ?? undefined,
        }
      : undefined,
  };
}