import { MapSpotLink } from '@/components/map/MapSpotLink';
import { Tag } from '@/components/hub/Button';
import { WindArrow, freshnessOf } from '@/components/mountain-weather/kit';
import { PlaceSunTimes } from '@/components/place/PlaceSunBar';
import { BaselineError } from '@/components/mountain-weather/BasicForecastSection';
import { ForecastDashboardViews } from '@/components/mountain-weather/smart-card/ForecastDashboardViews';
import { ForecastMatrix } from '@/components/mountain-weather/smart-card/ForecastMatrix';
import { ForecastKeyMessagesStrip } from '@/components/mountain-weather/smart-card/ForecastKeyMessagesStrip';
import { ForecastSummitSection } from '@/components/mountain-weather/smart-card/ForecastSummitSection';
import { nwsForecastSourceTag } from '@/lib/mountain-weather/forecast-source-tag';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;

function Header({
  place,
  baseline,
  sky,
  sunMoreHref,
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  sky?: PlaceSkyData | null;
  sunMoreHref?: string | null;
}) {
  const now = baseline.data;
  const temp = now?.temperature != null ? Math.round(now.temperature) : null;
  const { level, ago } = freshnessOf(baseline.issuedAt);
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
          <PlaceSunTimes sky={sky} moreHref={sunMoreHref} className="text-caption leading-tight" />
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
    </header>
  );
}

/** Unified forecast dashboard for the Forecast tab. */
export function ForecastDashboardCard({
  place,
  baseline,
  sky,
  sunMoreHref,
  rec,
  allLocations,
  mtnPoint,
  mansfieldPack,
  bulletins,
  allLocationsFiltered,
}: {
  place: MountainPlace;
  baseline: SourceResult<BaselineForecast>;
  sky?: PlaceSkyData | null;
  sunMoreHref?: string | null;
  rec: RecList | null | undefined;
  allLocations: AllLocs | null | undefined;
  mtnPoint: MtnPoint | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
  bulletins: OfficeBulletinBundle | null | undefined;
  allLocationsFiltered: AllLocs | null | undefined;
}) {
  const data = baseline.data;

  const matrix = data ? (
    <>
      <ForecastMatrix baseline={data} sky={sky} mode="6day" />
    </>
  ) : (
    <p className="text-sm text-ink-2">Forecast not available.</p>
  );

  const matrix48 = data ? <ForecastMatrix baseline={data} sky={sky} mode="48hr" /> : null;

  return (
    <section id="forecast-dashboard" className="panel scroll-mt-20">
      <BaselineError result={baseline} office={place.office} />
      {!baseline.data && baseline.status === 'error' ? null : (
        <>
          <Header place={place} baseline={baseline} sky={sky} sunMoreHref={sunMoreHref} />
          <ForecastKeyMessagesStrip bulletins={bulletins} />
          <ForecastDashboardViews sixDay={matrix} fortyEight={matrix48} />
          <ForecastSummitSection
            placeName={place.name}
            placeElevationFt={place.elevationFt}
            rec={rec}
            allLocationsFiltered={allLocationsFiltered}
            mtnPoint={mtnPoint}
            mansfieldPack={mansfieldPack ?? null}
          />
        </>
      )}
    </section>
  );
}