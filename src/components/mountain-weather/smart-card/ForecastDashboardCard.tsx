import type { ReactNode } from 'react';
import { MapSpotLink } from '@/components/map/MapSpotLink';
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
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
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

  const windText = [now?.windDirection, now?.windSpeed].filter(Boolean).join(' ') || null;

  return (
    <header className="place-summary min-w-0 px-4 pb-2 pt-3 lg:pr-0">
      <div className="place-readings flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="shrink-0 text-display-lg font-bold tabular-nums tracking-tighter text-ink">
              {temp !== null ? `${temp}°` : '—'}
              {temp !== null ? <span className="sr-only">F</span> : null}
            </span>
            <div className="min-w-0">
              <p className="text-caption text-ink-2">{todayLabel}</p>
              <p className="text-stat font-bold">{headline}</p>
              {now?.feelsLike != null ? (
                <p className="text-meta text-ink-2">Feels like {Math.round(now.feelsLike)}°F</p>
              ) : null}
            </div>
          </div>
          <dl className="flex flex-wrap gap-x-3 gap-y-2 min-[360px]:gap-x-6">
            {windText ? (
              <HeaderStat label="Wind">
                <WindArrow from={now?.windDirection} className="mr-1 h-3.5 w-3.5 shrink-0" />
                {windText}
              </HeaderStat>
            ) : null}
            {now?.windGust != null ? <HeaderStat label="Gusts">{Math.round(now.windGust)} mph</HeaderStat> : null}
            {now?.precipitation != null ? <HeaderStat label="Precip">{Math.round(now.precipitation)}%</HeaderStat> : null}
          </dl>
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
      <p className="mb-1 mt-3 flex flex-wrap items-center gap-x-1.5 text-caption text-ink-2">
        <span className={`inline-block h-2 w-2 rounded-full ${dot}`} aria-hidden />
        <span className="font-bold text-ink">Forecast</span>
        <span>{sourceTag}</span>
        {updatedLine ? <span className="whitespace-nowrap">{updatedLine}</span> : null}
      </p>
    </header>
  );
}

function HeaderStat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-2">{label}</dt>
      <dd className="flex items-center text-body font-bold min-[360px]:text-heading tabular-nums">{children}</dd>
    </div>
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
  const sources = sourceRows.length > 0 ? <PlaceSectionSourceTags rows={sourceRows} variant="matrix" /> : null;
  const mtnOverlay = extractMtnMatrixOverlay(mtnPoint);
  const words = buildForecastWords({ place, baseline: data, mtnPoint, rec });

  return (
    <>
      <BaselineError result={baseline} office={place.office} />
      {!baseline.data && baseline.status === 'error' ? null : (
        <>
          <Header place={place} baseline={baseline} />
          <div className="order-2 col-span-full min-w-0 border-b border-hairline px-4 pb-3 pt-1">
            <ForecastBriefing words={words} bulletins={bulletins} />
          </div>
          <div className="order-3 col-span-full min-w-0 space-y-2 px-2 py-2 sm:px-2.5 sm:py-2.5">
            {data ? (
              <ForecastMatrix
                baseline={data}
                sky={sky}
                mtnOverlay={mtnOverlay}
                modelAmounts={modelAmounts}
                extras={forecastSummitExtras(allLocationsFiltered, mansfieldPack)}
                sources={sources}
                moreLinks={alsoSee.length > 0 ? <PlaceAlsoSeeRow links={alsoSee} /> : null}
              />
            ) : (
              <>
                <p className="text-sm text-ink-2">Forecast not available.</p>
                {sources}
                <PlaceAlsoSeeRow links={alsoSee} />
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}