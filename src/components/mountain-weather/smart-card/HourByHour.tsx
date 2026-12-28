'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { freshnessOf } from '@/components/mountain-weather/kit';
import { WindBadge } from '@/components/mountain-weather/smart-card/ForecastMatrix';
import { ForecastWeatherPicture } from '@/components/mountain-weather/smart-card/ForecastWeatherPicture';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import { heatBand } from '@/lib/mountain-weather/forecast-matrix';
import { buildForecastHours, type ForecastHour } from '@/lib/mountain-weather/hour-by-hour';
import { fmtMtnInClouds, fmtMtnLightningRisk, mtnLightningShowsRisk } from '@/lib/mountain-weather/mtn-display';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';

const OFFICE_CITY: Record<string, string> = { BTV: 'Burlington', ALY: 'Albany' };

type HourRow = { label: string; title?: string; render: (hour: ForecastHour) => ReactNode; heat?: 'tempF' | 'feelsF' };

const whole = (v: number | null, unit = '') => (v == null ? '—' : `${Math.round(v)}${unit}`);

/** The next day or two, one column an hour, under the AM / PM / Night chart. Always shown. */
export function HourByHour({ baseline, mtnOverlay }: { baseline: BaselineForecast; mtnOverlay?: MtnMatrixOverlay | null }) {
  const [nowMs] = useState(() => Date.now());
  const { source, hours } = useMemo(
    () => buildForecastHours(baseline.hourlyForecast ?? [], baseline.forecastSpans, mtnOverlay, nowMs),
    [baseline, mtnOverlay, nowMs],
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

  const days: { key: string; name: string; span: number }[] = [];
  for (const h of hours) {
    const last = days[days.length - 1];
    if (last?.key === h.dayKey) last.span += 1;
    else {
      const noon = new Date(`${h.dayKey}T12:00:00Z`);
      days.push({ key: h.dayKey, name: `${noon.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short' })} ${noon.getUTCDate()}`, span: 1 });
    }
  }
  const dayStart = (i: number) => (i > 0 && hours[i].dayKey !== hours[i - 1].dayKey ? 'fc-day-start' : '');
  const elevationFt = source === 'summit' ? mtnOverlay?.elevationFt : baseline.gridExtras?.elevationFt;
  const at = elevationFt ? ` at ${elevationFt.toLocaleString('en-US')} ft` : '';
  const ago = source === 'summit' ? freshnessOf(mtnOverlay?.issuedAt ?? null).ago : null;
  const credit =
    source === 'summit'
      ? `NWS ${OFFICE_CITY[mtnOverlay?.office ?? ''] ?? ''} mountain forecast${at}${ago ? ` · updated ${ago}` : ''}`
      : `NWS grid forecast${at}`;

  return (
    <section id="hourly" className="scroll-mt-20 border-t border-hairline pt-2">
      <div className="flex flex-wrap items-baseline gap-x-2 px-1 pb-1">
        <h3 className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">Hour by hour</h3>
        <span className="text-tag text-ink-3">{credit}</span>
      </div>
      <div className="fx-matrix-scroll relative" role="region" aria-label="Scrollable hourly forecast" tabIndex={0}>
        <table className="fc-table" aria-label="Forecast by hour">
          <thead>
            <tr>
              <td className="fc-label" />
              {days.map((d, i) => (
                <th key={d.key} scope="colgroup" colSpan={d.span} className={`fc-day fc-day-left ${i > 0 ? 'fc-day-start' : ''}`}>
                  <span className="fc-day-stick">{d.name}</span>
                </th>
              ))}
            </tr>
            <tr>
              <td className="fc-label" />
              {hours.map((h, i) => (
                <th key={h.timeMs} scope="col" className={`fc-part ${dayStart(i)}`}>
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
                  <td key={h.timeMs} className={`fc-weather ${dayStart(i)}`} title={h.shortForecast ?? undefined}>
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
                    <td key={h.timeMs} className={`${band ? `fc-heat fc-heat-${band}` : ''} ${dayStart(i)}`}>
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
