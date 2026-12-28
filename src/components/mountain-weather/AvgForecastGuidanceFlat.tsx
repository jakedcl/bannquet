'use client';

import { useMemo, useState } from 'react';
import { chipClass } from '@/components/hub/Button';
import { FlatCollapsible } from '@/components/mountain-weather/FlatCollapsible';
import { SourceReceipt, shortOrg } from '@/components/mountain-weather/kit';
import { tidyLabel } from '@/lib/mountain-weather/format-display';
import { SourceErrorNote } from '@/components/mountain-weather/SourceErrorNote';
import { mergeAvgDateGrids } from '@/lib/mountain-weather/avg-matrix';
import type { AvgCell, AvgDateGrid, AvgPlaceSlice } from '@/lib/mountain-weather/avg-types';
import { defaultResumeHint } from '@/lib/mountain-weather/parse/seasonal-off';
import { NWS_AVG_BTV_DEF, NWS_AVG_GYX_DEF } from '@/lib/mountain-weather/avg-source-defs';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

const OFFICE_DEF = {
  BTV: NWS_AVG_BTV_DEF,
  GYX: NWS_AVG_GYX_DEF,
} as const;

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

function formatCell(value: AvgCell): string {
  if (value === null) return '—';
  if (value === 'T') return 'T';
  return String(value);
}

function avgTabLabel(result: SourceResult<AvgPlaceSlice>): string {
  const data = result.data;
  if (!data) return 'AVG';
  const title = tidyLabel(data.point.title) ?? 'AVG point';
  const elev =
    data.elevationNote ??
    (data.point.elevationFt !== null ? `${data.point.elevationFt.toLocaleString('en-US')} ft` : null);
  if (elev && !/\bft\b/i.test(title)) return `${title} (${elev})`;
  return title;
}

function avgHeaderGroups(columns: ReturnType<typeof mergeAvgDateGrids>['columns']) {
  const groups: { label: string; span: number }[] = [];
  for (const col of columns) {
    const last = groups[groups.length - 1];
    if (!last || last.label !== col.groupLabel) groups.push({ label: col.groupLabel, span: 1 });
    else last.span += 1;
  }
  return groups;
}

function avgColumnBoundary(columns: ReturnType<typeof mergeAvgDateGrids>['columns'], index: number): string {
  if (index <= 0) return '';
  return columns[index - 1]?.groupLabel !== columns[index]?.groupLabel ? 'fx-matrix-granularity-boundary' : '';
}

function AvgMergedMatrix({ grids }: { grids: AvgDateGrid[] }) {
  const { columns, rows } = useMemo(() => mergeAvgDateGrids(grids), [grids]);
  const groups = useMemo(() => avgHeaderGroups(columns), [columns]);

  return (
    <div className="fx-matrix-scroll">
      <table className="fx-matrix-table">
        <thead>
          <tr>
            <th className="fx-matrix-sticky-label" rowSpan={2}>
              Field
            </th>
            {groups.map((group, idx) => (
              <th key={`${group.label}-${idx}`} colSpan={group.span} className="fx-matrix-head-day">
                {group.label}
              </th>
            ))}
          </tr>
          <tr>
            {columns.map((col, idx) => (
              <th
                key={col.key}
                className={`fx-matrix-head-slot ${avgColumnBoundary(columns, idx)}`}
              >
                {col.slotLabel}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.key} className={rowIndex % 2 === 1 ? 'fx-matrix-row-stripe' : undefined}>
              <th scope="row" className="fx-matrix-sticky-label">
                {tidyLabel(row.label)}
              </th>
              {row.values.map((cell, idx) => (
                <td key={idx} className={`fx-matrix-cell ${avgColumnBoundary(columns, idx)}`}>
                  {formatCell(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AvgLegend() {
  return (
    <dl className="grid gap-1 text-caption text-ink-2 sm:grid-cols-2">
      <div>
        <dt className="inline font-bold">Cloud cover codes: </dt>
        <dd className="inline">CL clear · FW few · SC scattered · BK broken (mostly cloudy) · OV overcast</dd>
      </div>
      <div>
        <dt className="inline font-bold">6-hour rows: </dt>
        <dd className="inline">totals for the 6 hours ending at that column</dd>
      </div>
      <div>
        <dt className="inline font-bold">Snow level: </dt>
        <dd className="inline">rain turns to snow above this height, in thousands of feet</dd>
      </div>
      <div>
        <dt className="inline font-bold">Snow ratio and density: </dt>
        <dd className="inline">inches of snow per inch of water (10:1 is typical; higher is fluffier), and water as a share of new snow</dd>
      </div>
    </dl>
  );
}

function AvgSliceBody({ result }: { result: SourceResult<AvgPlaceSlice> }) {
  const def = result.data ? OFFICE_DEF[result.data.office] : null;
  const seasonal = result.status === 'seasonal-off';

  if (result.status === 'error' || !result.data) {
    return (
      <SourceErrorNote label="AVG recreation points" href={result.sourceUrl ?? def?.url ?? 'https://www.weather.gov/'} />
    );
  }

  const data = result.data;
  return (
    <div className="space-y-3 text-sm">
      {seasonal ? (
        <p className="border border-hairline bg-surface p-2 text-xs font-bold">
          {defaultResumeHint('AVG')}
          {result.issuedAt ? ` Last issued ${formatEt(result.issuedAt)} ET.` : ''}
          {data.seasonalMessage ? ` ${data.seasonalMessage}` : null}
        </p>
      ) : (
        <>
          <AvgMergedMatrix grids={data.point.grids} />
          <AvgLegend />
        </>
      )}
      <SourceReceipt
        org={def?.org ?? `National Weather Service ${data.office}`}
        product="Avalanche Weather Guidance (AVG)"
        at={result.issuedAt}
        status={result.status}
        expectedEveryHours={def?.expectedEveryHours}
        href={result.sourceUrl}
      />
    </div>
  );
}

/** Flat, collapsed AVG block with optional elevation/area pills (unified place page). */
export function AvgForecastGuidanceFlat({
  results,
  anchorId,
  bare = false,
}: {
  results: SourceResult<AvgPlaceSlice>[];
  anchorId?: string;
  /** Without its own fold, for a tab that already has one. */
  bare?: boolean;
}) {
  const labels = useMemo(() => results.map((r) => avgTabLabel(r)), [results]);
  const [selected, setSelected] = useState(0);
  const safeIndex = selected < results.length ? selected : 0;
  const active = results[safeIndex];
  const multi = results.length > 1;

  const body = (
    <>
      <p className="mb-3 text-xs text-ink-2">
        Hour-by-hour NWS Avalanche Weather Guidance (AVG). Tables are forecast weather, not a danger rating.
      </p>
      {multi ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {results.map((result, idx) => (
            <button
              key={`${result.data?.pointMatch ?? 'avg'}-${idx}`}
              type="button"
              className={chipClass(safeIndex === idx, 'max-w-full text-left')}
              onClick={() => setSelected(idx)}
            >
              {labels[idx]}
            </button>
          ))}
        </div>
      ) : null}
      {active ? <AvgSliceBody result={active} /> : null}
    </>
  );
  if (bare) return body;

  return (
    <FlatCollapsible
      anchorId={anchorId}
      title="Avalanche Weather Guidance"
      subtitle="Forecast weather only — not an avalanche danger rating"
      defaultOpen={false}
      className="[&>button]:border-t-0"
    >
      {body}
    </FlatCollapsible>
  );
}