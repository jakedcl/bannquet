'use client';

import { useState } from 'react';
import { ConditionIcon } from '@/components/icons/ConditionIcon';
import { ReadingGrid, ReadingTile } from '@/components/mountain-weather/kit';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { ForecastSnippet } from '@/types/weather';

function gridExtrasForPeriod(
  baseline: BaselineForecast,
  period: ForecastSnippet,
): { label: string; value: string }[] {
  const tiles: { label: string; value: string }[] = [];
  const data = baseline;
  if (period.temperature != null) {
    /* period narrative only; grid “now” fields shown when expanded if same hour */
  }
  const hourly = data.hourlyForecast?.find((h) => h.startTime === period.startTime);
  if (hourly) {
    if (hourly.precipChance != null) tiles.push({ label: 'Precip', value: `${hourly.precipChance}%` });
  }
  const g = data.gridExtras;
  if (g) {
    const pick = (title: string, samples: { label: string; value: number | null }[]) => {
      const match = samples.find((s) => period.startTime && s.label && period.name && s.label.includes(period.name.slice(0, 3)));
      if (match?.value != null) tiles.push({ label: title, value: String(Math.round(match.value)) });
    };
    if (data.windChill != null && period.isDaytime === false)
      tiles.push({ label: 'Wind chill', value: `${Math.round(data.windChill)}°` });
    if (data.relativeHumidity != null) tiles.push({ label: 'Humidity', value: `${Math.round(data.relativeHumidity)}%` });
    if (data.skyCover != null) tiles.push({ label: 'Sky', value: `${Math.round(data.skyCover)}%` });
    void pick;
    const snow = g.snowfallAmount[0];
    if (snow?.value != null) tiles.push({ label: 'Snow', value: `${snow.value} in` });
    const ice = g.iceAccumulation[0];
    if (ice?.value != null) tiles.push({ label: 'Ice', value: `${ice.value} in` });
  }
  return tiles;
}

/** Day rows with tap-to-expand forecast text and grid detail tiles. */
export function ForecastSevenDayRows({
  daily,
  periods,
  baseline,
}: {
  daily: NonNullable<BaselineForecast['dailyForecast']>;
  periods: ForecastSnippet[];
  baseline: BaselineForecast;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ul className="divide-y divide-hairline">
      {daily.map((d) => {
        const narrative = periods.find((p) => p.name === d.name || p.startTime === d.startTime);
        const key = d.startTime;
        const expanded = open === key;
        const extras = narrative ? gridExtrasForPeriod(baseline, narrative) : [];
        const wind =
          narrative && [narrative.windDirection, narrative.windSpeed].filter(Boolean).join(' ')
            ? [narrative.windDirection, narrative.windSpeed].filter(Boolean).join(' ')
            : null;
        return (
          <li key={key}>
            <button
              type="button"
              className="flex w-full items-center gap-3 py-3 text-left"
              onClick={() => setOpen(expanded ? null : key)}
              aria-expanded={expanded}
            >
              <span className="min-w-[4.5rem] font-heading text-meta font-bold uppercase">{d.name}</span>
              <ConditionIcon text={d.shortForecast} isDaytime={d.isDaytime} className="h-7 w-7 shrink-0 text-brand" />
              <span className="min-w-0 flex-1 truncate text-sm font-bold">{d.shortForecast ?? '—'}</span>
              <span className="shrink-0 tabular-nums text-stat font-bold">
                {d.isDaytime === false ? `${d.temperature}°` : `${d.temperature}°${d.secondaryTemp != null ? ` / ${d.secondaryTemp}°` : ''}`}
              </span>
            </button>
            {expanded ? (
              <div className="pb-3 pl-1">
                {wind ? <p className="text-caption text-ink-2">Wind {wind}</p> : null}
                {narrative?.detailedForecast ? (
                  <p className="mt-2 whitespace-pre-wrap text-meta text-ink-2">{narrative.detailedForecast}</p>
                ) : narrative?.shortForecast ? (
                  <p className="mt-2 text-meta text-ink-2">{narrative.shortForecast}</p>
                ) : null}
                {extras.length ? (
                  <div className="mt-3">
                    <ReadingGrid>
                      {extras.map((t) => (
                        <ReadingTile key={t.label} label={t.label} value={t.value} />
                      ))}
                    </ReadingGrid>
                  </div>
                ) : null}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}