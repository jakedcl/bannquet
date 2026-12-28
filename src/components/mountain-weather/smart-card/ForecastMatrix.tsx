'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { windFromDegrees } from '@/components/mountain-weather/kit';
import { ForecastWeatherPicture } from '@/components/mountain-weather/smart-card/ForecastWeatherPicture';
import { gridNumber } from '@/lib/mountain-weather/grid-display-units';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import {
  buildForecastColumns,
  buildMatrixCells,
  heatBand,
  matrixRowHas,
  moonEventsForDay,
  sunEventsForDay,
  windSpeedTier,
  type ForecastMatrixCell,
  type ForecastMatrixColumn,
} from '@/lib/mountain-weather/forecast-matrix';
import type { ModelAmounts } from '@/types/weather';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import { alignMtnOverlayToColumns, type MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import { fmtMtnInClouds, fmtMtnLightningRisk, mtnLightningShowsRisk } from '@/lib/mountain-weather/mtn-display';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';

const PART_LABEL = { am: 'AM', pm: 'PM', night: 'Night' } as const;

/** "0" is a forecast of none, a dash means there is no amount for that time. */
function fmtInches(v: number | null): string {
  if (v == null) return '—';
  if (v <= 0) return '0';
  if (v < 0.1) return v.toFixed(2);
  return String(Math.round(v * 10) / 10);
}

function modelRunLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric' });
}

function WindBadge({ cell }: { cell: ForecastMatrixCell }) {
  if (cell.windMph == null) return <span>—</span>;
  const from = windFromDegrees(cell.windDir);
  return (
    <svg viewBox="0 0 40 40" className="fc-wind" role="img" aria-label={`${cell.windMph} mph${cell.windDir ? ` from ${cell.windDir}` : ''}`}>
      {from !== null ? (
        <path d="M20 0.5 L26 9.5 L14 9.5 Z" className="fill-ink" transform={`rotate(${from + 180} 20 20)`} />
      ) : null}
      <circle cx="20" cy="20" r="13" className="fill-ink" />
      <text x="20" y="24.6" textAnchor="middle" fontSize="13" fontWeight="700" className={`fc-wind-${windSpeedTier(cell.windMph)}`}>
        {Math.round(cell.windMph)}
      </text>
    </svg>
  );
}

type Day = { key: string; weekday: string; dayOfMonth: string; span: number };

function daysOf(columns: ForecastMatrixColumn[]): Day[] {
  const days: Day[] = [];
  for (const col of columns) {
    const last = days[days.length - 1];
    if (last?.key === col.dayKey) last.span += 1;
    else days.push({ key: col.dayKey, weekday: col.weekday, dayOfMonth: col.dayOfMonth, span: 1 });
  }
  return days;
}

type Row = {
  label: string;
  title?: string;
  /** Kept under More. */
  detail?: boolean;
  render: (cell: ForecastMatrixCell, index: number) => ReactNode;
  cellClass?: (cell: ForecastMatrixCell) => string;
  cellStyle?: (cell: ForecastMatrixCell) => CSSProperties | undefined;
};

function heatRow(label: string, field: 'maxF' | 'minF' | 'feelsF', title: string): Row {
  return {
    label,
    title,
    render: (cell) => (cell[field] == null ? '—' : Math.round(cell[field])),
    cellClass: (cell) => {
      const band = heatBand(cell[field]);
      return band ? `fc-heat fc-heat-${band}` : '';
    },
  };
}

/** Amount with a bar behind it; the bar is full at `fullAt` inches. */
function amountRow(label: string, field: 'snowIn' | 'waterIn', fullAt: number, title: string): Row {
  const kind = field === 'snowIn' ? 'fc-bar-snow' : 'fc-bar-water';
  const fromModel = (cell: ForecastMatrixCell) => (field === 'snowIn' ? cell.snowFromModel : cell.waterFromModel);
  const hit = (cell: ForecastMatrixCell) => (cell[field] ?? 0) > 0;
  return {
    label,
    title,
    render: (cell) => fmtInches(cell[field]),
    cellClass: (cell) => `${hit(cell) ? `fc-bar ${kind}` : 'text-ink-3'} ${fromModel(cell) ? 'fc-model' : ''}`,
    cellStyle: (cell) =>
      hit(cell)
        ? ({ '--fc-fill': `${Math.min(100, Math.max(12, ((cell[field] ?? 0) / fullAt) * 100))}%` } as CSSProperties)
        : undefined,
  };
}

/** The forecaster's own words for the next three NWS periods. */
function ForecastWords({ baseline }: { baseline: BaselineForecast }) {
  const periods = (baseline.forecastPeriods ?? []).filter((p) => p.detailedForecast).slice(0, 3);
  if (periods.length === 0) return null;
  return (
    <div className="grid gap-x-4 gap-y-1.5 px-1 pb-1 text-caption leading-snug sm:grid-cols-3">
      {periods.map((p) => (
        <p key={p.startTime}>
          <b>{p.name}:</b> <span className="text-ink-2">{p.detailedForecast}</span>
        </p>
      ))}
    </div>
  );
}

export function ForecastMatrix({
  baseline,
  sky,
  mtnOverlay,
  modelAmounts,
}: {
  baseline: BaselineForecast;
  sky?: PlaceSkyData | null;
  mtnOverlay?: MtnMatrixOverlay | null;
  /** Snow and water amounts for the days past the NWS amounts. */
  modelAmounts?: ModelAmounts | null;
}) {
  const hourly = useMemo(() => baseline.hourlyForecast ?? [], [baseline.hourlyForecast]);
  const spans = baseline.forecastSpans;
  const [nowMs] = useState(() => Date.now());
  const [showDetails, setShowDetails] = useState(false);
  const [canScroll, setCanScroll] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const tableId = useId();
  const columns = useMemo(() => buildForecastColumns(hourly, nowMs), [hourly, nowMs]);
  const cells = useMemo(() => buildMatrixCells(columns, hourly, spans, nowMs, modelAmounts), [columns, spans, hourly, nowMs, modelAmounts]);
  const mtnDetails = useMemo(() => alignMtnOverlayToColumns(columns, mtnOverlay), [columns, mtnOverlay]);
  const days = daysOf(columns);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => setCanScroll(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);

  if (columns.length === 0) {
    return <p className="text-sm text-ink-2">Hourly forecast not available.</p>;
  }

  const dayStart = (index: number) => (index > 0 && columns[index].dayKey !== columns[index - 1].dayKey ? 'fc-day-start' : '');

  const rows: Row[] = [];
  if (matrixRowHas(cells, 'windMph')) rows.push({ label: 'Wind mph', render: (cell) => <WindBadge cell={cell} /> });
  if (matrixRowHas(cells, 'gustMph')) {
    rows.push({ label: 'Gusts mph', render: (cell) => (cell.gustMph == null ? '—' : Math.round(cell.gustMph)) });
  }
  if (matrixRowHas(cells, 'snowIn')) rows.push(amountRow('Snow in', 'snowIn', 12, 'New snow, inches'));
  if (matrixRowHas(cells, 'waterIn')) rows.push(amountRow('Water in', 'waterIn', 1.5, 'Rain plus melted snow, inches'));
  if (matrixRowHas(cells, 'precipPct')) {
    rows.push({ label: 'Precip %', render: (cell) => (cell.precipPct == null ? '—' : Math.round(cell.precipPct)) });
  }
  rows.push(heatRow('Max °F', 'maxF', 'Highest hourly temperature'));
  rows.push(heatRow('Min °F', 'minF', 'Lowest hourly temperature'));
  if (matrixRowHas(cells, 'feelsF')) rows.push(heatRow('Feels °F', 'feelsF', 'Coldest hourly feels-like'));
  if (matrixRowHas(cells, 'skyCover')) {
    rows.push({ label: 'Cloud %', detail: true, render: (cell) => (cell.skyCover == null ? '—' : Math.round(cell.skyCover)) });
  }
  if (matrixRowHas(cells, 'ceilingFt')) {
    rows.push({
      label: 'Cloud base ft',
      title: 'Lowest NWS cloud ceiling, feet above the ground',
      detail: true,
      render: (cell) => (cell.ceilingFt == null ? '—' : gridNumber(cell.ceilingFt)),
    });
  }
  if (mtnDetails.some((d) => d.sky)) {
    rows.push({ label: 'In clouds', detail: true, render: (_cell, i) => fmtMtnInClouds(mtnDetails[i]?.sky) });
  }
  if (mtnDetails.some((d) => d.windDirDeg !== null)) {
    rows.push({ label: 'Bearing', detail: true, render: (_cell, i) => windDirFromDegrees(mtnDetails[i]?.windDirDeg ?? null) ?? '—' });
  }
  if (mtnDetails.some((d) => mtnLightningShowsRisk(d.lightning))) {
    rows.push({ label: 'Lightning', detail: true, render: (_cell, i) => fmtMtnLightningRisk(mtnDetails[i]?.lightning ?? null) });
  }

  const suns = days.map((d) => sunEventsForDay(sky, d.key));
  const moons = days.map((d) => moonEventsForDay(sky, d.key));
  const showSunRow = suns.some((s) => s.sunrise || s.sunset);
  const showMoonRow = moons.some((m) => m.moonrise || m.moonset || m.phase);
  const iceBlocks = mtnOverlay?.iceBlocks ?? [];
  const hasDetails = showSunRow || showMoonRow || iceBlocks.length > 0 || rows.some((row) => row.detail);
  const detailClass = showDetails ? '' : 'hidden';
  const showsModel = cells.some((cell) => cell.snowFromModel || cell.waterFromModel);
  const showsDash = cells.some((cell) => cell.snowIn == null || cell.waterIn == null);
  const elevationFt = baseline.gridExtras?.elevationFt;

  return (
    <>
      <ForecastWords baseline={baseline} />
      <div className="relative">
        <div ref={scroller} className="fx-matrix-scroll" role="region" aria-label="Scrollable forecast" tabIndex={0}>
          <table id={tableId} className="fc-table" aria-label="Forecast by day: morning, afternoon and night">
            <thead>
              <tr>
                <td className="fc-label" />
                {days.map((d, i) => (
                  <th key={d.key} scope="colgroup" colSpan={d.span} className={`fc-day ${i > 0 ? 'fc-day-start' : ''}`}>
                    {d.span === 1 ? d.weekday.slice(0, 3) : d.weekday}
                    <span className="block text-base leading-none">{d.dayOfMonth}</span>
                  </th>
                ))}
              </tr>
              <tr>
                <td className="fc-label" />
                {columns.map((col, i) => (
                  <th key={col.key} scope="col" className={`fc-part ${dayStart(i)}`}>
                    {PART_LABEL[col.part]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="fc-label">
                  Weather
                </th>
                {cells.map((cell, i) => (
                  <td key={columns[i].key} className={`fc-weather ${dayStart(i)}`}>
                    <ForecastWeatherPicture text={cell.shortForecast} night={columns[i].part === 'night'} />
                    <span className="block px-0.5 py-1 text-tag leading-tight">{cell.conditionLabel}</span>
                  </td>
                ))}
              </tr>
              {rows.map((row) => (
                <tr key={row.label} className={row.detail ? detailClass : ''}>
                  <th scope="row" className="fc-label" title={row.title}>
                    {row.label}
                  </th>
                  {cells.map((cell, i) => (
                    <td key={columns[i].key} className={`${row.cellClass?.(cell) ?? ''} ${dayStart(i)}`} style={row.cellStyle?.(cell)}>
                      {row.render(cell, i)}
                    </td>
                  ))}
                </tr>
              ))}
              {showSunRow ? (
                <tr className={detailClass}>
                  <th scope="row" className="fc-label">
                    Sun
                  </th>
                  {days.map((d, i) => (
                    <td key={d.key} colSpan={d.span} className={`text-tag ${i > 0 ? 'fc-day-start' : ''}`}>
                      {suns[i].sunrise ? <span className="mr-2 inline-block">↑ {suns[i].sunrise}</span> : null}
                      {suns[i].sunset ? <span className="inline-block">↓ {suns[i].sunset}</span> : null}
                      {!suns[i].sunrise && !suns[i].sunset ? '—' : null}
                    </td>
                  ))}
                </tr>
              ) : null}
              {showMoonRow ? (
                <tr className={detailClass}>
                  <th scope="row" className="fc-label">
                    Moon
                  </th>
                  {days.map((d, i) => (
                    <td key={d.key} colSpan={d.span} className={`text-tag ${i > 0 ? 'fc-day-start' : ''}`}>
                      {moons[i].moonrise ? <span className="mr-2 inline-block">↑ {moons[i].moonrise}</span> : null}
                      {moons[i].moonset ? <span className="inline-block">↓ {moons[i].moonset}</span> : null}
                      {moons[i].phase ? <span className="block text-ink-2">{moons[i].phase}</span> : null}
                      {!moons[i].moonrise && !moons[i].moonset && !moons[i].phase ? '—' : null}
                    </td>
                  ))}
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        {canScroll ? (
          <button
            type="button"
            className="fc-next"
            aria-label="Later days"
            onClick={() => scroller.current?.scrollBy({ left: scroller.current.clientWidth * 0.7, behavior: 'smooth' })}
          >
            ›
          </button>
        ) : null}
      </div>
      {hasDetails ? (
        <div className="text-center">
          <button
            type="button"
            className="fx-matrix-toggle-btn"
            aria-expanded={showDetails}
            aria-controls={tableId}
            onClick={() => setShowDetails((open) => !open)}
          >
            {showDetails ? 'Less' : 'More'} <span aria-hidden="true">{showDetails ? '▴' : '▾'}</span>
          </button>
        </div>
      ) : null}
      {showDetails && iceBlocks.length > 0 ? (
        <p className="text-tag text-ink-2">
          <span className="font-bold text-ink">Ice (6-hr): </span>
          {iceBlocks.map((b, i) => (
            <span key={b.label}>
              {i > 0 ? ' · ' : ''}
              {b.label}: <span className="tabular-nums">{b.iceText}</span>
            </span>
          ))}
        </p>
      ) : null}
      <p className="px-1 text-tag text-ink-2">
        {elevationFt ? `Forecast for the NWS grid square at ${elevationFt.toLocaleString('en-US')} ft. ` : null}
        Water is rain plus melted snow.
        {showsModel && modelAmounts ? (
          <>
            {' '}
            <span className="fc-model">Italic amounts</span> are from the National Blend computer model ({modelRunLabel(modelAmounts.runAt)} run), because the NWS
            forecast has no amounts that far out. They are less certain.
          </>
        ) : null}
        {showsDash ? ' A dash means there is no amount that far out.' : null}
      </p>
    </>
  );
}
