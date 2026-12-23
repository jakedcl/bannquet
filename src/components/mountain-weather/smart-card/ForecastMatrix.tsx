'use client';

import { useId, useMemo, useState, type ReactNode } from 'react';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import { WindArrow } from '@/components/mountain-weather/kit';
import { gridNumber } from '@/lib/mountain-weather/grid-display-units';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import {
  buildMatrixCells,
  buildUnifiedTimelineColumns,
  chillTier,
  matrixCeilingRowVisible,
  matrixRowHasFeels,
  matrixRowHasPrecipPct,
  matrixRowHasRain,
  matrixRowHasSkyCover,
  matrixRowHasSnow,
  moonEventsForDay,
  sunEventsForDay,
  tempTier,
  type ForecastMatrixCell,
  type ForecastMatrixColumn,
  windSpeedTier,
} from '@/lib/mountain-weather/forecast-matrix';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import {
  alignMtnOverlayToColumns,
  type MtnMatrixOverlay,
} from '@/lib/mountain-weather/mtn-matrix-overlay';
import {
  fmtMtnInClouds,
  fmtMtnLightningRisk,
  mtnLightningShowsRisk,
} from '@/lib/mountain-weather/mtn-display';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';

function fmtInches(v: number | null): string {
  if (v == null || v <= 0) return '—';
  if (v < 0.1) return v.toFixed(2);
  return String(Math.round(v * 10) / 10);
}

function fmtPct(v: number | null): string {
  if (v == null) return '—';
  if (v <= 0) return '—';
  return `${Math.round(v)}%`;
}

function fmtTemp(v: number | null): string {
  if (v == null) return '—';
  return `${Math.round(v)}°`;
}

function partLabel(part: 'am' | 'pm' | 'night'): string {
  if (part === 'am') return 'AM';
  if (part === 'pm') return 'PM';
  return 'Night';
}

function slotLabel(col: ForecastMatrixColumn): string {
  if (col.part) return partLabel(col.part);
  return col.timeLabel ?? '';
}

function WindCell({ cell }: { cell: ForecastMatrixCell }) {
  const tier = windSpeedTier(cell.windMph);
  const tierClass = tier ? `fx-wind-${tier}` : '';
  if (cell.windMph == null) return <span>—</span>;
  return (
    <span className={`fx-matrix-wind-badge ${tierClass}`}>
      <WindArrow from={cell.windDir} className="h-3 w-3" />
      <span>{Math.round(cell.windMph)}</span>
      {cell.gustMph != null && cell.gustMph > (cell.windMph ?? 0) ? (
        <span className="text-tag font-normal opacity-80">G{Math.round(cell.gustMph)}</span>
      ) : null}
    </span>
  );
}

function headerGroups(columns: ForecastMatrixColumn[]) {
  const groups: { key: string; label: string; span: number }[] = [];
  for (const col of columns) {
    const last = groups[groups.length - 1];
    if (!last || last.key !== col.headerGroupKey) {
      groups.push({ key: col.headerGroupKey, label: col.dayLabel, span: 1 });
    } else {
      last.span += 1;
    }
  }
  return groups;
}

function boundaryClass(col: ForecastMatrixColumn): string {
  return col.granularityBoundary ? 'fx-matrix-granularity-boundary' : '';
}

export function ForecastMatrix({
  baseline,
  sky,
  mtnOverlay,
}: {
  baseline: BaselineForecast;
  sky?: PlaceSkyData | null;
  mtnOverlay?: MtnMatrixOverlay | null;
}) {
  const hourly = baseline.hourlyForecast ?? [];
  const extras = baseline.gridExtras;
  const [nowMs] = useState(() => Date.now());
  const [showDetails, setShowDetails] = useState(false);
  const tableId = useId();
  const columns = useMemo(() => buildUnifiedTimelineColumns(hourly, nowMs, 6), [hourly, nowMs]);
  const cells = useMemo(
    () => buildMatrixCells(columns, hourly, extras ?? null),
    [columns, extras, hourly],
  );
  const mtnDetails = useMemo(
    () => alignMtnOverlayToColumns(columns, mtnOverlay),
    [columns, mtnOverlay],
  );
  const showCeiling = matrixCeilingRowVisible(extras ?? null, cells);
  const groups = headerGroups(columns);

  if (columns.length === 0) {
    return <p className="text-sm text-ink-2">Hourly forecast not available.</p>;
  }

  type BodyRow = {
    label: string;
    detail?: boolean;
    render: (cell: ForecastMatrixCell, index: number) => ReactNode;
    visible?: (cells: ForecastMatrixCell[]) => boolean;
  };
  const bodyRows: BodyRow[] = [
    {
      label: 'Weather',
      render: (cell) => (
        <div className="flex flex-col items-center gap-px">
          <ConditionIcon text={cell.shortForecast} isDaytime={cell.isDaytime} className="h-4 w-4 text-brand" />
          <span className="max-w-[4.25rem] text-tag leading-tight text-ink-2">{cell.conditionLabel}</span>
        </div>
      ),
    },
    {
      label: 'Temp °F',
      render: (cell) => {
        const tier = tempTier(cell.tempF);
        return (
          <span
            className={`tabular-nums font-bold ${tier ? `fx-temp-${tier}` : ''} inline-block min-w-[2.25rem] rounded-control px-0.5 py-px`}
          >
            {fmtTemp(cell.tempF)}
          </span>
        );
      },
    },
    {
      label: 'Feels °F',
      render: (cell) => {
        const tier = chillTier(cell.feelsF);
        return (
          <span
            className={`tabular-nums ${tier ? `fx-chill-${tier}` : ''} inline-block min-w-[2.25rem] rounded-control px-0.5 py-px`}
          >
            {fmtTemp(cell.feelsF)}
          </span>
        );
      },
      visible: matrixRowHasFeels,
    },
    { label: 'Wind mph', render: (cell) => <WindCell cell={cell} /> },
    {
      label: 'Snow in',
      render: (cell) => (
        <span className={cell.snowIn != null && cell.snowIn > 0 ? 'fx-matrix-snow-hit tabular-nums' : 'tabular-nums'}>
          {fmtInches(cell.snowIn)}
        </span>
      ),
      visible: matrixRowHasSnow,
    },
    {
      label: 'Rain in',
      render: (cell) => (
        <span className={cell.rainIn != null && cell.rainIn > 0 ? 'fx-matrix-precip-hit tabular-nums' : 'tabular-nums'}>
          {fmtInches(cell.rainIn)}
        </span>
      ),
      visible: matrixRowHasRain,
    },
    {
      label: 'Precip %',
      render: (cell) => <span className="tabular-nums">{fmtPct(cell.precipPct)}</span>,
      visible: matrixRowHasPrecipPct,
    },
    {
      label: 'Cloud %',
      detail: true,
      render: (cell) => (cell.skyCover != null ? `${Math.round(cell.skyCover)}%` : '—'),
      visible: matrixRowHasSkyCover,
    },
  ];
  if (showCeiling) {
    bodyRows.push({
      label: 'Ceiling ft',
      detail: true,
      render: (cell) => (cell.ceilingFt != null ? gridNumber(cell.ceilingFt) : '—'),
    });
  }
  if (mtnDetails.some((d) => d.sky)) {
    bodyRows.push({
      label: 'In clouds',
      detail: true,
      render: (_cell, index) => (
        <span className="text-tag leading-tight">{fmtMtnInClouds(mtnDetails[index]?.sky)}</span>
      ),
    });
  }
  if (mtnDetails.some((d) => d.windDirDeg !== null)) {
    bodyRows.push({
      label: 'Bearing',
      detail: true,
      render: (_cell, index) => {
        const deg = mtnDetails[index]?.windDirDeg;
        const dir = windDirFromDegrees(deg ?? null);
        return <span className="tabular-nums text-tag font-bold">{dir ?? '—'}</span>;
      },
    });
  }
  if (mtnDetails.some((d) => mtnLightningShowsRisk(d.lightning))) {
    bodyRows.push({
      label: 'Lightning',
      detail: true,
      render: (_cell, index) => (
        <span className="text-tag">{fmtMtnLightningRisk(mtnDetails[index]?.lightning ?? null)}</span>
      ),
    });
  }

  const visibleRows = bodyRows.filter((row) => (row.visible ? row.visible(cells) : true));
  const showSunRow = groups.some((g) => {
    const sun = sunEventsForDay(sky, g.key);
    return Boolean(sun.sunrise || sun.sunset);
  });
  const showMoonRow = groups.some((g) => {
    const moon = moonEventsForDay(sky, g.key);
    return Boolean(moon.moonrise || moon.moonset || moon.phase);
  });

  const iceBlocks = mtnOverlay?.iceBlocks ?? [];
  const hasDetails =
    showSunRow || showMoonRow || iceBlocks.length > 0 || visibleRows.some((row) => row.detail);
  const detailClass = showDetails ? '' : 'hidden';
  const bodyRowCountBeforeToggle =
    visibleRows.length + (showSunRow ? 1 : 0) + (showMoonRow ? 1 : 0);
  const toggleStripe = bodyRowCountBeforeToggle % 2 === 1;

  return (
    <>
      <p className="mb-2 text-tag text-ink-2 sm:hidden" aria-hidden="true">
        Swipe for later forecasts <span aria-hidden="true">→</span>
      </p>
      <div className="fx-matrix-scroll -mx-1 px-1" role="region" aria-label="Scrollable forecast" tabIndex={0}>
        <table id={tableId} className="fx-matrix-table" aria-label="Six-day forecast timeline">
          <thead>
            <tr>
              <th className="fx-matrix-sticky-label bg-surface" aria-hidden />
              {groups.map((g) => (
                <th key={g.key} colSpan={g.span} className="fx-matrix-head-day">
                  {g.label}
                </th>
              ))}
            </tr>
            <tr>
              <th className="fx-matrix-sticky-label bg-surface" aria-hidden />
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`fx-matrix-head-slot ${boundaryClass(col)}`}
                  title={col.granularityBoundary ? '3-hour columns · then AM / PM / Night' : undefined}
                >
                  {col.granularityBoundary ? (
                    <span className="fx-matrix-granularity-cue">AM/PM</span>
                  ) : null}
                  {slotLabel(col)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((bodyRow, rowIndex) => (
              <tr key={bodyRow.label} className={[rowIndex % 2 === 1 ? 'fx-matrix-row-stripe' : '', bodyRow.detail ? detailClass : ''].join(' ')}>
                <th scope="row" className="fx-matrix-sticky-label">
                  {bodyRow.label}
                </th>
                {cells.map((cell, index) => (
                  <td key={columns[index].key} className={`fx-matrix-cell ${boundaryClass(columns[index])}`}>
                    {bodyRow.render(cell, index)}
                  </td>
                ))}
              </tr>
            ))}
            {showSunRow ? (
              <tr className={`${detailClass} ${visibleRows.length % 2 === 1 ? 'fx-matrix-row-stripe' : ''}`}>
                <th scope="row" className="fx-matrix-sticky-label">
                  Sun
                </th>
                {groups.map((g) => {
                  const sun = sunEventsForDay(sky, g.key);
                  if (!sun.sunrise && !sun.sunset) {
                    return (
                      <td key={`sun-${g.key}`} colSpan={g.span} className="fx-matrix-cell text-ink-3">
                        —
                      </td>
                    );
                  }
                  return (
                    <td key={`sun-${g.key}`} colSpan={g.span} className="fx-matrix-cell">
                      <span className="text-tag leading-tight">
                        {sun.sunrise ? <span className="mr-2">↑ {sun.sunrise}</span> : null}
                        {sun.sunset ? <span>↓ {sun.sunset}</span> : null}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ) : null}
            {showMoonRow ? (
              <tr
                className={`${detailClass} ${(visibleRows.length + (showSunRow ? 1 : 0)) % 2 === 1 ? 'fx-matrix-row-stripe' : ''}`}
              >
                <th scope="row" className="fx-matrix-sticky-label">
                  Moon
                </th>
                {groups.map((g) => {
                  const moon = moonEventsForDay(sky, g.key);
                  if (!moon.moonrise && !moon.moonset && !moon.phase) {
                    return (
                      <td key={`moon-${g.key}`} colSpan={g.span} className="fx-matrix-cell text-ink-3">
                        —
                      </td>
                    );
                  }
                  return (
                    <td key={`moon-${g.key}`} colSpan={g.span} className="fx-matrix-cell">
                      <div className="text-tag leading-tight">
                        {moon.moonrise || moon.moonset ? (
                          <div>
                            {moon.moonrise ? <span className="mr-2">↑ {moon.moonrise}</span> : null}
                            {moon.moonset ? <span>↓ {moon.moonset}</span> : null}
                          </div>
                        ) : null}
                        {moon.phase ? <div className="text-ink-2">{moon.phase}</div> : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ) : null}
            {hasDetails ? (
              <tr className={toggleStripe ? 'fx-matrix-row-stripe' : ''}>
                <th scope="row" className="fx-matrix-sticky-label">
                  <button
                    type="button"
                    className="min-h-11 w-full text-left text-tag font-bold text-ink"
                    aria-expanded={showDetails}
                    aria-controls={tableId}
                    onClick={() => setShowDetails((open) => !open)}
                  >
                    {showDetails ? (
                      <>
                        Less <span aria-hidden="true">▴</span>
                      </>
                    ) : (
                      <>
                        More <span aria-hidden="true">▾</span>
                      </>
                    )}
                  </button>
                </th>
                {columns.map((col) => (
                  <td
                    key={`toggle-${col.key}`}
                    className={`fx-matrix-cell ${boundaryClass(col)}`}
                    aria-hidden="true"
                  />
                ))}
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      {showDetails && iceBlocks.length > 0 ? (
        <p className="mt-2 text-tag text-ink-2">
          <span className="font-bold text-ink">Ice (6-hr): </span>
          {iceBlocks.map((b, i) => (
            <span key={b.label}>
              {i > 0 ? ' · ' : ''}
              {b.label}: <span className="tabular-nums">{b.iceText}</span>
            </span>
          ))}
        </p>
      ) : null}
    </>
  );
}