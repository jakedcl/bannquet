import type { ReactNode } from 'react';
import { MapSpotLink } from '@/components/map/MapSpotLink';
import { Tag } from '@/components/hub/Button';
import { WindArrow, forecastFreshnessOf } from '@/components/mountain-weather/kit';
import { BaselineError } from '@/components/mountain-weather/BasicForecastSection';
import { ForecastMatrix } from '@/components/mountain-weather/smart-card/ForecastMatrix';
import { ForecastBriefing } from '@/components/mountain-weather/smart-card/ForecastBriefing';
import { forecastSummitExtras } from '@/components/mountain-weather/smart-card/ForecastSummitExtras';
import { buildForecastWords } from '@/lib/mountain-weather/forecast-words';
import { nwsForecastSourceTag } from '@/lib/mountain-weather/forecast-source-tag';
import { extractMtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import type { ModelAmounts } from '@/types/weather';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';
import { PlaceAlsoSeeRow } from '@/components/mountain-weather/PlaceAlsoSeeRow';
import { PlaceSectionSourceTags } from '@/components/mountain-weather/PlaceSectionSourceTags';
import type { PageSourceRow } from '@/lib/mountain-weather/page-sources';
import type { PlaceAlsoSeeLink } from '@/lib/mountain-weather/place-also-see';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;

function Header({
  place,
  baseline,
  children,
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  children?: ReactNode;
}) {
  const now = baseline.data;
  const temp = now?.temperature != null ? Math.round(now.temperature) : null;
  // NWS grid forecasts can sit for several hours between updates. Grey only after 12 h.
  const { level, ago } = forecastFreshnessOf(baseline.issuedAt);
  const dot =
    level === 'fresh' ? 'bg-ok' : level === 'aging' ? 'bg-yellow-deep' : level === 'stale' ? 'bg-stale' : 'bg-stale';
  const sourceTag = nwsForecastSourceTag(place.office, 'grid');
  const headline = now?.conditions[0] ?? '—';
  const todayLabel = now?.forecastPeriods?.[0]?.name?.includes('Today') ? now.forecastPeriods[0].name : 'Today';
  const updatedLine = ago ? `Updated ${ago}` : null;

  const windText = [now?.windDirection, now?.windSpeed].filter(Boolean).join(' ');
  const windWithGust =
    windText && now?.windGust != null
      ? `${windText} · G${Math.round(now.windGust)}`
      : windText || null;

  return (
    <header className="border-b border-hairline px-2.5 py-2 sm:px-3 sm:py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Tag kind="green" className="normal-case tracking-normal">
              Forecast
            </Tag>
            <Tag kind="outline" className="normal-case tracking-normal">
              <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
              {sourceTag}
            </Tag>
            {updatedLine ? <span className="text-caption text-ink-3">{updatedLine}</span> : null}
          </div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-heading text-tag font-bold uppercase tracking-wide text-ink-2">{todayLabel}</span>
            <span className="text-base font-bold leading-snug">{headline}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-meta leading-snug">
            <span className="text-2xl font-bold leading-none tabular-nums text-ink">{temp !== null ? `${temp}°F` : '—'}</span>
            {now?.feelsLike != null ? <span>Feels like {Math.round(now.feelsLike)}°F</span> : null}
            {windWithGust ? (
              <span className="inline-flex items-center gap-0.5">
                <WindArrow from={now?.windDirection} className="h-3 w-3 shrink-0" />
                {windWithGust}
              </span>
            ) : null}
            {now?.precipitation != null ? <span>Precip {Math.round(now.precipitation)}%</span> : null}
          </div>
        </div>
        <MapSpotLink
          map="weather"
          lat={place.lat}
          lng={place.lng}
          label={place.name}
          zoom={11}
          className="shrink-0 text-caption font-bold underline"
        />
      </div>
      {children}
    </header>
  );
}

/** Forecast header, forecaster briefing and matrix on the unified place page. */
export function ForecastDashboardCard({
  place,
  baseline,
  sky,
  bulletins,
  rec,
  allLocationsFiltered,
  mtnPoint,
  mansfieldPack,
  modelAmounts,
  sourceRows = [],
  alsoSee = [],
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  sky?: PlaceSkyData | null;
  bulletins?: OfficeBulletinBundle | null;
  rec?: RecList | null;
  allLocationsFiltered?: AllLocs | null;
  mtnPoint?: MtnPoint | null;
  mansfieldPack?: Mansfield | null;
  modelAmounts?: ModelAmounts | null;
  sourceRows?: PageSourceRow[];
  alsoSee?: PlaceAlsoSeeLink[];
}) {
  const data = baseline.data;
  const mtnOverlay = extractMtnMatrixOverlay(mtnPoint);
  const words = buildForecastWords({ place, baseline: data, mtnPoint, rec });

  return (
    <section id="forecast-dashboard" className="panel scroll-mt-20">
      <BaselineError result={baseline} office={place.office} />
      {!baseline.data && baseline.status === 'error' ? null : (
        <>
          <Header place={place} baseline={baseline}>
            <ForecastBriefing words={words} bulletins={bulletins} />
          </Header>
          <div className="space-y-2 px-2 py-2 sm:px-2.5 sm:py-2.5">
            {data ? (
              <ForecastMatrix
                baseline={data}
                sky={sky}
                mtnOverlay={mtnOverlay}
                modelAmounts={modelAmounts}
                extras={forecastSummitExtras(allLocationsFiltered, mansfieldPack)}
                moreLinks={alsoSee.length > 0 ? <PlaceAlsoSeeRow links={alsoSee} /> : null}
              />
            ) : (
              <p className="text-sm text-ink-2">Forecast not available.</p>
            )}
            {sourceRows.length > 0 ? (
              <PlaceSectionSourceTags rows={sourceRows} variant="matrix" />
            ) : null}
            {data ? null : <PlaceAlsoSeeRow links={alsoSee} />}
          </div>
        </>
      )}
    </section>
  );
}