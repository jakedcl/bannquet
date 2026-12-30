import Link from 'next/link';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { Tag } from '@/components/hub/Button';
import { WindArrow } from '@/components/mountain-weather/kit';
import { PlaceSunTimes } from '@/components/place/PlaceSunBar';
import { forecastFreshnessOf } from '@/components/mountain-weather/kit';
import { nwsForecastSourceTag } from '@/lib/mountain-weather/forecast-source-tag';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';

/** Compact forecast summary above the tab switcher on Now / Snow / Radar / More tabs. */
export function MountainPlaceForecastStrip({
  place,
  baseline,
  sky,
  sunMoreHref,
  forecastHref,
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  sky?: PlaceSkyData | null;
  sunMoreHref?: string | null;
  forecastHref: string;
}) {
  const now = baseline.data;
  const temp = now?.temperature != null ? Math.round(now.temperature) : null;
  // NWS grid forecasts can sit for several hours between updates. Grey only after 12 h.
  const { level, ago } = forecastFreshnessOf(baseline.issuedAt);
  const dot =
    level === 'fresh' ? 'bg-ok' : level === 'aging' ? 'bg-yellow-deep' : level === 'stale' ? 'bg-stale' : 'bg-stale';
  const sourceTag = nwsForecastSourceTag(place.office, 'grid');
  const headline = now?.conditions[0] ?? (temp !== null ? `${temp}°F` : 'Forecast');
  const forecastTabNote = (
    <Link href={forecastHref} className="shrink-0 text-caption font-bold underline">
      Full forecast ›
    </Link>
  );

  return (
    <section className="panel flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-heading text-sm font-bold uppercase tracking-wide text-ink-2">Forecast</p>
          <Tag kind="outline" className="normal-case tracking-normal">
            <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${dot}`} aria-hidden />
            {sourceTag}
          </Tag>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-stat font-bold tabular-nums">{temp !== null ? `${temp}°F` : '—'}</p>
          <p className="min-w-0 truncate text-sm font-bold">{headline}</p>
        </div>
        {now ? (
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-2">
            <span className="inline-flex items-center gap-1">
              <WindArrow from={now.windDirection} className="h-3.5 w-3.5" />
              {[now.windDirection, now.windSpeed].filter(Boolean).join(' ') || 'Wind —'}
              {now.windGust != null ? ` · gusts ${Math.round(now.windGust)} mph` : ''}
            </span>
            {now.precipitation != null ? <span>Precip {Math.round(now.precipitation)}%</span> : null}
            <PlaceSunTimes sky={sky} className="text-caption" />
            {ago ? <span className="text-ink-3">{ago}</span> : null}
          </p>
        ) : (
          <p className="mt-1 text-caption text-ink-2">NWS forecast did not load.</p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        {forecastTabNote}
        <MapSpotLink map="weather" lat={place.lat} lng={place.lng} label={place.name} zoom={11} className="text-caption font-bold underline" />
      </div>
    </section>
  );
}