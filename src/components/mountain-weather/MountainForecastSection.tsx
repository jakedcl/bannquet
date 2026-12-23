import { ForecastCollapsibleSection } from '@/components/mountain-weather/ForecastPanel';
import type { ForecastPanelMeta } from '@/lib/mountain-weather/forecast-panel';
import { SeeMoreTable } from '@/components/mountain-weather/SeeMoreToggle';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { SourceHeaderCredit } from '@/components/mountain-weather/kit';
import { tidyLabel } from '@/lib/mountain-weather/format-display';
import { buildMtnDisplay, fmtMtnAmount, fmtMtnLightning } from '@/lib/mountain-weather/mtn-display';
import { hasPositiveAccumulation } from '@/lib/mountain-weather/mtn-matrix-overlay';
import type { MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import {
  NWS_MTN_ALY_ENHANCED_DEF,
  NWS_MTN_BTV_ENHANCED_DEF,
  NWS_MTN_BTV_STANDARD_DEF,
} from '@/lib/mountain-weather/registry';

function fmtNum(value: number | null | undefined, suffix = ''): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value}${suffix}`;
}

function fmtWind(row: {
  windDir?: string | null;
  windDirDeg?: number | null;
  windMph?: number | null;
}): string {
  const compass = row.windDir ?? windDirFromDegrees(row.windDirDeg ?? null);
  const mph = fmtNum(row.windMph ?? null, ' mph');
  if (!compass && mph === '—') return '—';
  if (row.windDirDeg !== null && row.windDirDeg !== undefined && Number.isFinite(row.windDirDeg)) {
    const deg = `${Math.round(row.windDirDeg)}°`;
    return [compass, deg, mph !== '—' ? mph : null].filter(Boolean).join(' ');
  }
  return [compass, mph !== '—' ? mph : null].filter(Boolean).join(' ');
}

/** Rows shown before "See more": about the next day. */
const FIRST_ROWS = 24;

type MtnDisplay = ReturnType<typeof buildMtnDisplay>;

function HourlyTable({ rows, meta }: { rows: MtnDisplay['hourly']; meta: MtnDisplay['meta'] }) {
  const renderRow = (row: MtnDisplay['hourly'][number]) => (
    <tr key={`${row.label}-${row.tempF}-${row.windMph}`} className="border-t border-hairline">
      <td className="whitespace-nowrap px-2 py-1 font-bold">{row.label}</td>
      <td className="px-2 py-1 tabular-nums">{fmtNum(row.tempF, '°')}</td>
      <td className="px-2 py-1">{fmtWind(row)}</td>
      {meta.showGust ? <td className="px-2 py-1 tabular-nums">{fmtNum(row.gustMph, ' mph')}</td> : null}
      <td className="px-2 py-1 tabular-nums">{fmtNum(row.windChillF, '°')}</td>
      <td className="px-2 py-1 tabular-nums">{fmtNum(row.precipPct, '%')}</td>
      <td className="min-w-[9rem] max-w-[14rem] whitespace-normal px-2 py-1 [overflow-wrap:anywhere]">{row.sky ?? '—'}</td>
      {meta.showLightning ? (
        <td className="px-2 py-1">{fmtMtnLightning(row.lightning)}</td>
      ) : null}
    </tr>
  );
  const hiddenCount = rows.length - FIRST_ROWS;

  return (
    <SeeMoreTable
      className="w-max min-w-full text-caption"
      head={
        <thead className="bg-surface-gray text-tag uppercase tracking-label">
          <tr className="text-left uppercase tracking-wide">
            <th className="px-2 py-1">Period</th>
            <th className="px-2 py-1">Temp</th>
            <th className="px-2 py-1">Wind</th>
            {meta.showGust ? <th className="px-2 py-1">Gust</th> : null}
            <th className="px-2 py-1">Wind chill</th>
            <th className="px-2 py-1">Precip</th>
            <th className="px-2 py-1">Sky</th>
            {meta.showLightning ? <th className="px-2 py-1">Lightning</th> : null}
          </tr>
        </thead>
      }
      rows={rows.slice(0, FIRST_ROWS).map(renderRow)}
      hiddenRows={hiddenCount > 0 ? rows.slice(FIRST_ROWS).map(renderRow) : null}
      moreLabel={`See more hours (${hiddenCount})`}
    />
  );
}

/** Peak-specific forecaster narratives without the duplicate hourly or snow/ice tables. */
export function MountainForecastNarratives({
  result,
  placeName,
}: {
  result: SourceResult<MtnPointBundle>;
  placeName: string;
}) {
  if (result.status === 'error' || !result.data) return null;
  const data = result.data;
  const narratives = data.standard?.narratives ?? [];
  if (narratives.length === 0) return null;
  const { meta } = buildMtnDisplay(data);
  const elev = meta.nwsElevationFt !== null ? `${meta.nwsElevationFt.toLocaleString('en-US')} ft` : null;

  return (
    <div className="px-2.5 py-2 sm:px-3 sm:py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <p className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">
          Forecaster&rsquo;s forecast · {placeName}
          {elev ? ` · ${elev}` : ''}
        </p>
        <div className="ml-auto">
          <SourceHeaderCredit
            org={data.office === 'BTV' ? NWS_MTN_BTV_ENHANCED_DEF.org : NWS_MTN_ALY_ENHANCED_DEF.org}
            at={result.issuedAt}
            verb="updated"
            status={result.status}
            expectedEveryHours={NWS_MTN_BTV_ENHANCED_DEF.expectedEveryHours}
            href={result.sourceUrl}
          />
        </div>
      </div>
      {!result.issuedAt && meta.issuedLine ? <p className="text-xs font-bold text-ink">{meta.issuedLine}</p> : null}
      <NarrativeList narratives={narratives} />
    </div>
  );
}

export function MountainForecastTables({
  result,
  placeName,
}: {
  result: SourceResult<MtnPointBundle>;
  placeName: string;
}) {
  if (result.status === 'error' || !result.data) {
    return (
      <SourceErrorNote label="Mountain forecast" href={result.sourceUrl ?? NWS_MTN_BTV_STANDARD_DEF.url} />
    );
  }

  const data = result.data;
  const display = buildMtnDisplay(data);
  const { meta, hourly, snowIce } = display;
  const narratives = data.standard?.narratives ?? [];
  const showSnowIce = meta.showSnowBlocks && snowIce.length > 0 && hasPositiveAccumulation(snowIce);

  return (
    <div className="space-y-4 text-sm">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
          {narratives.length > 0 ? (
            <p className="text-xs font-bold uppercase text-ink-2">Forecaster&rsquo;s words · {placeName}</p>
          ) : null}
          <div className="ml-auto">
            <SourceHeaderCredit
              org={data.office === 'BTV' ? NWS_MTN_BTV_ENHANCED_DEF.org : NWS_MTN_ALY_ENHANCED_DEF.org}
              at={result.issuedAt}
              verb="updated"
              status={result.status}
              expectedEveryHours={NWS_MTN_BTV_ENHANCED_DEF.expectedEveryHours}
              href={result.sourceUrl}
            />
          </div>
        </div>
        {/* The bulletin's own time line, only when the credit has no time to show. */}
        {!result.issuedAt && meta.issuedLine ? <p className="text-xs font-bold text-ink">{meta.issuedLine}</p> : null}
        {narratives.length > 0 ? <NarrativeList narratives={narratives} /> : null}
      </div>
      <HourlyTable rows={hourly} meta={meta} />
      {showSnowIce ? (
        <div className="overflow-x-auto">
          <p className="text-xs font-bold uppercase text-ink-2">6-hour snow and ice totals</p>
          <table className="mt-1 min-w-full border border-hairline text-xs">
            <thead className="bg-surface-gray text-tag uppercase tracking-label">
              <tr className="text-left uppercase tracking-wide">
                <th className="px-2 py-1">Block start</th>
                <th className="px-2 py-1">Snow</th>
                {meta.showIce ? <th className="px-2 py-1">Ice</th> : null}
              </tr>
            </thead>
            <tbody>
              {snowIce.map((block) => (
                <tr key={block.label} className="border-t border-hairline">
                  <td className="whitespace-nowrap px-2 py-1 font-bold">{block.label}</td>
                  <td className="px-2 py-1 tabular-nums">{fmtMtnAmount(block.snowIn)}</td>
                  {meta.showIce ? <td className="px-2 py-1 tabular-nums">{fmtMtnAmount(block.iceIn)}</td> : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}

export function MountainForecastSection({
  result,
  placeName,
}: {
  result: SourceResult<MtnPointBundle> | null;
  placeName: string;
}) {
  if (!result) return null;

  const mtnPanelMeta = (detail?: string): ForecastPanelMeta => {
    const office = result.data?.office;
    const org =
      office === 'BTV'
        ? NWS_MTN_BTV_ENHANCED_DEF.org
        : office === 'ALY'
          ? NWS_MTN_ALY_ENHANCED_DEF.org
          : 'National Weather Service';
    return {
      product: `Mountain Point Forecast (${result.data?.enhanced ? 'enhanced' : 'standard'})`,
      org,
      description: 'Hour-by-hour mountain table and forecaster narratives',
      issuedAt: result.issuedAt,
      verb: 'updated',
      detail,
    };
  };

  if (result.status === 'error' || !result.data) {
    return (
      <ForecastCollapsibleSection
        title="Mountain forecast, hour by hour"
        meta={mtnPanelMeta()}
        subtitleExtra="could not load"
      >
        <SourceErrorNote label="Mountain forecast" href={result.sourceUrl ?? NWS_MTN_BTV_STANDARD_DEF.url} />
      </ForecastCollapsibleSection>
    );
  }

  const data = result.data;
  const display = buildMtnDisplay(data);
  const { meta } = display;
  const elev =
    meta.nwsElevationFt !== null ? `${meta.nwsElevationFt.toLocaleString('en-US')} ft` : null;
  const locationDetail = [tidyLabel(data.loc), elev].filter(Boolean).join(' · ');

  return (
    <ForecastCollapsibleSection
      title="Mountain forecast, hour by hour"
      meta={mtnPanelMeta(locationDetail || undefined)}
      defaultOpen
    >
      <MountainForecastTables result={result} placeName={placeName} />
    </ForecastCollapsibleSection>
  );
}

function NarrativeList({ narratives }: { narratives: { name: string; text: string }[] }) {
  return (
    <ul className="mt-1 list-none space-y-2 text-caption leading-tight text-ink">
      {narratives.map((block) => (
        <li key={block.name} className="[overflow-wrap:anywhere]">
          <p className="font-bold">{block.name}</p>
          <p>{block.text}</p>
        </li>
      ))}
    </ul>
  );
}
