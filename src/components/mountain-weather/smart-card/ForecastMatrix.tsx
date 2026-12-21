'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import { WindArrow } from '@/components/mountain-weather/kit';
import { gridNumber } from '@/lib/mountain-weather/grid-display-units';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import {
  build48hrColumns,
  build6DayColumns,
  buildMatrixCells,
  chillTier,
  matrixCeilingRowVisible,
  matrixRowHasFeels,
  matrixRowHasPrecipPct,
  matrixRowHasRain,
  matrixRowHasSkyCover,
  matrixRowHasSnow,
  sunEventsForDay,
  tempTier,
  type ForecastMatrixCell,
  type ForecastMatrixColumn,
  type MatrixMode,
  windSpeedTier,
} from '@/lib/mountain-weather/forecast-matrix';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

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

function headerGroups(columns: ForecastMatrixColumn[], mode: MatrixMode) {
  const groups: { key: string; label: string; span: number }[] = [];
  for (const col of columns) {
    const last = groups[groups.length - 1];
    if (mode === '48hr') {
      if (!last || last.key !== col.headerGroupKey) {
        groups.push({ key: col.headerGroupKey, label: col.dayLabel, span: 1 });
      } else {
        last.span += 1;
      }
    } else if (!last || last.key !== col.headerGroupKey) {
      groups.push({ key: col.headerGroupKey, label: col.dayLabel, span: 3 });
    }
  }
  return groups;
}

export function ForecastMatrix({
  baseline,
  sky,
  mode,
}: {
  baseline: BaselineForecast;
  sky?: PlaceSkyData | null;
  mode: MatrixMode;
}) {
  const hourly = baseline.hourlyForecast ?? [];
  const extras = baseline.gridExtras;
  const [nowMs] = useState(() => Date.now());
  const columns = useMemo(() => {
    return mode === '6day' ? build6DayColumns(hourly, nowMs, 6) : build48hrColumns(hourly, nowMs);
  }, [hourly, mode, nowMs]);
  const cells = useMemo(
    () => buildMatrixCells(mode, columns, hourly, extras ?? null),
    [columns, extras, hourly, mode],
  );
  const showCeiling = matrixCeilingRowVisible(extras ?? null, cells);
  const groups = headerGroups(columns, mode);

  if (columns.length === 0) {
    return <p className="text-sm text-ink-2">Hourly forecast not available.</p>;
  }

  type BodyRow = {
    label: string;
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
      label: 'Cloud %',
      render: (cell) => (cell.skyCover != null ? `${Math.round(cell.skyCover)}%` : '—'),
      visible: matrixRowHasSkyCover,
    },
  ];
  if (showCeiling) {
    bodyRows.push({
      label: 'Ceiling ft',
      render: (cell) => (cell.ceilingFt != null ? gridNumber(cell.ceilingFt) : '—'),
    });
  }
  bodyRows.push(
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
  );

  const visibleRows = bodyRows.filter((row) => (row.visible ? row.visible(cells) : true));
  const showSunRow =
    mode === '6day' &&
    groups.some((g) => {
      const sun = sunEventsForDay(sky, g.key);
      return Boolean(sun.sunrise || sun.sunset);
    });

  return (
    <div className="fx-matrix-scroll -mx-1 px-1">
      <table className="fx-matrix-table" aria-label="Forecast matrix">
        <thead>
          <tr>
            <th className="fx-matrix-sticky-label bg-surface" aria-hidden />
            {groups.map((g) => (
              <th key={g.key} colSpan={g.span} className="fx-matrix-head-day">
                {g.label}
              </th>
            ))}
          </tr>
          {mode === '6day' ? (
            <tr>
              <th className="fx-matrix-sticky-label bg-surface" aria-hidden />
              {columns.map((col) => (
                <th key={col.key} className="fx-matrix-head-slot">
                  {col.part ? partLabel(col.part) : ''}
                </th>
              ))}
            </tr>
          ) : (
            <tr>
              <th className="fx-matrix-sticky-label bg-surface" aria-hidden />
              {columns.map((col) => (
                <th key={col.key} className="fx-matrix-head-slot">
                  {col.timeLabel}
                </th>
              ))}
            </tr>
          )}
        </thead>
        <tbody>
          {visibleRows.map((bodyRow, rowIndex) => (
            <tr key={bodyRow.label} className={rowIndex % 2 === 1 ? 'fx-matrix-row-stripe' : undefined}>
              <th scope="row" className="fx-matrix-sticky-label">
                {bodyRow.label}
              </th>
              {cells.map((cell, index) => (
                <td key={columns[index].key} className="fx-matrix-cell">
                  {bodyRow.render(cell, index)}
                </td>
              ))}
            </tr>
          ))}
          {showSunRow ? (
            <tr className={visibleRows.length % 2 === 1 ? 'fx-matrix-row-stripe' : undefined}>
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
        </tbody>
      </table>
    </div>
  );
}