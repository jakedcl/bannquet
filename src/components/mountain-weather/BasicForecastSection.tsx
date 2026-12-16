import { CollapsibleSection } from '@/components/mountain-weather/CollapsibleSection';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import { ForecastCollapsibleSection, ForecastOpenPanel } from '@/components/mountain-weather/ForecastPanel';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { HourlyStrip, ReadingGrid, ReadingTile, SourceReceipt, WindArrow } from '@/components/mountain-weather/kit';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { ForecastSnippet, GridValueSample } from '@/types/weather';
import { NWS_GRID_BASELINE_DEF } from '@/lib/mountain-weather/registry';
import { isMountainWfo, mountainWfoOrgLabel, type MountainWfo } from '@/lib/mountain-weather/nws-office';

/*
 * The NWS gridpoint forecast for a place, as the Forecast tab's panels:
 * right now, the next 48 hours, the 7-day forecast and the grid details.
 * Each panel takes the same baseline result.
 */

type Baseline = SourceResult<BaselineForecast>;

function gridOrgLabel(office: MountainWfo | null | undefined): string {
  if (office && isMountainWfo(office)) return mountainWfoOrgLabel(office);
  return NWS_GRID_BASELINE_DEF.org;
}

/** Receipt for a panel built from the NWS gridpoint forecast. */
function GridReceipt({
  result,
  product,
  office,
}: {
  result: Baseline;
  product: string;
  office: MountainWfo | null | undefined;
}) {
  return (
    <SourceReceipt
      org={gridOrgLabel(office)}
      product={product}
      at={result.issuedAt}
      verb="updated"
      status={result.status}
      expectedEveryHours={NWS_GRID_BASELINE_DEF.expectedEveryHours}
      href={result.sourceUrl}
      extra={
        result.data?.mapUrl ? (
          <a href={result.data.mapUrl} className="font-bold underline" target="_blank" rel="noopener noreferrer">
            NWS forecast page ›
          </a>
        ) : null
      }
    />
  );
}

function gridElevDetail(result: Baseline, placeElevationFt: number | null): string | undefined {
  const gridElev = result.data?.gridExtras?.elevationFt;
  const parts: string[] = [];
  if (gridElev != null) parts.push(`grid point ${Math.round(gridElev).toLocaleString('en-US')} ft`);
  if (placeElevationFt != null) parts.push(`place ${placeElevationFt.toLocaleString('en-US')} ft`);
  return parts.length ? parts.join(' · ') : undefined;
}

function gridMeta(
  result: Baseline,
  product: string,
  description: string,
  office: MountainWfo | null | undefined,
  placeElevationFt?: number | null,
): ForecastPanelMeta {
  return {
    product,
    org: gridOrgLabel(office),
    description,
    issuedAt: result.issuedAt,
    verb: 'updated',
    detail: placeElevationFt != null ? gridElevDetail(result, placeElevationFt) : gridElevDetail(result, null),
  };
}

/** Shown in place of the panels when the grid did not load. */
export function BaselineError({
  result,
  office,
}: {
  result: Baseline;
  office: MountainWfo | null | undefined;
}) {
  if (result.status !== 'error' && result.data) return null;
  return (
    <ForecastCollapsibleSection
      title="Forecast"
      meta={gridMeta(result, 'Gridpoint Forecast', 'NWS forecast for this map point', office, null)}
      subtitleExtra="could not load"
    >
      <SourceErrorNote label="NWS forecast" href={result.sourceUrl ?? NWS_GRID_BASELINE_DEF.url} />
    </ForecastCollapsibleSection>
  );
}

/** Right now, from the forecast grid (not a measurement). */
export function ForecastNowPanel({
  result,
  office,
  placeElevationFt,
  defaultOpen = true,
}: {
  result: Baseline;
  office: MountainWfo | null | undefined;
  placeElevationFt: number | null;
  defaultOpen?: boolean;
}) {
  const data = result.data;
  if (!data) return null;
  return (
    <ForecastCollapsibleSection
      title="This hour"
      meta={gridMeta(result, 'Gridpoint Forecast', 'Current hour from the NWS digital forecast grid', office, placeElevationFt)}
      defaultOpen={defaultOpen}
    >
      <ReadingGrid>
        <ReadingTile
          label="Temp"
          value={data.temperature !== null ? `${Math.round(data.temperature)}°F` : '—'}
          sub={data.conditions[0] ?? undefined}
        />
        {/* Only when NWS publishes an apparent temperature for this hour; never worked out here. */}
        {data.feelsLike !== null ? (
          <ReadingTile label="Feels like" value={`${Math.round(data.feelsLike)}°F`} sub={feelsLikeWhy(data)} />
        ) : null}
        <ReadingTile
          label="Wind"
          value={
            <span className="inline-flex items-center gap-1">
              <WindArrow from={data.windDirection} className="h-4 w-4" />
              {[data.windDirection, data.windSpeed].filter(Boolean).join(' ') || '—'}
            </span>
          }
          sub={data.windGust !== null ? `Gusts ${Math.round(data.windGust)} mph` : undefined}
        />
        <ReadingTile label="Humidity" value={fmtScalar(data.relativeHumidity, '%')} />
        <ReadingTile label="Visibility" value={fmtScalar(data.visibility, ' mi')} />
        <ReadingTile label="Dewpoint" value={fmtScalar(data.dewpoint, '°F')} />
        <ReadingTile label="Sky cover" value={fmtScalar(data.skyCover, '%')} />
        <ReadingTile label="Precip chance" value={fmtScalar(data.precipitation, '%')} sub="This hour" />
        <ReadingTile label="Rain and melted snow" value={qpfLabel(data.quantitativePrecipitation)} sub="This hour" />
        <ReadingTile label="Thunder chance" value={fmtScalar(data.probabilityOfThunderstorm, '%')} sub={data.probabilityOfThunderstorm == null ? 'Not in the forecast' : undefined} />
      </ReadingGrid>
      <GridReceipt result={result} product="Gridpoint forecast, this hour" office={office} />
    </ForecastCollapsibleSection>
  );
}

/** The next 48 hours strip, with every hour behind "All hours". */
export function Next48Panel({
  result,
  office,
}: {
  result: Baseline;
  office: MountainWfo | null | undefined;
}) {
  const periods = result.data?.hourlyForecast ?? [];
  if (periods.length === 0) return null;
  return (
    <ForecastOpenPanel
      title="Next 48 hours"
      meta={gridMeta(result, 'Hourly Forecast', 'Hour-by-hour temperatures, wind and precip chance from NWS', office)}
    >
      <HourlyStrip periods={periods} />
      <CollapsibleSection title={`All ${periods.length} hours`} subtitle="Full hourly table from NWS" defaultOpen={false}>
        <HourlyTable periods={periods} />
      </CollapsibleSection>
      <GridReceipt result={result} product="Hourly forecast, shown in 3-hour steps" office={office} />
    </ForecastOpenPanel>
  );
}

/** 7-day highs and lows, then each named period with its full text. */
export function SevenDayPanel({
  result,
  office,
}: {
  result: Baseline;
  office: MountainWfo | null | undefined;
}) {
  const daily = result.data?.dailyForecast?.slice(0, 7) ?? [];
  const periods = result.data?.forecastPeriods ?? [];
  if (daily.length === 0 && periods.length === 0) return null;
  return (
    <ForecastCollapsibleSection
      title="7-day forecast"
      meta={gridMeta(result, 'Gridpoint Forecast', "Named periods with the forecaster's short and detailed text", office)}
    >
      <div className="space-y-3">
        {daily.length ? <DailyList periods={daily} /> : null}
        {periods.length ? <PeriodNarratives periods={periods.slice(0, 4)} /> : null}
        {periods.length > 4 ? (
          <CollapsibleSection title={`Rest of the week (${periods.length - 4} more periods)`} defaultOpen={false}>
            <PeriodNarratives periods={periods.slice(4)} />
          </CollapsibleSection>
        ) : null}
      </div>
      <GridReceipt result={result} product="7-day forecast" office={office} />
    </ForecastCollapsibleSection>
  );
}

/** Supporting NWS grid fields; the headline value is NWS apparent temperature only. */
function feelsLikeWhy(data: BaselineForecast): string {
  const parts: string[] = [];
  if (data.apparentTemperature != null && Number.isFinite(data.apparentTemperature)) {
    parts.push(`NWS apparent temperature ${Math.round(data.apparentTemperature)}°`);
  }
  if (data.windChill != null && Number.isFinite(data.windChill)) parts.push(`wind chill ${Math.round(data.windChill)}°`);
  if (data.heatIndex != null && Number.isFinite(data.heatIndex)) parts.push(`heat index ${Math.round(data.heatIndex)}°`);
  return parts.join(' · ');
}

function fmtScalar(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${Math.round(value)}${suffix}`;
}

function qpfLabel(inches: number | null | undefined): string {
  if (inches === null || inches === undefined || !Number.isFinite(inches)) return '—';
  return `${inches.toFixed(2)} in`;
}

/** Every grid series NWS publishes for the point (collapsed). */
export function GridDetailsPanel({
  result,
  office,
}: {
  result: Baseline;
  office: MountainWfo | null | undefined;
}) {
  const g = result.data?.gridExtras;
  if (!g) return null;
  return (
    <ForecastCollapsibleSection
      title="Forecast numbers by hour"
      meta={gridMeta(result, 'Digital Forecast Database (NDFD) gridpoint', 'Raw grid time series for this map point', office)}
      defaultOpen={false}
    >
      <div className="space-y-3 text-caption">
        <SeriesRow title="Dewpoint (°F)" samples={g.dewpoint} />
        <SeriesRow title="Cloud cover (%)" samples={g.skyCover} />
        <SeriesRow title="Rain and melted snow (in)" samples={g.quantitativePrecipitation} format={(v) => (v !== null ? v.toFixed(2) : '—')} />
        <SeriesRow title="Thunder probability (%)" samples={g.probabilityOfThunderstorm} />
        <SeriesRow title="Snow level: rain turns to snow above (ft)" samples={g.snowLevel} />
        <SeriesRow title="Snowfall (in)" samples={g.snowfallAmount} />
        <SeriesRow title="Ice (in)" samples={g.iceAccumulation} />
        <SeriesRow title="Cloud base, ceiling (ft)" samples={g.ceilingHeight} />
      </div>
      <GridReceipt result={result} product="Gridpoint data" office={office} />
    </ForecastCollapsibleSection>
  );
}

/** Grid values arrive with float noise (ceiling 100.0000032 ft): whole numbers from 100 up, one decimal below. */
export function gridNumber(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 100) return Math.round(value).toLocaleString('en-US');
  return String(Math.round(value * 10) / 10);
}

function SeriesRow({
  title,
  samples,
  format,
}: {
  title: string;
  samples: GridValueSample[];
  format?: (value: number | null) => string;
}) {
  if (samples.length === 0) return null;
  const fmt = format ?? gridNumber;
  return (
    <div>
      <p className="font-bold">{title}</p>
      <ul className="ui-scroll-x mt-1 flex gap-1 overflow-x-auto">
        {samples.map((s) => (
          <li key={`${title}-${s.label}`} className="tile shrink-0 px-2 py-1">
            <span className="block font-bold">{s.label}</span>
            <span className="tabular-nums">{fmt(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HourlyTable({ periods }: { periods: NonNullable<BaselineForecast['hourlyForecast']> }) {
  return (
      <div className="data-table-card">
        <div className="data-table-scroll">
        <table className="data-table text-caption">
          <thead>
            <tr>
              <th scope="col"><span className="data-table-sort pointer-events-none">Time</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Temp</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Wind</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Gust</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Precip</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Weather</span></th>
              <th scope="col"><span className="data-table-sort pointer-events-none">Forecast</span></th>
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.startTime}>
                <td className="whitespace-nowrap font-bold">{formatEt(p.startTime)}</td>
                <td className="data-table-num">{p.temperature}°</td>
                <td>
                  {[p.windDirection, p.windSpeed].filter(Boolean).join(' ') || '—'}
                </td>
                <td>{p.windGust ?? '—'}</td>
                <td className="data-table-num">
                  {p.precipChance !== null && p.precipChance !== undefined ? `${p.precipChance}%` : '—'}
                </td>
                <td>{p.gridWeather ?? '—'}</td>
                <td>
                  <span className="flex items-center gap-1.5">
                    <ConditionIcon text={p.shortForecast} isDaytime={p.isDaytime} className="h-5 w-5 text-brand" />
                    {p.shortForecast ?? '—'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      </div>
  );
}

function PeriodNarratives({ periods }: { periods: ForecastSnippet[] }) {
  return (
      <ul className="ui-list">
        {periods.map((p) => (
          <li key={`${p.name}-${p.startTime}`} className="py-2.5">
            <p className="flex items-baseline justify-between gap-3">
              <span className="font-heading text-meta font-bold uppercase">{p.name}</span>
              <span className="text-heading font-bold tabular-nums">
                {p.temperature}°{p.isDaytime === false ? <span className="text-caption font-normal text-ink-2"> low</span> : null}
              </span>
            </p>
            {p.shortForecast ? (
              <p className="flex items-center gap-2 text-meta">
                <ConditionIcon text={p.shortForecast} isDaytime={p.isDaytime} className="h-6 w-6 text-brand" />
                {p.shortForecast}
              </p>
            ) : null}
            {p.detailedForecast ? <p className="mt-1 whitespace-pre-wrap text-caption text-ink-2">{p.detailedForecast}</p> : null}
          </li>
        ))}
      </ul>
  );
}

function DailyList({ periods }: { periods: NonNullable<BaselineForecast['dailyForecast']> }) {
  return (
    <div>
      <p className="text-tag font-bold uppercase tracking-label text-ink-2">Highs and lows</p>
      <ul className="ui-scroll-x mt-1 flex gap-1.5 overflow-x-auto">
        {periods.map((p) => (
          <li key={p.startTime} className="tile flex min-w-20 shrink-0 flex-col items-center px-2.5 py-1.5 text-caption">
            <span className="font-bold">{p.name}</span>
            <ConditionIcon text={p.shortForecast} isDaytime={p.isDaytime} className="my-0.5 h-7 w-7 text-brand" />
            <span className="tabular-nums">
              {p.isDaytime === false ? `${p.temperature}° low` : `${p.temperature}°${p.secondaryTemp !== undefined ? ` / ${p.secondaryTemp}°` : ''}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function formatEt(value: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
