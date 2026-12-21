import { MapSpotLink } from '@/components/map/MapSpotLink';
import { Tag } from '@/components/hub/Button';
import { WindArrow, HourlyStrip, SourceLine, freshnessOf } from '@/components/mountain-weather/kit';
import { PlaceSunTimes } from '@/components/place/PlaceSunBar';
import {
  BaselineError,
  GridDetailsPanel,
} from '@/components/mountain-weather/BasicForecastSection';
import { ForecastSevenDayRows } from '@/components/mountain-weather/smart-card/ForecastSevenDayRows';
import { ForecastDashboardViews } from '@/components/mountain-weather/smart-card/ForecastDashboardViews';
import { AllLocationsSection } from '@/components/mountain-weather/AllLocationsSection';
import { RecForecastSection } from '@/components/mountain-weather/RecForecastSection';
import { MansfieldPackSection } from '@/components/mountain-weather/MansfieldPackSection';
import { MountainForecastSection } from '@/components/mountain-weather/MountainForecastSection';
import { BulletinsSection } from '@/components/mountain-weather/BulletinsSection';
import { BalloonForecastSection } from '@/components/mountain-weather/BalloonForecastSection';
import { nwsForecastSourceTag } from '@/lib/mountain-weather/forecast-source-tag';
import type { BaselineForecast } from '@/lib/mountain-weather/baseline-forecast';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { PlaceSkyData } from '@/lib/mountain-weather/sky-types';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import type { readBalloonForPlace } from '@/lib/mountain-weather/read-place-balloon';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;
type Balloon = Awaited<ReturnType<typeof readBalloonForPlace>>;

function hasRecData(rec: RecList | null | undefined): boolean {
  return Boolean(rec?.some((r) => r.data && r.status !== 'error'));
}

function hasMtnHourly(mtn: MtnPoint | null | undefined): boolean {
  return Boolean(mtn?.data && mtn.status === 'ok');
}

function summitPillAvailable(rec: RecList | null | undefined, allLocations: AllLocs | null | undefined, mansfield: Mansfield | null | undefined): boolean {
  const mansfieldForecast =
    mansfield?.profile != null && mansfield.profile.status !== 'error' && Boolean(mansfield.profile.data);
  return hasRecData(rec) || Boolean(allLocations?.length) || Boolean(mansfieldForecast);
}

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

  return (
    <header className="border-b border-hairline p-3 sm:p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Tag kind="green" className="normal-case tracking-normal">
              Forecast
            </Tag>
            <Tag kind="outline" className="normal-case tracking-normal">
              <span className={`mr-1.5 inline-block h-2 w-2 rounded-full ${dot}`} aria-hidden />
              {sourceTag}
            </Tag>
          </div>
          <h2 className="mt-2 font-heading text-meta font-bold uppercase tracking-wide text-ink-2">{todayLabel}</h2>
          <p className="mt-0.5 text-lg font-bold">{headline}</p>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <p className="text-display font-bold tabular-nums">{temp !== null ? `${temp}°` : '—'}</p>
            <div className="min-w-0 text-meta">
              {now?.feelsLike != null ? <p>Feels like {Math.round(now.feelsLike)}°</p> : null}
              <p className="flex items-center gap-1">
                <WindArrow from={now?.windDirection} className="h-3.5 w-3.5" />
                {[now?.windDirection, now?.windSpeed].filter(Boolean).join(' ') || 'Wind —'}
                {now?.windGust != null ? ` · gusts to ${Math.round(now.windGust)} mph` : ''}
              </p>
              {now?.precipitation != null ? <p>Precip {Math.round(now.precipitation)}%</p> : null}
              <PlaceSunTimes sky={sky} moreHref={sunMoreHref} className="text-meta" />
            </div>
          </div>
          {ago ? (
            <p className="mt-2 text-caption text-ink-2">
              <SourceLine source={sourceTag} at={baseline.issuedAt} verb="updated" />
            </p>
          ) : null}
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
  balloon,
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
  balloon: Balloon | null | undefined;
  allLocationsFiltered: AllLocs | null | undefined;
}) {
  const data = baseline.data;
  const periods = data?.hourlyForecast ?? [];
  const daily = data?.dailyForecast?.slice(0, 7) ?? [];
  const narrativePeriods = data?.forecastPeriods ?? [];
  const showSummit = summitPillAvailable(rec, allLocations, mansfieldPack);
  const summitMtn = hasMtnHourly(mtnPoint);

  const hourlyGrid = periods.length ? (
    <>
      <HourlyStrip periods={periods} />
      <GridDetailsPanel result={baseline} office={place.office} />
    </>
  ) : (
    <p className="text-sm text-ink-2">Hourly forecast not available.</p>
  );

  const hourlySummit = mtnPoint ? <MountainForecastSection result={mtnPoint} placeName={place.name} /> : null;

  const sevenDay =
    daily.length > 0 && data ? (
      <>
        <ForecastSevenDayRows daily={daily} periods={narrativePeriods} baseline={data} />
        <GridDetailsPanel result={baseline} office={place.office} />
      </>
    ) : (
      <p className="text-sm text-ink-2">7-day forecast not available.</p>
    );

  const summit = (
    <div className="space-y-4">
      <RecForecastSection results={rec ?? []} />
      <AllLocationsSection results={allLocationsFiltered ?? []} />
      <MansfieldPackSection pack={mansfieldPack ?? null} part="forecast" />
    </div>
  );

  const footer = (
    <div className="space-y-0 divide-y divide-hairline px-0">
      {bulletins ? <BulletinsSection bundle={bulletins} /> : null}
      {balloon ? <BalloonForecastSection result={balloon} /> : null}
    </div>
  );

  return (
    <section id="forecast-dashboard" className="panel scroll-mt-20">
      <BaselineError result={baseline} office={place.office} />
      {!baseline.data && baseline.status === 'error' ? null : (
        <>
          <Header place={place} baseline={baseline} sky={sky} sunMoreHref={sunMoreHref} />
          <ForecastDashboardViews
            showSummit={showSummit}
            summitMtnHourly={summitMtn}
            hourlyGrid={hourlyGrid}
            hourlySummit={hourlySummit}
            sevenDay={sevenDay}
            summit={summit}
            footer={bulletins || balloon ? footer : null}
          />
        </>
      )}
    </section>
  );
}