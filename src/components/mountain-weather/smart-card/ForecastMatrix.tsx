'use client';

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ForecastWeatherPicture } from '@/components/mountain-weather/smart-card/ForecastWeatherPicture';
import { freshnessOf } from '@/components/mountain-weather/kit';
import { WindBadge } from '@/components/mountain-weather/smart-card/WindBadge';
import { conditionIcon } from '@/lib/icons/weather-condition';
import { gridNumber } from '@/lib/mountain-weather/grid-display-units';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import {
  buildForecastColumns,
  buildMatrixCells,
  heatBand,
  matrixRowHas,
  moonEventsForDay,
  sunEventsForDay,
  type ForecastMatrixCell,
  type ForecastMatrixColumn,
} from '@/lib/mountain-weather/forecast-matrix';
import { buildForecastHours, buildHourColumns, hourlyDays, type HourAmountSpan } from '@/lib/mountain-weather/hour-by-hour';
import type { ModelAmounts } from '@/types/weather';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import { alignMtnOverlayToColumns, type MtnMatrixColumnDetail, type MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import { fmtMtnInClouds, fmtMtnLightningRisk, mtnLightningShowsRisk } from '@/lib/mountain-weather/mtn-display';
import { windDirFromDegrees } from '@/lib/mountain-weather/parse/mtn-sky';

const OFFICE_CITY: Record<string, string> = { BTV: 'Burlington', ALY: 'Albany' };

const PART_LABEL = { am: 'AM', pm: 'PM', night: 'Night' } as const;

/** "0" is a forecast of none, a dash means there is no amount for that time. Under an inch reads ".08", not "0.08". */
function fmtInches(v: number | null): string {
  if (v == null) return '—';
  if (v <= 0) return '0';
  const text = v < 0.1 ? v.toFixed(2) : String(Math.round(v * 10) / 10);
  return text.replace(/^0(?=\.)/, '');
}

function modelRunLabel(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric' });
}

/** A column on screen: a part of the day, or one hour of the open day. */
type ChartColumn = Pick<ForecastMatrixColumn, 'key' | 'dayKey' | 'weekday' | 'dayOfMonth'> & {
  label: string;
  night: boolean;
  cell: ForecastMatrixCell;
  bearing: string | null;
  clouds: MtnMatrixColumnDetail['sky'];
  lightning: MtnMatrixColumnDetail['lightning'];
  snow?: HourAmountSpan;
  water?: HourAmountSpan;
};

type Day = { key: string; weekday: string; dayOfMonth: string; span: number };

function daysOf(columns: Pick<ForecastMatrixColumn, 'dayKey' | 'weekday' | 'dayOfMonth'>[]): Day[] {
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
  render: (cell: ForecastMatrixCell, column: ChartColumn) => ReactNode;
  /** Which amount this row shows, for hour columns where one amount covers several hours. */
  amount?: 'snow' | 'water';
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
    amount: field === 'snowIn' ? 'snow' : 'water',
    render: (cell) => fmtInches(cell[field]),
    cellClass: (cell) => `${hit(cell) ? `fc-bar ${kind}` : 'text-ink-3'} ${fromModel(cell) ? 'fc-model' : ''}`,
    cellStyle: (cell) =>
      hit(cell)
        ? ({ '--fc-fill': `${Math.min(100, Math.max(12, ((cell[field] ?? 0) / fullAt) * 100))}%` } as CSSProperties)
        : undefined,
  };
}

/** Two arrows pointing apart to open a day, together to close it. */
function OpenIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 12 12" className="inline-block h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
      <path d={open ? 'M7 5l4-4M7 2v3h3M5 7l-4 4M5 10V7H2' : 'M7 5l4-4M8 1h3v3M5 7l-4 4M4 11H1V8'} />
    </svg>
  );
}

/** Day and date over its columns, with the open or close arrows when the day can be opened. */
function DayName({ day, open }: { day: Day; open?: boolean }) {
  return (
    <span className={`fc-day-name ${day.span === 1 ? 'fc-day-narrow' : ''}`}>
      {day.weekday.slice(0, 3)}
      {day.span === 1 ? null : <span className="fc-day-rest">{day.weekday.slice(3)}</span>}
      <span className="fc-day-num">
        {day.dayOfMonth} {open === undefined ? null : <OpenIcon open={open} />}
      </span>
    </span>
  );
}

export function ForecastMatrix({
  baseline,
  sky,
  mtnOverlay,
  modelAmounts,
  extras,
  sources,
  moreLinks,
}: {
  baseline: BaselineForecast;
  sky?: PlaceSkyData | null;
  mtnOverlay?: MtnMatrixOverlay | null;
  /** Snow and water amounts for the days past the NWS amounts. */
  modelAmounts?: ModelAmounts | null;
  /** More forecasts for this mountain, kept under More. */
  extras?: ReactNode;
  sources?: ReactNode;
  /** Related links, last thing under More. */
  moreLinks?: ReactNode;
}) {
  const hourly = useMemo(() => baseline.hourlyForecast ?? [], [baseline.hourlyForecast]);
  const spans = baseline.forecastSpans;
  const [nowMs] = useState(() => Date.now());
  const columns = useMemo(() => buildForecastColumns(hourly, nowMs), [hourly, nowMs]);
  const [showDetails, setShowDetails] = useState(false);
  // One day at a time shows its hours in place of AM / PM / Night; null shows the whole week. Later days have no
  // hours: on phones, opening one widens the columns so the forecast words fit.
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const scroller = useRef<HTMLDivElement>(null);
  const tableId = useId();
  const cells = useMemo(() => buildMatrixCells(columns, hourly, spans, nowMs, modelAmounts), [columns, spans, hourly, nowMs, modelAmounts]);
  const mtnDetails = useMemo(() => alignMtnOverlayToColumns(columns, mtnOverlay), [columns, mtnOverlay]);
  const hours = useMemo(() => buildForecastHours(hourly, spans, mtnOverlay, nowMs), [hourly, spans, mtnOverlay, nowMs]);
  const withHours = useMemo(() => hourlyDays(hours, spans), [hours, spans]);
  const openHours = useMemo(
    () => buildHourColumns(openDay && withHours.has(openDay) ? hours.filter((h) => h.dayKey === openDay) : [], spans, modelAmounts),
    [hours, openDay, withHours, spans, modelAmounts],
  );
  const view = columns.flatMap((col, i): ChartColumn[] => {
    const { key, dayKey, weekday, dayOfMonth } = col;
    if (dayKey !== openDay || openHours.length === 0) {
      const detail = mtnDetails[i];
      return [
        {
          key,
          dayKey,
          weekday,
          dayOfMonth,
          label: PART_LABEL[col.part],
          night: col.part === 'night',
          cell: cells[i],
          bearing: windDirFromDegrees(detail?.windDirDeg ?? null),
          clouds: detail?.sky ?? null,
          lightning: detail?.lightning ?? null,
        },
      ];
    }
    if (columns[i - 1]?.dayKey === openDay) return [];
    return openHours.map(({ hour, cell, snow, water }) => ({
      key: String(hour.timeMs),
      dayKey,
      weekday,
      dayOfMonth,
      label: hour.label,
      night: hour.night,
      cell,
      bearing: hour.from === 'summit' ? hour.windDir : null,
      clouds: hour.sky,
      lightning: hour.lightning,
      snow,
      water,
    }));
  });
  const days = daysOf(view);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => {
      const before = el.scrollLeft > 4;
      const after = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
      setMore((was) => (was.before === before && was.after === after ? was : { before, after }));
    };
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', update);
    };
  }, []);

  // Bring the opened day next to the row labels.
  useEffect(() => {
    const el = scroller.current;
    const head = openDay ? el?.querySelector<HTMLElement>(`[data-day="${openDay}"]`) : null;
    if (el && head) el.scrollTo({ left: head.offsetLeft - (el.querySelector<HTMLElement>('.fc-label')?.offsetWidth ?? 0) });
  }, [openDay]);

  /** Turn to the next or previous set of whole days; inside a long open day, move most of a screen. */
  function turnPage(step: 1 | -1) {
    const el = scroller.current;
    if (!el) return;
    const room = el.clientWidth - (el.querySelector<HTMLElement>('.fc-label')?.offsetWidth ?? 0);
    const starts = [...el.querySelectorAll<HTMLElement>('.fc-day')].map((day) => {
      const left = day.offsetLeft - (el.clientWidth - room);
      return { left, right: left + day.offsetWidth };
    });
    const target =
      step === 1
        ? starts.find((day) => day.right > el.scrollLeft + room + 4)
        : starts.find((day) => day.left >= el.scrollLeft - room - 4);
    const moves = target && (step === 1 ? target.left > el.scrollLeft + 4 : target.left < el.scrollLeft - 4);
    el.scrollTo({ left: moves ? target.left : el.scrollLeft + step * room * 0.7, behavior: 'smooth' });
  }

  if (columns.length === 0) {
    return (
      <>
        <p className="text-sm text-ink-2">Hourly forecast not available.</p>
        {sources}
      </>
    );
  }

  const dayStart = (index: number) => (index > 0 && view[index].dayKey !== view[index - 1].dayKey ? 'fc-day-start' : '');

  const rows: Row[] = [];
  if (matrixRowHas(cells, 'windMph')) rows.push({ label: 'Wind mph', render: (cell) => <WindBadge cell={cell} /> });
  if (matrixRowHas(cells, 'gustMph')) {
    rows.push({ label: 'Gusts mph', render: (cell) => (cell.gustMph == null ? '—' : Math.round(cell.gustMph)) });
  }
  if (matrixRowHas(cells, 'snowIn')) rows.push(amountRow('Snow in', 'snowIn', 12, 'New snow, inches'));
  if (matrixRowHas(cells, 'waterIn')) rows.push(amountRow('Water in', 'waterIn', 1.5, 'Rain plus melted snow, inches'));
  if (matrixRowHas(cells, 'precipPct')) {
    rows.push({
      label: 'Precip',
      title: 'Chance of rain or snow',
      render: (cell) =>
        cell.precipPct == null ? (
          '—'
        ) : (
          <>
            {Math.round(cell.precipPct)}
            <span className="fc-pct">%</span>
          </>
        ),
    });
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
    rows.push({ label: 'In clouds', detail: true, render: (_cell, col) => fmtMtnInClouds(col.clouds) });
  }
  if (mtnDetails.some((d) => d.windDirDeg !== null)) {
    rows.push({ label: 'Bearing', detail: true, render: (_cell, col) => col.bearing ?? '—' });
  }
  if (mtnDetails.some((d) => mtnLightningShowsRisk(d.lightning))) {
    rows.push({ label: 'Lightning', detail: true, render: (_cell, col) => fmtMtnLightningRisk(col.lightning) });
  }

  const suns = days.map((d) => sunEventsForDay(sky, d.key));
  const moons = days.map((d) => moonEventsForDay(sky, d.key));
  const showSunRow = suns.some((s) => s.sunrise || s.sunset);
  const showMoonRow = moons.some((m) => m.moonrise || m.moonset || m.phase);
  const iceBlocks = mtnOverlay?.iceBlocks ?? [];
  const hasDetails = Boolean(extras) || Boolean(sources) || Boolean(moreLinks) || showSunRow || showMoonRow || iceBlocks.length > 0 || rows.some((row) => row.detail);
  const detailClass = showDetails ? '' : 'hidden';
  const showsModel = cells.some((cell) => cell.snowFromModel || cell.waterFromModel);
  const showsDash = cells.some((cell) => cell.snowIn == null || cell.waterIn == null);
  const elevationFt = baseline.gridExtras?.elevationFt;
  const summitHours = openHours.filter(({ hour }) => hour.from === 'summit');
  const gridAfter = summitHours.length > 0 ? openHours.find(({ hour }) => hour.from === 'grid') : undefined;
  const summitAgo = freshnessOf(mtnOverlay?.issuedAt ?? null).ago;

  return (
    <>
      <div className="fc-scroll relative">
        <div ref={scroller} className="fx-matrix-scroll" role="region" aria-label="Scrollable forecast" tabIndex={0}>
          <table id={tableId} className={`fc-table ${openDay ? '' : 'fc-compact'}`} aria-label="Forecast by day: morning, afternoon and night">
            <thead>
              <tr>
                <td className="fc-label" />
                {days.map((d, i) => (
                  <th
                    key={d.key}
                    data-day={d.key}
                    scope="colgroup"
                    colSpan={d.span}
                    className={`fc-day ${i > 0 ? 'fc-day-start' : ''} ${openDay === d.key ? 'fc-day-open' : ''} ${withHours.has(d.key) ? '' : 'fc-day-later'}`}
                  >
                    <button
                      type="button"
                      className={`fc-day-btn ${withHours.has(d.key) ? '' : 'fc-day-btn-phone'}`}
                      aria-expanded={openDay === d.key}
                      aria-controls={tableId}
                      aria-label={`${d.weekday} ${d.dayOfMonth}, ${withHours.has(d.key) ? 'hour by hour' : 'with the forecast in words'}`}
                      onClick={() => setOpenDay((open) => (open === d.key ? null : d.key))}
                    >
                      <DayName day={d} open={openDay === d.key} />
                    </button>
                    {withHours.has(d.key) ? null : (
                      <span className="fc-day-plain">
                        <DayName day={d} />
                      </span>
                    )}
                  </th>
                ))}
              </tr>
              <tr>
                <td className="fc-label" />
                {view.map((col, i) => (
                  <th key={col.key} scope="col" className={`fc-part ${dayStart(i)}`}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row" className="fc-label">
                  Weather
                </th>
                {view.map(({ key, cell, night }, i) => (
                  <td key={key} className={`fc-weather ${dayStart(i)}`}>
                    <ForecastWeatherPicture text={cell.shortForecast} night={night} />
                    <span className={`fc-words ${conditionIcon(cell.shortForecast, !night) ? 'fc-words-pictured' : ''}`}>{cell.conditionLabel}</span>
                  </td>
                ))}
              </tr>
              {rows.map((row) => (
                <tr key={row.label} className={row.detail ? detailClass : ''}>
                  <th scope="row" className="fc-label" title={row.title}>
                    {row.label}
                  </th>
                  {view.map((col, i) => {
                    const at = row.amount ? col[row.amount] : undefined;
                    if (at?.span === 0) return null;
                    if (at?.elsewhere) {
                      return <td key={col.key} colSpan={at.span} className={dayStart(i)} title="Counted in the day next to this one" />;
                    }
                    return (
                      <td
                        key={col.key}
                        colSpan={at?.span}
                        className={`${row.cellClass?.(col.cell) ?? ''} ${dayStart(i)}`}
                        style={row.cellStyle?.(col.cell)}
                      >
                        {row.render(col.cell, col)}
                        {at?.since ? <span className="text-tag font-normal"> since {at.since.replace(' ', '\u00a0')}</span> : null}
                      </td>
                    );
                  })}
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
        {more.before || more.after ? (
          <>
            <button type="button" className="fc-page fc-prev" aria-label="Earlier days" disabled={!more.before} onClick={() => turnPage(-1)}>
              ‹
            </button>
            <button type="button" className="fc-page fc-next" aria-label="Later days" disabled={!more.after} onClick={() => turnPage(1)}>
              ›
            </button>
          </>
        ) : null}
      </div>
      {hasDetails ? (
        <button
          type="button"
          className="fx-matrix-toggle-btn"
          aria-expanded={showDetails}
          aria-controls={tableId}
          onClick={() => setShowDetails((open) => !open)}
        >
          {showDetails ? 'Less' : 'More'} <span aria-hidden="true">{showDetails ? '▴' : '▾'}</span>
        </button>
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
      {extras ? <div className={`-mx-2 sm:-mx-2.5 ${detailClass}`}>{extras}</div> : null}
      {showDetails || !hasDetails ? (
      <p className="px-1 text-tag text-ink-2">
        {elevationFt ? `Forecast for the NWS grid square at ${elevationFt.toLocaleString('en-US')} ft. ` : null}
        {summitHours.length > 0 && mtnOverlay ? (
          <>
            Hours{gridAfter ? ` before ${gridAfter.hour.label}` : ''} on {days.find((d) => d.key === openDay)?.weekday} use the NWS{' '}
            {OFFICE_CITY[mtnOverlay.office] ?? ''} mountain forecast
            {mtnOverlay.elevationFt ? ` at ${mtnOverlay.elevationFt.toLocaleString('en-US')} ft` : ''}
            {summitAgo ? ` (updated ${summitAgo})` : ''} for temperature, wind and precip chance.{' '}
          </>
        ) : null}
        {openHours.length > 0 ? 'NWS gives snow and water for up to 6 hours at a time, so one amount covers several hours. ' : null}
        {days.some((d) => !withHours.has(d.key)) ? 'Later days have no hours, because the forecast is too rough that far out. ' : null}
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
      ) : null}
      {showDetails ? sources : null}
      {moreLinks ? <div className={`px-1 ${detailClass}`}>{moreLinks}</div> : null}
    </>
  );
}
