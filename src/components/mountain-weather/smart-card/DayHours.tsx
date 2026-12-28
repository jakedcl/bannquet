'use client';

import { useMemo, type ReactNode } from 'react';
import { freshnessOf } from '@/components/mountain-weather/kit';
import { WindBadge } from '@/components/mountain-weather/smart-card/WindBadge';
import { ForecastWeatherPicture } from '@/components/mountain-weather/smart-card/ForecastWeatherPicture';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { heatBand } from '@/lib/mountain-weather/forecast-matrix';
import { buildForecastHours, type ForecastHour } from '@/lib/mountain-weather/hour-by-hour';
import { fmtMtnInClouds, fmtMtnLightningRisk, mtnLightningShowsRisk } from '@/lib/mountain-weather/mtn-display';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';

const OFFICE_CITY: Record<string, string> = { BTV: 'Burlington', ALY: 'Albany' };

type HourRow = { label: string; title?: string; render: (hour: ForecastHour) => ReactNode; heat?: 'tempF' | 'feelsF' };

const whole = (v: number | null, unit = '') => (v == null ? '—' : `${Math.round(v)}${unit}`);

/** One day of the forecast chart, an hour per column. */
export function DayHours({
  dayKey,
  baseline,
  mtnOverlay,
  nowMs,
}: {
  dayKey: string;
  baseline: BaselineForecast;
  mtnOverlay?: MtnMatrixOverlay | null;
  nowMs: number;
}) {
  const hours = useMemo(
    () => buildForecastHours(baseline.hourlyForecast ?? [], baseline.forecastSpans, mtnOverlay, nowMs).filter((h) => h.dayKey === dayKey),
    [baseline, mtnOverlay, nowMs, dayKey],
  );
  if (hours.length === 0) return null;

  const has = (field: keyof ForecastHour) => hours.some((h) => h[field] != null);
  const rows: HourRow[] = [{ label: 'Temp °F', heat: 'tempF', render: (h) => whole(h.tempF) }];
  if (has('feelsF')) rows.push({ label: 'Feels °F', heat: 'feelsF', render: (h) => whole(h.feelsF) });
  if (has('windMph')) rows.push({ label: 'Wind mph', render: (h) => <WindBadge cell={h} /> });
  if (has('gustMph')) rows.push({ label: 'Gusts mph', render: (h) => whole(h.gustMph) });
  if (has('precipPct')) rows.push({ label: 'Precip', title: 'Chance of rain or snow', render: (h) => whole(h.precipPct, '%') });
  if (has('sky')) rows.push({ label: 'In clouds', title: 'Whether the summit is in the clouds', render: (h) => fmtMtnInClouds(h.sky) });
  if (hours.some((h) => mtnLightningShowsRisk(h.lightning))) {
    rows.push({ label: 'Lightning', render: (h) => (mtnLightningShowsRisk(h.lightning) ? fmtMtnLightningRisk(h.lightning) : '—') });
  }

  const day = new Date(`${dayKey}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' });
  const at = (ft: number | null | undefined) => (ft ? ` at ${ft.toLocaleString('en-US')} ft` : '');
  const ago = freshnessOf(mtnOverlay?.issuedAt ?? null).ago;
  const summitCredit = `NWS ${OFFICE_CITY[mtnOverlay?.office ?? ''] ?? ''} mountain forecast${at(mtnOverlay?.elevationFt)}${ago ? `, updated ${ago}` : ''}`;
  const gridCredit = `NWS grid forecast${at(baseline.gridExtras?.elevationFt)}`;
  // The line marks where the summit forecast ends and the grid begins.
  const gridStart = hours.findIndex((h, i) => i > 0 && h.from === 'grid' && hours[i - 1].from === 'summit');
  const credit =
    gridStart > 0 ? `${summitCredit}. From ${hours[gridStart].label}: ${gridCredit}` : hours[0].from === 'summit' ? summitCredit : gridCredit;
  const startsHere = (i: number) => (i === gridStart ? 'fc-day-start' : '');

  return (
    <section id="hourly" className="scroll-mt-20">
      <div className="flex flex-wrap items-baseline gap-x-2 px-1 pb-1">
        <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{day} by hour</h3>
        <span className="text-tag text-ink-3">{credit}</span>
      </div>
      <div className="fx-matrix-scroll relative" role="region" aria-label="Scrollable hourly forecast" tabIndex={0}>
        <table className="fc-table" aria-label="Forecast by hour">
          <thead>
            <tr>
              <td className="fc-label" />
              {hours.map((h, i) => (
                <th key={h.timeMs} scope="col" className={`fc-part ${startsHere(i)}`}>
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {has('shortForecast') ? (
              <tr>
                <th scope="row" className="fc-label">
                  Weather
                </th>
                {hours.map((h, i) => (
                  <td key={h.timeMs} className={`fc-weather ${startsHere(i)}`} title={h.shortForecast ?? undefined}>
                    <ForecastWeatherPicture text={h.shortForecast} night={h.night} />
                    <span className="sr-only">{h.shortForecast}</span>
                  </td>
                ))}
              </tr>
            ) : null}
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="fc-label" title={row.title}>
                  {row.label}
                </th>
                {hours.map((h, i) => {
                  const band = row.heat ? heatBand(h[row.heat]) : null;
                  return (
                    <td key={h.timeMs} className={`${band ? `fc-heat fc-heat-${band}` : ''} ${startsHere(i)}`}>
                      {row.render(h)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
